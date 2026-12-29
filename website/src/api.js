// API handlers for the PixlGuard Litecoin checkout and license activation.
//
// Money flow: buyer creates an order (locked LTC quote for QUOTE_MINUTES),
// pays the exact amount to LTC_ADDRESS on-chain, submits the txid, and the
// Worker independently verifies the transaction through the Litecoin API.
// Once REQUIRED_CONFIRMATIONS is reached the order becomes paid and a license
// key is issued. Keys activate up to MAX_DEVICES devices via Ed25519-signed
// certificates; a device can be removed with the key on /license.

import {
  ApiError,
  clamp,
  envInt,
  nowSeconds,
  randomHex,
  readJson,
  sha256Hex,
} from './util.js';
import {
  fetchLtcEurRate,
  fetchLtcTransaction,
  formatEur,
  formatLtc,
  isValidLtcAddress,
  normalizeTxid,
  quoteSats,
  requiredConfirmations,
  sumOutputsToAddress,
} from './chain.js';
import {
  generateLicenseKey,
  issueCertificate,
  licenseKeyPrefix,
  normalizeLicenseKey,
  sanitizeAppVersion,
  sanitizeDeviceName,
  validDeviceId,
  validPlatform,
  verifyCertificate,
} from './license.js';

const ORDER_ID_RE = /^[a-f0-9]{32}$/;
const BETA_ENDS_AT = '2027-02-05T23:59:59Z';

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export async function handleStatus(env) {
  const address = typeof env.LTC_ADDRESS === 'string' ? env.LTC_ADDRESS.trim() : '';
  const priceCents = envInt(env, 'PRICE_EUR_CENTS', 500);
  const salesFlag = env.SALES_OPEN === 'true';
  const configured = isValidLtcAddress(address);
  return {
    product: 'PixlGuard',
    price_eur_cents: priceCents,
    price_eur: formatEur(priceCents),
    currency: 'EUR',
    payment_method: 'LTC',
    max_devices: envInt(env, 'MAX_DEVICES', 10),
    sales_open: salesFlag && configured,
    sales_flag_open: salesFlag,
    payment_configured: configured,
    quote_minutes: clamp(envInt(env, 'QUOTE_MINUTES', 30), 0, 240),
    required_confirmations: requiredConfirmations(env),
    rate_buffer_bps: envInt(env, 'RATE_BUFFER_BPS', 200),
    beta_ends_at: BETA_ENDS_AT,
    license_format: 'PIXL-XXXXX-XXXXX-XXXXX-XXXXX',
  };
}

// ---------------------------------------------------------------------------
// Android in-app update manifest
// ---------------------------------------------------------------------------

/**
 * Returns the latest published Android build so installed apps can update
 * themselves from inside the app. The manifest is configured in
 * wrangler.jsonc (ANDROID_UPDATE_MANIFEST) and is updated on every release.
 * The APK is downloaded from GitHub Releases over HTTPS by the app and must
 * match sha256 + size_bytes before Android's installer is opened.
 */
export async function handleAndroidUpdate(env) {
  const raw = env.ANDROID_UPDATE_MANIFEST;
  if (!raw) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'No app update manifest is configured yet.');
  }
  let manifest;
  try {
    manifest = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is invalid.');
  }
  const valid =
    manifest &&
    typeof manifest === 'object' &&
    Number.isSafeInteger(manifest.version_code) &&
    manifest.version_code > 0 &&
    typeof manifest.version_name === 'string' &&
    manifest.version_name.length > 0 &&
    manifest.version_name.length <= 32 &&
    typeof manifest.apk_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/download\//.test(manifest.apk_url) &&
    typeof manifest.sha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(manifest.sha256) &&
    Number.isSafeInteger(manifest.size_bytes) &&
    manifest.size_bytes > 0 &&
    manifest.size_bytes <= 300 * 1024 * 1024;
  if (!valid) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is not valid.');
  }
  const notesOk =
    typeof manifest.release_notes_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/tag\//.test(manifest.release_notes_url);
  return {
    platform: 'android',
    channel: manifest.channel === 'beta' || manifest.channel === 'stable' ? manifest.channel : 'beta',
    version_code: manifest.version_code,
    version_name: manifest.version_name,
    build_label: typeof manifest.build_label === 'string' && manifest.build_label.length > 0 ? manifest.build_label.slice(0, 48) : manifest.version_name,
    apk_url: manifest.apk_url,
    sha256: manifest.sha256,
    size_bytes: manifest.size_bytes,
    released_at: typeof manifest.released_at === 'string' ? manifest.released_at.slice(0, 32) : null,
    release_notes_url: notesOk ? manifest.release_notes_url : null,
    min_supported_version_code: Number.isSafeInteger(manifest.min_supported_version_code) ? manifest.min_supported_version_code : 1,
    beta_ends_at: BETA_ENDS_AT,
  };
}

// ---------------------------------------------------------------------------
// Windows in-app update manifest
// ---------------------------------------------------------------------------

/**
 * Returns the latest published Windows build so installed apps can update
 * themselves from inside the app. The manifest is configured in
 * wrangler.jsonc (WINDOWS_UPDATE_MANIFEST) and is updated on every release.
 * The setup EXE is downloaded from GitHub Releases over HTTPS by the app, must
 * match sha256 + size_bytes, and is run silently as a per-user install.
 */
export async function handleWindowsUpdate(env) {
  const raw = env.WINDOWS_UPDATE_MANIFEST;
  if (!raw) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'No app update manifest is configured yet.');
  }
  let manifest;
  try {
    manifest = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is invalid.');
  }
  const valid =
    manifest &&
    typeof manifest === 'object' &&
    Number.isSafeInteger(manifest.version_code) &&
    manifest.version_code > 0 &&
    typeof manifest.version_name === 'string' &&
    manifest.version_name.length > 0 &&
    manifest.version_name.length <= 32 &&
    typeof manifest.installer_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/download\//.test(manifest.installer_url) &&
    /\.exe$/i.test(manifest.installer_url) &&
    typeof manifest.sha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(manifest.sha256) &&
    Number.isSafeInteger(manifest.size_bytes) &&
    manifest.size_bytes > 0 &&
    manifest.size_bytes <= 300 * 1024 * 1024;
  if (!valid) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is not valid.');
  }
  const notesOk =
    typeof manifest.release_notes_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/tag\//.test(manifest.release_notes_url);
  return {
    platform: 'windows',
    channel: manifest.channel === 'beta' || manifest.channel === 'stable' ? manifest.channel : 'beta',
    version_code: manifest.version_code,
    version_name: manifest.version_name,
    build_label: typeof manifest.build_label === 'string' && manifest.build_label.length > 0 ? manifest.build_label.slice(0, 48) : manifest.version_name,
    installer_url: manifest.installer_url,
    sha256: manifest.sha256,
    size_bytes: manifest.size_bytes,
    released_at: typeof manifest.released_at === 'string' ? manifest.released_at.slice(0, 32) : null,
    release_notes_url: notesOk ? manifest.release_notes_url : null,
    min_supported_version_code: Number.isSafeInteger(manifest.min_supported_version_code) ? manifest.min_supported_version_code : 1,
    beta_ends_at: BETA_ENDS_AT,
  };
}

// ---------------------------------------------------------------------------
// macOS in-app update manifest
// ---------------------------------------------------------------------------

/**
 * Returns the latest published macOS build so installed apps can update
 * themselves from inside the app. The manifest is configured in wrangler.jsonc
 * (MACOS_UPDATE_MANIFEST) and is updated on every release. The universal ZIP
 * is downloaded from GitHub Releases over HTTPS by the app, must match sha256 +
 * size_bytes, and is unpacked to replace PixlGuard.app.
 */
export async function handleMacosUpdate(env) {
  const raw = env.MACOS_UPDATE_MANIFEST;
  if (!raw) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'No app update manifest is configured yet.');
  }
  let manifest;
  try {
    manifest = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is invalid.');
  }
  const valid =
    manifest &&
    typeof manifest === 'object' &&
    Number.isSafeInteger(manifest.version_code) &&
    manifest.version_code > 0 &&
    typeof manifest.version_name === 'string' &&
    manifest.version_name.length > 0 &&
    manifest.version_name.length <= 32 &&
    typeof manifest.zip_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/download\//.test(manifest.zip_url) &&
    /\.zip$/i.test(manifest.zip_url) &&
    typeof manifest.sha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(manifest.sha256) &&
    Number.isSafeInteger(manifest.size_bytes) &&
    manifest.size_bytes > 0 &&
    manifest.size_bytes <= 300 * 1024 * 1024;
  if (!valid) {
    throw new ApiError(503, 'UPDATE_MANIFEST_UNAVAILABLE', 'The app update manifest is not valid.');
  }
  const notesOk =
    typeof manifest.release_notes_url === 'string' &&
    /^https:\/\/github\.com\/bucks340\/pixlguard\/releases\/tag\//.test(manifest.release_notes_url);
  return {
    platform: 'macos',
    channel: manifest.channel === 'beta' || manifest.channel === 'stable' ? manifest.channel : 'beta',
    version_code: manifest.version_code,
    version_name: manifest.version_name,
    build_label: typeof manifest.build_label === 'string' && manifest.build_label.length > 0 ? manifest.build_label.slice(0, 48) : manifest.version_name,
    zip_url: manifest.zip_url,
    sha256: manifest.sha256,
    size_bytes: manifest.size_bytes,
    released_at: typeof manifest.released_at === 'string' ? manifest.released_at.slice(0, 32) : null,
    release_notes_url: notesOk ? manifest.release_notes_url : null,
    min_supported_version_code: Number.isSafeInteger(manifest.min_supported_version_code) ? manifest.min_supported_version_code : 1,
    beta_ends_at: BETA_ENDS_AT,
  };
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

async function clientIpHash(request, env) {
  const direct = request.headers.get('CF-Connecting-IP');
  const forwarded = (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim();
  const ip = (direct || forwarded || 'unknown').trim();
  const salt = env.IP_HASH_SALT || 'pixlguard-ip-salt-v1';
  return sha256Hex(`${salt}:${ip}`);
}

async function loadOrder(env, orderId) {
  if (!ORDER_ID_RE.test(orderId)) return null;
  return env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
}

async function buildOrderSummary(env, order) {
  const rows =
    (
      await env.DB.prepare(
        'SELECT txid, sats, confirmations, block_height, block_time, credited_at, first_seen_at FROM order_txids WHERE order_id = ? ORDER BY first_seen_at, txid'
      )
        .bind(order.id)
        .all()
    ).results || [];
  const paidSats = rows.filter((row) => row.credited_at).reduce((sum, row) => sum + (row.sats || 0), 0);
  const paid = order.status === 'paid';
  const remaining = Math.max(0, order.amount_sats - paidSats);
  return {
    order_id: order.id,
    status: order.status,
    eur_cents: order.eur_cents,
    eur: formatEur(order.eur_cents),
    amount_sats: order.amount_sats,
    amount_ltc: formatLtc(order.amount_sats),
    paid_sats: paidSats,
    paid_ltc: formatLtc(paidSats),
    remaining_sats: remaining,
    remaining_ltc: formatLtc(remaining),
    address: order.address,
    ltc_eur_rate: order.ltc_eur_rate,
    rate_buffer_bps: order.buffer_bps,
    created_at: order.created_at,
    expires_at: order.expires_at,
    paid_at: paid ? order.paid_at : null,
    confirmations_required: requiredConfirmations(env),
    txids: rows.map((row) => ({
      txid: row.txid,
      sats: row.sats,
      ltc: formatLtc(row.sats),
      confirmations: row.confirmations,
      credited: Boolean(row.credited_at),
    })),
    license_key: paid ? order.license_key : null,
    license_id: paid ? order.license_id : null,
    license_prefix: paid ? order.license_prefix : null,
  };
}

export async function handleCreateOrder(request, env) {
  if (env.SALES_OPEN !== 'true') {
    throw new ApiError(
      503,
      'SALES_CLOSED',
      'PixlGuard licenses are not on sale yet. The paid release opens after the independent security audit.'
    );
  }
  const address = typeof env.LTC_ADDRESS === 'string' ? env.LTC_ADDRESS.trim() : '';
  if (!isValidLtcAddress(address)) {
    throw new ApiError(
      503,
      'PAYMENT_NOT_CONFIGURED',
      'The Litecoin receiving address is not configured yet. Please check back shortly.'
    );
  }

  const now = nowSeconds();
  const ipHash = await clientIpHash(request, env);
  const maxPerHour = Math.max(1, envInt(env, 'MAX_ORDERS_PER_HOUR', 12));
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE ip_hash = ? AND created_at > ?')
    .bind(ipHash, now - 3600)
    .first();
  if ((recent && recent.n ? recent.n : 0) >= maxPerHour) {
    throw new ApiError(
      429,
      'RATE_LIMITED',
      'Too many orders were created from this connection. Please wait a few minutes and try again.'
    );
  }

  const eurCents = Math.max(1, envInt(env, 'PRICE_EUR_CENTS', 500));
  const bufferBps = clamp(envInt(env, 'RATE_BUFFER_BPS', 200), 0, 2000);
  const quoteMinutes = clamp(envInt(env, 'QUOTE_MINUTES', 30), 0, 240);
  const rate = await fetchLtcEurRate(env);
  const amountSats = quoteSats({ eurCents, rateEur: rate, bufferBps });
  if (!Number.isSafeInteger(amountSats) || amountSats <= 0) {
    throw new ApiError(502, 'RATE_UNAVAILABLE', 'Could not compute a Litecoin quote right now. Please try again.');
  }

  const orderId = randomHex(16);
  const licenseId = `lic_${randomHex(12)}`;
  const licenseKey = generateLicenseKey();
  const licenseKeyHash = await sha256Hex(licenseKey);
  const licensePrefix = licenseKeyPrefix(licenseKey);
  const expiresAt = now + quoteMinutes * 60;

  await env.DB.prepare(
    `INSERT INTO orders (
       id, created_at, expires_at, status, eur_cents, ltc_eur_rate, buffer_bps, amount_sats,
       address, paid_sats, ip_hash, license_id, license_key, license_key_hash, license_prefix, updated_at
     ) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      orderId,
      now,
      expiresAt,
      eurCents,
      rate,
      bufferBps,
      amountSats,
      address,
      ipHash,
      licenseId,
      licenseKey,
      licenseKeyHash,
      licensePrefix,
      now
    )
    .run();

  const order = await loadOrder(env, orderId);
  return buildOrderSummary(env, order);
}

export async function handleGetOrder(env, orderId) {
  let order = await loadOrder(env, orderId);
  if (!order) throw new ApiError(404, 'ORDER_NOT_FOUND', 'That order was not found.');
  const now = nowSeconds();
  if (order.status !== 'paid') {
    const pending = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM order_txids WHERE order_id = ? AND credited_at IS NULL'
    )
      .bind(orderId)
      .first();
    const hasPendingTx = (pending && pending.n ? pending.n : 0) > 0;
    if (hasPendingTx || now >= order.expires_at) {
      order = await settleOrder(env, orderId, now);
    }
  }
  return buildOrderSummary(env, order);
}

export async function handleSubmitTx(request, env, orderId) {
  if (!ORDER_ID_RE.test(orderId)) throw new ApiError(404, 'ORDER_NOT_FOUND', 'That order was not found.');
  let order = await loadOrder(env, orderId);
  if (!order) {
    throw new ApiError(404, 'ORDER_NOT_FOUND', 'That order was not found. Start a new order from the license page.');
  }
  if (order.status === 'paid') return buildOrderSummary(env, order);

  const now = nowSeconds();
  const body = await readJson(request);
  const txid = normalizeTxid(body.txid);
  if (!txid) {
    throw new ApiError(400, 'INVALID_TXID', 'Enter the 64-character Litecoin transaction ID (txid).');
  }

  const graceHours = clamp(envInt(env, 'PAYMENT_GRACE_HOURS', 24), 0, 168);
  if (now > order.expires_at + graceHours * 3600) {
    throw new ApiError(
      410,
      'ORDER_EXPIRED',
      'This order has expired. Start a new order to get a fresh Litecoin quote.'
    );
  }

  const existing = await env.DB.prepare('SELECT txid, order_id FROM order_txids WHERE txid = ?').bind(txid).first();
  if (existing && existing.order_id !== orderId) {
    throw new ApiError(409, 'TXID_ALREADY_USED', 'This transaction has already been used for another order.');
  }

  // Independent on-chain verification — never trust a client-side claim.
  const tx = await fetchLtcTransaction(env, txid);
  const sats = sumOutputsToAddress(tx, order.address);
  if (sats <= 0) {
    throw new ApiError(
      422,
      'TX_DOES_NOT_PAY_ADDRESS',
      'That transaction does not pay this order’s Litecoin address. Check that you used the exact address shown for this order.'
    );
  }

  if (!existing) {
    const required = requiredConfirmations(env);
    const credit = tx.confirmations >= required ? now : null;
    await env.DB.prepare(
      `INSERT INTO order_txids (
         txid, order_id, first_seen_at, sats, confirmations, block_height, block_time, credited_at, last_checked_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(txid) DO NOTHING`
    )
      .bind(txid, orderId, now, sats, tx.confirmations, tx.blockHeight, tx.blockTime, credit, now)
      .run();
  }

  const owner = await env.DB.prepare('SELECT order_id FROM order_txids WHERE txid = ?').bind(txid).first();
  if (!owner || owner.order_id !== orderId) {
    throw new ApiError(409, 'TXID_ALREADY_USED', 'This transaction has already been used for another order.');
  }

  const required = requiredConfirmations(env);
  const credit = tx.confirmations >= required ? now : null;
  await env.DB.prepare(
    `UPDATE order_txids
        SET sats = ?, confirmations = ?, block_height = ?, block_time = ?, last_checked_at = ?,
            credited_at = COALESCE(credited_at, ?)
      WHERE txid = ? AND order_id = ?`
  )
    .bind(sats, tx.confirmations, tx.blockHeight, tx.blockTime, now, credit, txid, orderId)
    .run();

  order = await settleOrder(env, orderId, now);
  return buildOrderSummary(env, order);
}

/**
 * Re-checks recorded-but-uncredited transactions, marks expired orders and
 * issues the license atomically once credited payments cover the quote.
 */
async function settleOrder(env, orderId, now) {
  let order = await loadOrder(env, orderId);
  if (!order || order.status === 'paid') return order;

  const pendingRows =
    (
      await env.DB.prepare(
        'SELECT txid FROM order_txids WHERE order_id = ? AND credited_at IS NULL ORDER BY first_seen_at LIMIT 8'
      )
        .bind(orderId)
        .all()
    ).results || [];
  const required = requiredConfirmations(env);
  for (const row of pendingRows) {
    let tx;
    try {
      tx = await fetchLtcTransaction(env, row.txid);
    } catch {
      // A pending transaction may still be propagating or the API may be
      // briefly unavailable; leave it recorded and retry on the next poll.
      continue;
    }
    const sats = sumOutputsToAddress(tx, order.address);
    if (sats <= 0) continue;
    const credit = tx.confirmations >= required ? now : null;
    await env.DB.prepare(
      `UPDATE order_txids
          SET sats = ?, confirmations = ?, block_height = ?, block_time = ?, last_checked_at = ?,
              credited_at = COALESCE(credited_at, ?)
        WHERE txid = ? AND order_id = ? AND credited_at IS NULL`
    )
      .bind(sats, tx.confirmations, tx.blockHeight, tx.blockTime, now, credit, row.txid, orderId)
      .run();
  }

  const totals = await env.DB.prepare(
    'SELECT COALESCE(SUM(sats), 0) AS paid FROM order_txids WHERE order_id = ? AND credited_at IS NOT NULL'
  )
    .bind(orderId)
    .first();
  const paid = totals && Number.isFinite(totals.paid) ? totals.paid : 0;

  if (paid >= order.amount_sats) {
    const maxDevices = Math.max(1, envInt(env, 'MAX_DEVICES', 10));
    // Both statements run in one D1 batch (a transaction). The license row is
    // copied from the order's pre-generated key material, so concurrent
    // settlements are idempotent (ON CONFLICT(order_id) DO NOTHING).
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE orders
            SET status = 'paid', paid_sats = ?, paid_at = COALESCE(paid_at, ?), updated_at = ?
          WHERE id = ? AND status != 'paid'`
      ).bind(paid, now, now, orderId),
      env.DB.prepare(
        `INSERT INTO licenses (id, order_id, key_hash, key_prefix, max_devices, status, created_at)
         SELECT license_id, id, license_key_hash, license_prefix, ?, 'active', ?
           FROM orders WHERE id = ? AND status = 'paid'
         ON CONFLICT(order_id) DO NOTHING`
      ).bind(maxDevices, now, orderId),
    ]);
  } else {
    const status = order.status === 'pending' && now >= order.expires_at ? 'expired' : order.status;
    await env.DB.prepare(
      `UPDATE orders SET paid_sats = ?, status = ?, updated_at = ? WHERE id = ? AND status != 'paid'`
    )
      .bind(paid, status, now, orderId)
      .run();
  }
  return loadOrder(env, orderId);
}

// ---------------------------------------------------------------------------
// License activation and device management
// ---------------------------------------------------------------------------

async function findLicenseByKey(env, rawKey) {
  const key = normalizeLicenseKey(rawKey);
  if (!key) {
    throw new ApiError(
      400,
      'INVALID_KEY',
      'That license key is not in the PIXL-XXXXX-XXXXX-XXXXX-XXXXX format.'
    );
  }
  const keyHash = await sha256Hex(key);
  const license = await env.DB.prepare('SELECT * FROM licenses WHERE key_hash = ?').bind(keyHash).first();
  if (!license) {
    throw new ApiError(404, 'INVALID_KEY', 'That license key was not found.');
  }
  return license;
}

async function activeDeviceCount(env, licenseId) {
  const row = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM activations WHERE license_id = ? AND revoked_at IS NULL'
  )
    .bind(licenseId)
    .first();
  return row && row.n ? row.n : 0;
}

function deviceLimitError(maxDevices) {
  return new ApiError(
    409,
    'DEVICE_LIMIT_REACHED',
    `This license key is already active on the maximum of ${maxDevices} devices. Remove a device on the license page, then try again.`
  );
}

export async function handleActivate(request, env) {
  const body = await readJson(request);
  const license = await findLicenseByKey(env, body.key);
  if (license.status !== 'active') {
    throw new ApiError(404, 'INVALID_KEY', 'That license key was not found or is no longer active.');
  }
  const deviceId = typeof body.device_id === 'string' ? body.device_id.trim() : '';
  if (!validDeviceId(deviceId)) {
    throw new ApiError(400, 'INVALID_DEVICE', 'A valid device_id is required.');
  }
  const deviceName = sanitizeDeviceName(body.device_name);
  const platform = body.platform;
  if (!validPlatform(platform)) {
    throw new ApiError(400, 'INVALID_PLATFORM', 'platform must be "windows" or "android".');
  }
  const appVersion = sanitizeAppVersion(body.app_version);
  const now = nowSeconds();
  const maxDevices = Math.max(1, license.max_devices || envInt(env, 'MAX_DEVICES', 10));

  const existing = await env.DB.prepare('SELECT * FROM activations WHERE license_id = ? AND device_id = ?')
    .bind(license.id, deviceId)
    .first();
  let activationId;
  if (existing && !existing.revoked_at) {
    // Same device re-activating: refresh metadata, keep the same seat.
    activationId = existing.id;
    await env.DB.prepare(
      'UPDATE activations SET device_name = ?, platform = ?, app_version = ?, last_seen_at = ? WHERE id = ?'
    )
      .bind(deviceName, platform, appVersion, now, activationId)
      .run();
  } else if (existing) {
    // Previously removed device: re-activate only when a seat is free.
    activationId = existing.id;
    const result = await env.DB.prepare(
      `UPDATE activations
          SET revoked_at = NULL, created_at = ?, last_seen_at = ?, device_name = ?, platform = ?, app_version = ?
        WHERE id = ? AND revoked_at IS NOT NULL
          AND (SELECT COUNT(*) FROM activations WHERE license_id = ? AND revoked_at IS NULL) < ?`
    )
      .bind(now, now, deviceName, platform, appVersion, activationId, license.id, maxDevices)
      .run();
    if ((result.meta && result.meta.changes ? result.meta.changes : 0) === 0) {
      throw deviceLimitError(maxDevices);
    }
  } else {
    activationId = `act_${randomHex(12)}`;
    const result = await env.DB.prepare(
      `INSERT INTO activations (id, license_id, device_id, device_name, platform, app_version, created_at, last_seen_at, revoked_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, NULL
        WHERE (SELECT COUNT(*) FROM activations WHERE license_id = ? AND revoked_at IS NULL) < ?`
    )
      .bind(activationId, license.id, deviceId, deviceName, platform, appVersion, now, now, license.id, maxDevices)
      .run();
    if ((result.meta && result.meta.changes ? result.meta.changes : 0) === 0) {
      throw deviceLimitError(maxDevices);
    }
  }

  const cert = await issueCertificate(env, {
    licenseId: license.id,
    activationId,
    deviceId,
    now,
  });
  return {
    license_id: license.id,
    key_prefix: license.key_prefix,
    activation_id: activationId,
    device_id: deviceId,
    max_devices: maxDevices,
    active_devices: await activeDeviceCount(env, license.id),
    certificate: cert.token,
    certificate_expires_at: cert.payload.exp,
  };
}

export async function handleValidate(request, env) {
  const body = await readJson(request);
  const payload = await verifyCertificate(env, body.certificate);
  if (!payload) {
    throw new ApiError(400, 'INVALID_CERTIFICATE', 'The license certificate is invalid.');
  }
  const now = nowSeconds();
  const activation = await env.DB.prepare(
    `SELECT a.*, l.status AS license_status, l.max_devices AS license_max_devices
       FROM activations a JOIN licenses l ON l.id = a.license_id
      WHERE a.id = ? AND a.license_id = ? AND a.device_id = ?`
  )
    .bind(payload.aid, payload.lid, payload.did)
    .first();
  if (!activation) {
    throw new ApiError(404, 'ACTIVATION_NOT_FOUND', 'This device activation no longer exists.');
  }
  if (activation.license_status !== 'active') {
    throw new ApiError(403, 'LICENSE_REVOKED', 'This license is no longer active.');
  }
  if (activation.revoked_at) {
    throw new ApiError(
      403,
      'DEVICE_REVOKED',
      'This device was removed from the license. Activate the license key again to use a seat.'
    );
  }
  await env.DB.prepare('UPDATE activations SET last_seen_at = ? WHERE id = ?').bind(now, activation.id).run();
  const cert = await issueCertificate(env, {
    licenseId: payload.lid,
    activationId: activation.id,
    deviceId: payload.did,
    now,
  });
  return {
    license_id: payload.lid,
    activation_id: activation.id,
    device_id: payload.did,
    max_devices: activation.license_max_devices,
    active_devices: await activeDeviceCount(env, payload.lid),
    certificate: cert.token,
    certificate_expires_at: cert.payload.exp,
  };
}

async function deviceListResponse(env, license) {
  const rows =
    (
      await env.DB.prepare(
        `SELECT id, device_name, platform, app_version, created_at, last_seen_at
           FROM activations
          WHERE license_id = ? AND revoked_at IS NULL
          ORDER BY created_at, id`
      )
        .bind(license.id)
        .all()
    ).results || [];
  return {
    license_id: license.id,
    key_prefix: license.key_prefix,
    status: license.status,
    max_devices: license.max_devices,
    active_devices: rows.length,
    devices: rows.map((row) => ({
      activation_id: row.id,
      name: row.device_name,
      platform: row.platform,
      app_version: row.app_version,
      activated_at: row.created_at,
      last_seen_at: row.last_seen_at,
    })),
  };
}

export async function handleDevices(request, env) {
  const body = await readJson(request);
  const license = await findLicenseByKey(env, body.key);
  return deviceListResponse(env, license);
}

export async function handleDeactivate(request, env) {
  const body = await readJson(request);
  const license = await findLicenseByKey(env, body.key);
  const now = nowSeconds();
  const activationId = typeof body.activation_id === 'string' ? body.activation_id.trim() : '';
  const deviceId = typeof body.device_id === 'string' ? body.device_id.trim() : '';
  let result;
  if (activationId) {
    result = await env.DB.prepare(
      'UPDATE activations SET revoked_at = ? WHERE id = ? AND license_id = ? AND revoked_at IS NULL'
    )
      .bind(now, activationId, license.id)
      .run();
  } else if (validDeviceId(deviceId)) {
    result = await env.DB.prepare(
      'UPDATE activations SET revoked_at = ? WHERE device_id = ? AND license_id = ? AND revoked_at IS NULL'
    )
      .bind(now, deviceId, license.id)
      .run();
  } else {
    throw new ApiError(400, 'INVALID_REQUEST', 'Provide activation_id or device_id to remove a device.');
  }
  if ((result.meta && result.meta.changes ? result.meta.changes : 0) === 0) {
    throw new ApiError(404, 'DEVICE_NOT_FOUND', 'That device is not active on this license.');
  }
  return deviceListResponse(env, license);
}
