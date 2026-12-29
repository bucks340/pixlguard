// Unit tests for the licensing Worker helpers.
// Run with: node --test test/unit.test.mjs   (from website/)

import test from 'node:test';
import assert from 'node:assert/strict';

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
} from '../src/chain.js';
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
} from '../src/license.js';
import {
  ApiError,
  base64UrlDecode,
  base64UrlEncode,
  clamp,
  envInt,
  errorResponse,
  json,
  readJson,
  sha256Hex,
} from '../src/util.js';
import { handleAndroidUpdate, handleMacosUpdate, handleWindowsUpdate, handleStatus } from '../src/api.js';

const VALID_LTC_ADDRESS = 'ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0';

test('isValidLtcAddress accepts the canonical P2WPKH address and rejects bad input', () => {
  assert.equal(isValidLtcAddress(VALID_LTC_ADDRESS), true);
  assert.equal(isValidLtcAddress('ltc1qg82z0s3jh9k5m6r0v9kqk9v0h5f4m3w2c8h9k5q'), false); // bad checksum
  assert.equal(isValidLtcAddress(VALID_LTC_ADDRESS.slice(0, -1) + 'q'), false); // typo
  assert.equal(isValidLtcAddress(VALID_LTC_ADDRESS.toUpperCase()), false); // must be lowercase
  assert.equal(isValidLtcAddress('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kygt080'), false); // Bitcoin
  assert.equal(isValidLtcAddress('tltc1q' + VALID_LTC_ADDRESS.slice(6)), false); // testnet
  assert.equal(isValidLtcAddress(''), false);
  assert.equal(isValidLtcAddress(null), false);
});

test('quoteSats rounds up with the rate buffer and avoids float off-by-one', () => {
  assert.equal(quoteSats({ eurCents: 500, rateEur: 50, bufferBps: 0 }), 10_000_000);
  assert.equal(quoteSats({ eurCents: 500, rateEur: 50, bufferBps: 200 }), 10_200_000);
  // 5/30*1e8*1.02 = 17,000,000.000000004 in IEEE-754 — must not become 17,000,001.
  assert.equal(quoteSats({ eurCents: 500, rateEur: 30, bufferBps: 200 }), 17_000_000);
  // 5/30*1e8 = 16,666,666.67 -> rounds up
  assert.equal(quoteSats({ eurCents: 500, rateEur: 30, bufferBps: 0 }), 16_666_667);
  assert.throws(() => quoteSats({ eurCents: 500, rateEur: 0, bufferBps: 200 }));
  assert.throws(() => quoteSats({ eurCents: 0, rateEur: 50, bufferBps: 200 }));
  assert.throws(() => quoteSats({ eurCents: 500, rateEur: 50, bufferBps: -1 }));
  assert.throws(() => quoteSats({ eurCents: 500, rateEur: 50, bufferBps: 5000 }));
});

test('format helpers', () => {
  assert.equal(formatLtc(10_250_000), '0.10250000');
  assert.equal(formatLtc(0), '0.00000000');
  assert.equal(formatLtc(1), '0.00000001');
  assert.equal(formatEur(500), '5.00');
  assert.equal(formatEur(1234), '12.34');
});

test('normalizeTxid validates 64 hex characters', () => {
  const txid = 'BD49208D96ED1F7E3D7B12ED44BFBFE36C46E39674213EC3288E9D2201DA2D24';
  assert.equal(normalizeTxid('  ' + txid + ' '), txid.toLowerCase());
  assert.equal(normalizeTxid(txid.slice(0, 63)), null);
  assert.equal(normalizeTxid(txid + '0'), null);
  assert.equal(normalizeTxid('z'.repeat(64)), null);
  assert.equal(normalizeTxid(null), null);
  assert.equal(normalizeTxid(123), null);
});

test('sumOutputsToAddress only counts outputs to the order address', () => {
  const tx = {
    outputs: [
      { address: VALID_LTC_ADDRESS, value: 5_000_000 },
      { address: 'ltc1qsomeoneelse', value: 99_000_000 },
      { address: VALID_LTC_ADDRESS, value: 5_200_000 },
      { address: '', value: 1 },
    ],
  };
  assert.equal(sumOutputsToAddress(tx, VALID_LTC_ADDRESS), 10_200_000);
  assert.equal(sumOutputsToAddress(tx, 'ltc1qother'), 0);
  assert.equal(sumOutputsToAddress(null, VALID_LTC_ADDRESS), 0);
});

test('fetchLtcEurRate takes the median of successful sources', async () => {
  const env = {
    KRAKEN_URL: 'https://kraken.test',
    COINBASE_URL: 'https://coinbase.test',
    BITSTAMP_URL: 'https://bitstamp.test',
  };
  const okFetch = async (url) => {
    if (url === env.KRAKEN_URL) return Response.json({ error: [], result: { XLTCZEUR: { c: ['36.90', '1', '1'] } } });
    if (url === env.COINBASE_URL) return Response.json({ data: { amount: '36.94' } });
    return Response.json({ last: '37.10' });
  };
  assert.equal(await fetchLtcEurRate(env, okFetch), 36.94);

  const twoFetch = async (url) => {
    if (url === env.KRAKEN_URL) return new Response('nope', { status: 500 });
    if (url === env.COINBASE_URL) return Response.json({ data: { amount: '36.00' } });
    return Response.json({ last: '38.00' });
  };
  assert.equal(await fetchLtcEurRate(env, twoFetch), 37);

  const failFetch = async () => {
    throw new Error('offline');
  };
  await assert.rejects(fetchLtcEurRate(env, failFetch), (err) => err instanceof ApiError && err.code === 'RATE_UNAVAILABLE');
});

function fakeChainFetch({ tx, tip = 1000, status = 200 }) {
  return async (url) => {
    if (url.endsWith('/blocks/tip/height')) return new Response(String(tip), { status: 200 });
    if (url.includes('/tx/')) {
      if (status === 404) return new Response('not found', { status: 404 });
      return Response.json(tx);
    }
    return new Response('unexpected', { status: 500 });
  };
}

test('fetchLtcTransaction normalises confirmed transactions and computes confirmations', async () => {
  const txid = 'a'.repeat(64);
  const tx = {
    status: { confirmed: true, block_height: 990, block_time: 1798000000 },
    vout: [
      { scriptpubkey_address: VALID_LTC_ADDRESS, value: 10_200_000 },
      { scriptpubkey_type: 'nulldata', value: 0 },
    ],
  };
  const result = await fetchLtcTransaction({ LTC_API_BASE: 'https://ltc.test/api' }, txid, fakeChainFetch({ tx, tip: 1000 }));
  assert.equal(result.confirmations, 11);
  assert.equal(result.confirmed, true);
  assert.equal(result.blockHeight, 990);
  assert.equal(result.blockTime, 1798000000);
  assert.deepEqual(result.outputs, [
    { address: VALID_LTC_ADDRESS, value: 10_200_000 },
    { address: '', value: 0 },
  ]);
  assert.equal(sumOutputsToAddress(result, VALID_LTC_ADDRESS), 10_200_000);
});

test('fetchLtcTransaction handles mempool transactions and missing txids', async () => {
  const txid = 'b'.repeat(64);
  const mempool = { status: { confirmed: false }, vout: [{ scriptpubkey_address: VALID_LTC_ADDRESS, value: 10_200_000 }] };
  const result = await fetchLtcTransaction({ LTC_API_BASE: 'https://ltc.test/api' }, txid, fakeChainFetch({ tx: mempool }));
  assert.equal(result.confirmed, false);
  assert.equal(result.confirmations, 0);
  assert.equal(result.blockHeight, null);

  await assert.rejects(
    fetchLtcTransaction({ LTC_API_BASE: 'https://ltc.test/api' }, txid, fakeChainFetch({ status: 404 })),
    (err) => err instanceof ApiError && err.code === 'TX_NOT_FOUND' && err.status === 404
  );

  const down = async () => {
    throw new Error('network down');
  };
  await assert.rejects(
    fetchLtcTransaction({ LTC_API_BASE: 'https://ltc.test/api' }, txid, down),
    (err) => err instanceof ApiError && err.code === 'CHAIN_UNAVAILABLE'
  );
});

test('requiredConfirmations is clamped between 1 and 12', () => {
  assert.equal(requiredConfirmations({}), 2);
  assert.equal(requiredConfirmations({ REQUIRED_CONFIRMATIONS: '3' }), 3);
  assert.equal(requiredConfirmations({ REQUIRED_CONFIRMATIONS: '0' }), 1);
  assert.equal(requiredConfirmations({ REQUIRED_CONFIRMATIONS: '99' }), 12);
  assert.equal(requiredConfirmations({ REQUIRED_CONFIRMATIONS: 'nope' }), 2);
});

test('license keys use the PIXL-XXXXX-XXXXX-XXXXX-XXXXX format', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const key = generateLicenseKey();
    assert.match(key, /^PIXL-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
    assert.equal(normalizeLicenseKey(key), key);
    seen.add(key);
  }
  assert.equal(seen.size, 50);
  assert.equal(licenseKeyPrefix('PIXL-ABCDE-12345-67890-FGHJK'), 'PIXL-ABCDE');
});

test('normalizeLicenseKey accepts common input variations and rejects invalid keys', () => {
  const canonical = 'PIXL-ABCDE-12345-67890-FGHJK';
  assert.equal(normalizeLicenseKey('pixl abcde 12345 67890 fghjk'), canonical);
  assert.equal(normalizeLicenseKey('ABCDE1234567890FGHJK'), canonical);
  assert.equal(normalizeLicenseKey('PIXL-ABCDE-12345-6789O-FGHJK'), 'PIXL-ABCDE-12345-67890-FGHJK'); // O -> 0
  assert.equal(normalizeLicenseKey('PIXL-ABCDE-I2345-67890-FGHJL'), 'PIXL-ABCDE-12345-67890-FGHJ1'); // I/L -> 1
  assert.equal(normalizeLicenseKey('PIXL-ABCDE-12345-67890-FGHJ'), null); // too short
  assert.equal(normalizeLicenseKey('PIXL-ABCDE-12345-67890-FGHJKU'), null); // U not in alphabet
  assert.equal(normalizeLicenseKey('PIXL-ABCDE-12345-67890-FGHJK!'), canonical);
  assert.equal(normalizeLicenseKey(''), null);
  assert.equal(normalizeLicenseKey(null), null);
  assert.equal(normalizeLicenseKey('x'.repeat(500)), null);
});

test('device, platform and version sanitisation', () => {
  assert.equal(validDeviceId('abc123DEF456ghi789'), true);
  assert.equal(validDeviceId('short'), false);
  assert.equal(validDeviceId('has spaces in the device id'), false);
  assert.equal(validDeviceId('a'.repeat(65)), false);
  assert.equal(sanitizeDeviceName('  Pixel\u00007\nPro  '), 'Pixel 7 Pro');
  assert.equal(sanitizeDeviceName(''), 'Unknown device');
  assert.equal(sanitizeDeviceName(null), 'Unknown device');
  assert.equal(sanitizeDeviceName('x'.repeat(100)).length, 64);
  assert.equal(validPlatform('windows'), true);
  assert.equal(validPlatform('android'), true);
  assert.equal(validPlatform('ios'), false);
  assert.equal(sanitizeAppVersion('0.1.0+build 1<script>'), '0.1.0+build1script');
  assert.equal(sanitizeAppVersion(null), null);
});

test('Ed25519 certificate issue/verify round-trip and tamper detection', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const env = {
    LICENSE_SIGNING_KEY: JSON.stringify(priv),
    LICENSE_PUBLIC_KEY: JSON.stringify(pub),
    CERT_VALID_DAYS: '45',
  };
  const now = 1_800_000_000;
  const issued = await issueCertificate(env, {
    licenseId: 'lic_abc',
    activationId: 'act_def',
    deviceId: 'device-1234567890abcdef',
    now,
  });
  assert.match(issued.token, /^PXL1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(issued.payload, {
    v: 1,
    typ: 'pixlguard-license',
    lid: 'lic_abc',
    aid: 'act_def',
    did: 'device-1234567890abcdef',
    plan: 'paid',
    iat: now,
    exp: now + 45 * 86400,
  });

  const verified = await verifyCertificate(env, issued.token);
  assert.equal(verified.lid, 'lic_abc');
  assert.equal(verified.did, 'device-1234567890abcdef');

  // Tampered payload and signature are rejected.
  const parts = issued.token.split('.');
  const evilPayload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ ...issued.payload, lid: 'lic_evil' })));
  assert.equal(await verifyCertificate(env, `PXL1.${evilPayload}.${parts[2]}`), null);
  const badSig = parts[2].slice(0, -2) + (parts[2].endsWith('AA') ? 'BB' : 'AA');
  assert.equal(await verifyCertificate(env, `PXL1.${parts[1]}.${badSig}`), null);
  assert.equal(await verifyCertificate(env, 'not-a-token'), null);
  assert.equal(await verifyCertificate(env, 'PXL2.' + parts[1] + '.' + parts[2]), null);
  assert.equal(await verifyCertificate(env, null), null);

  // A different key does not validate the certificate.
  const other = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const otherPub = await crypto.subtle.exportKey('jwk', other.publicKey);
  assert.equal(await verifyCertificate({ ...env, LICENSE_PUBLIC_KEY: JSON.stringify(otherPub) }, issued.token), null);

  // Missing/broken key config is a 503, not a crash.
  await assert.rejects(
    issueCertificate({ LICENSE_PUBLIC_KEY: env.LICENSE_PUBLIC_KEY }, { licenseId: 'l', activationId: 'a', deviceId: 'd', now }),
    (err) => err instanceof ApiError && err.code === 'LICENSING_NOT_CONFIGURED' && err.status === 503
  );

  // Expired certificates still verify structurally so /validate can renew them.
  const old = await issueCertificate(env, { licenseId: 'lic_old', activationId: 'act_old', deviceId: 'device-old-1234567890', now: now - 100 * 86400 });
  const oldVerified = await verifyCertificate(env, old.token);
  assert.equal(oldVerified.lid, 'lic_old');
  assert.ok(oldVerified.exp < now);
});

test('util helpers: hashing, base64url, env ints, JSON body limits', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
  assert.deepEqual(base64UrlDecode(base64UrlEncode(bytes)), bytes);
  assert.throws(() => base64UrlDecode('bad+char/'));
  assert.equal(envInt({ A: '12' }, 'A', 5), 12);
  assert.equal(envInt({ A: 'nope' }, 'A', 5), 5);
  assert.equal(envInt({}, 'A', 5), 5);
  assert.equal(clamp(10, 0, 5), 5);

  const ok = new Request('https://example.test/api', {
    method: 'POST',
    body: JSON.stringify({ a: 1 }),
    headers: { 'content-type': 'application/json' },
  });
  assert.deepEqual(await readJson(ok), { a: 1 });

  await assert.rejects(
    readJson(new Request('https://example.test/api', { method: 'POST', body: '[1,2]' })),
    (err) => err instanceof ApiError && err.code === 'INVALID_JSON'
  );
  await assert.rejects(
    readJson(new Request('https://example.test/api', { method: 'POST', body: 'not json' })),
    (err) => err instanceof ApiError && err.code === 'INVALID_JSON'
  );
  await assert.rejects(
    readJson(new Request('https://example.test/api', { method: 'POST', body: JSON.stringify({ x: 'y'.repeat(100) }) }), 40),
    (err) => err instanceof ApiError && err.code === 'BODY_TOO_LARGE' && err.status === 413
  );

  const res = json({ ok: true }, 201);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(await res.json(), { ok: true });

  const errRes = errorResponse(new ApiError(409, 'CONFLICT', 'nope'));
  assert.equal(errRes.status, 409);
  assert.deepEqual(await errRes.json(), { error: 'CONFLICT', message: 'nope' });
});

test('handleStatus gates sales on both the flag and a valid receiving address', async () => {
  const base = { PRICE_EUR_CENTS: '500', MAX_DEVICES: '10' };
  const closed = await handleStatus({ ...base, SALES_OPEN: 'false', LTC_ADDRESS: VALID_LTC_ADDRESS });
  assert.equal(closed.sales_open, false);
  assert.equal(closed.sales_flag_open, false);
  assert.equal(closed.payment_configured, true);
  assert.equal(closed.price_eur, '5.00');
  assert.equal(closed.max_devices, 10);
  assert.equal(closed.beta_ends_at, '2027-02-05T23:59:59Z');

  const noAddress = await handleStatus({ ...base, SALES_OPEN: 'true', LTC_ADDRESS: '' });
  assert.equal(noAddress.sales_open, false);
  assert.equal(noAddress.sales_flag_open, true);
  assert.equal(noAddress.payment_configured, false);

  const closedNoWallet = await handleStatus({ ...base, SALES_OPEN: 'false', LTC_ADDRESS: '' });
  assert.equal(closedNoWallet.sales_open, false);
  assert.equal(closedNoWallet.sales_flag_open, false);
  assert.equal(closedNoWallet.payment_configured, false);

  const badAddress = await handleStatus({ ...base, SALES_OPEN: 'true', LTC_ADDRESS: 'ltc1qnotvalid' });
  assert.equal(badAddress.sales_open, false);

  const open = await handleStatus({ ...base, SALES_OPEN: 'true', LTC_ADDRESS: VALID_LTC_ADDRESS });
  assert.equal(open.sales_open, true);
  assert.equal(open.payment_method, 'LTC');
});

test('handleAndroidUpdate serves only a complete, trustworthy manifest', async () => {
  const sha = 'ab'.repeat(32);
  const validManifest = {
    version_code: 4,
    version_name: '0.1.0',
    build_label: '0.1.0 beta 4',
    channel: 'beta',
    apk_url: 'https://github.com/bucks340/pixlguard/releases/download/v0.1.0-beta.4/PixlGuard-0.1.0-beta.4-android.apk',
    sha256: sha,
    size_bytes: 70_861_623,
    released_at: '2026-12-28',
    release_notes_url: 'https://github.com/bucks340/pixlguard/releases/tag/v0.1.0-beta.4',
  };
  const env = (manifest) => ({ ANDROID_UPDATE_MANIFEST: typeof manifest === 'string' ? manifest : JSON.stringify(manifest) });

  const ok = await handleAndroidUpdate(env(validManifest));
  assert.equal(ok.platform, 'android');
  assert.equal(ok.channel, 'beta');
  assert.equal(ok.version_code, 4);
  assert.equal(ok.sha256, sha);
  assert.equal(ok.apk_url, validManifest.apk_url);
  assert.equal(ok.release_notes_url, validManifest.release_notes_url);
  assert.equal(ok.min_supported_version_code, 1);
  assert.equal(ok.beta_ends_at, '2027-02-05T23:59:59Z');

  const defaults = await handleAndroidUpdate(env({ ...validManifest, build_label: '', channel: 'nightly' }));
  assert.equal(defaults.build_label, '0.1.0');
  assert.equal(defaults.channel, 'beta');

  const invalidCases = [
    { ...validManifest, version_code: 0 },
    { ...validManifest, version_code: '4' },
    { ...validManifest, version_name: '' },
    { ...validManifest, apk_url: 'http://github.com/bucks340/pixlguard/releases/download/x/y.apk' },
    { ...validManifest, apk_url: 'https://evil.example/PixlGuard.apk' },
    { ...validManifest, apk_url: 'https://github.com/someone/else/releases/download/x/y.apk' },
    { ...validManifest, sha256: 'xyz' },
    { ...validManifest, sha256: 'AB'.repeat(32) },
    { ...validManifest, size_bytes: 0 },
    { ...validManifest, size_bytes: 400 * 1024 * 1024 },
  ];
  for (const manifest of invalidCases) {
    await assert.rejects(
      handleAndroidUpdate(env(manifest)),
      (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE' && err.status === 503,
      JSON.stringify(manifest)
    );
  }
  await assert.rejects(handleAndroidUpdate({}), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');
  await assert.rejects(handleAndroidUpdate({ ANDROID_UPDATE_MANIFEST: 'not json' }), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');

  // Optional release notes URL must be a GitHub tag URL, otherwise it is dropped (not an error).
  const withoutNotes = await handleAndroidUpdate(env({ ...validManifest, release_notes_url: 'javascript:alert(1)' }));
  assert.equal(withoutNotes.release_notes_url, null);
});

test('handleWindowsUpdate serves only a complete, trustworthy EXE manifest', async () => {
  const sha = 'cd'.repeat(32);
  const validManifest = {
    version_code: 14,
    version_name: '0.1.10',
    build_label: '0.1.10 beta',
    channel: 'beta',
    installer_url: 'https://github.com/bucks340/pixlguard/releases/download/v0.1.10/PixlGuard-0.1.10-windows-x64-setup.exe',
    sha256: sha,
    size_bytes: 13_522_303,
    released_at: '2026-12-29',
    release_notes_url: 'https://github.com/bucks340/pixlguard/releases/tag/v0.1.10',
  };
  const env = (manifest) => ({ WINDOWS_UPDATE_MANIFEST: typeof manifest === 'string' ? manifest : JSON.stringify(manifest) });

  const ok = await handleWindowsUpdate(env(validManifest));
  assert.equal(ok.platform, 'windows');
  assert.equal(ok.channel, 'beta');
  assert.equal(ok.version_code, 14);
  assert.equal(ok.sha256, sha);
  assert.equal(ok.installer_url, validManifest.installer_url);
  assert.equal(ok.release_notes_url, validManifest.release_notes_url);
  assert.equal(ok.min_supported_version_code, 1);
  assert.equal(ok.beta_ends_at, '2027-02-05T23:59:59Z');
  assert.equal('apk_url' in ok, false);

  const defaults = await handleWindowsUpdate(env({ ...validManifest, build_label: '', channel: 'nightly' }));
  assert.equal(defaults.build_label, '0.1.10');
  assert.equal(defaults.channel, 'beta');

  const invalidCases = [
    { ...validManifest, version_code: 0 },
    { ...validManifest, version_code: '14' },
    { ...validManifest, version_name: '' },
    { ...validManifest, installer_url: 'http://github.com/bucks340/pixlguard/releases/download/x/y.exe' },
    { ...validManifest, installer_url: 'https://evil.example/PixlGuard-setup.exe' },
    { ...validManifest, installer_url: 'https://github.com/someone/else/releases/download/x/y.exe' },
    { ...validManifest, installer_url: 'https://github.com/bucks340/pixlguard/releases/download/x/y.zip' },
    { ...validManifest, installer_url: 'https://pixlguard.infinitepixelworks.workers.dev/y.exe' },
    { ...validManifest, installer_url: undefined, apk_url: 'https://github.com/bucks340/pixlguard/releases/download/x/y.apk' },
    { ...validManifest, sha256: 'xyz' },
    { ...validManifest, sha256: 'CD'.repeat(32) },
    { ...validManifest, size_bytes: 0 },
    { ...validManifest, size_bytes: 400 * 1024 * 1024 },
  ];
  for (const manifest of invalidCases) {
    await assert.rejects(
      handleWindowsUpdate(env(manifest)),
      (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE' && err.status === 503,
      JSON.stringify(manifest)
    );
  }
  await assert.rejects(handleWindowsUpdate({}), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');
  await assert.rejects(handleWindowsUpdate({ WINDOWS_UPDATE_MANIFEST: 'not json' }), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');

  const withoutNotes = await handleWindowsUpdate(env({ ...validManifest, release_notes_url: 'javascript:alert(1)' }));
  assert.equal(withoutNotes.release_notes_url, null);
});

test('handleMacosUpdate serves only a complete, trustworthy ZIP manifest', async () => {
  const sha = 'ef'.repeat(32);
  const validManifest = {
    version_code: 18,
    version_name: '0.1.14',
    build_label: '0.1.14 beta',
    channel: 'beta',
    zip_url: 'https://github.com/bucks340/pixlguard/releases/download/v0.1.14/PixlGuard-0.1.14-macos-universal-unsigned.zip',
    sha256: sha,
    size_bytes: 27_259_059,
    released_at: '2026-12-29',
    release_notes_url: 'https://github.com/bucks340/pixlguard/releases/tag/v0.1.14',
  };
  const env = (manifest) => ({ MACOS_UPDATE_MANIFEST: typeof manifest === 'string' ? manifest : JSON.stringify(manifest) });

  const ok = await handleMacosUpdate(env(validManifest));
  assert.equal(ok.platform, 'macos');
  assert.equal(ok.channel, 'beta');
  assert.equal(ok.version_code, 18);
  assert.equal(ok.sha256, sha);
  assert.equal(ok.zip_url, validManifest.zip_url);
  assert.equal(ok.release_notes_url, validManifest.release_notes_url);
  assert.equal(ok.min_supported_version_code, 1);
  assert.equal(ok.beta_ends_at, '2027-02-05T23:59:59Z');
  assert.equal('apk_url' in ok, false);
  assert.equal('installer_url' in ok, false);

  const defaults = await handleMacosUpdate(env({ ...validManifest, build_label: '', channel: 'nightly' }));
  assert.equal(defaults.build_label, '0.1.14');
  assert.equal(defaults.channel, 'beta');

  const invalidCases = [
    { ...validManifest, version_code: 0 },
    { ...validManifest, version_code: '18' },
    { ...validManifest, version_name: '' },
    { ...validManifest, zip_url: 'http://github.com/bucks340/pixlguard/releases/download/x/y.zip' },
    { ...validManifest, zip_url: 'https://evil.example/PixlGuard-macos.zip' },
    { ...validManifest, zip_url: 'https://github.com/someone/else/releases/download/x/y.zip' },
    { ...validManifest, zip_url: 'https://github.com/bucks340/pixlguard/releases/download/x/PixlGuard-macos.dmg' },
    { ...validManifest, zip_url: 'https://github.com/bucks340/pixlguard/releases/download/x/PixlGuard-windows-x64-setup.exe' },
    { ...validManifest, zip_url: 'https://pixlguard.infinitepixelworks.workers.dev/y.zip' },
    { ...validManifest, zip_url: undefined, apk_url: 'https://github.com/bucks340/pixlguard/releases/download/x/y.apk' },
    { ...validManifest, sha256: 'xyz' },
    { ...validManifest, sha256: 'EF'.repeat(32) },
    { ...validManifest, size_bytes: 0 },
    { ...validManifest, size_bytes: 400 * 1024 * 1024 },
  ];
  for (const manifest of invalidCases) {
    await assert.rejects(
      handleMacosUpdate(env(manifest)),
      (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE' && err.status === 503,
      JSON.stringify(manifest)
    );
  }
  await assert.rejects(handleMacosUpdate({}), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');
  await assert.rejects(handleMacosUpdate({ MACOS_UPDATE_MANIFEST: 'not json' }), (err) => err instanceof ApiError && err.code === 'UPDATE_MANIFEST_UNAVAILABLE');

  const withoutNotes = await handleMacosUpdate(env({ ...validManifest, release_notes_url: 'javascript:alert(1)' }));
  assert.equal(withoutNotes.release_notes_url, null);
});
