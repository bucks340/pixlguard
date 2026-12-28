// End-to-end test for the local licensing Worker (wrangler dev --local).
//
// Requires:
//   BASE         - main test Worker (SALES_OPEN=true, quote 30 min, 12 orders/h)
//   MOCK         - test/mock-upstream.mjs
//   EXPIRY_BASE  - second Worker with QUOTE_MINUTES=0, PAYMENT_GRACE_HOURS=0,
//                  MAX_ORDERS_PER_HOUR=2 (for expiry and rate-limit checks)
//
// Run with: node test/e2e.mjs

import assert from 'node:assert/strict';

const BASE = process.env.E2E_BASE || 'http://127.0.0.1:8787';
const MOCK = process.env.E2E_MOCK || 'http://127.0.0.1:8788';
const EXPIRY_BASE = process.env.E2E_EXPIRY_BASE || 'http://127.0.0.1:8789';
const ADDRESS = process.env.E2E_ADDRESS || 'ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0';
const OTHER_ADDRESS = 'ltc1q000000000000000000000000000000000000000';

let section = '';
let checks = 0;
function ok(condition, message) {
  assert.ok(condition, `[${section}] ${message}`);
  checks++;
}
function eq(actual, expected, message) {
  assert.deepEqual(actual, expected, `[${section}] ${message}`);
  checks++;
}

async function call(base, path, { method = 'GET', body, raw } = {}) {
  const init = { method, headers: {} };
  if (raw !== undefined) {
    init.body = raw;
    init.headers['content-type'] = 'application/json';
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers['content-type'] = 'application/json';
  }
  const res = await fetch(base + path, init);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

async function mockPost(path, body = {}) {
  const res = await fetch(MOCK + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`mock ${path} failed: ${res.status}`);
}
async function mockTip() {
  return Number(await (await fetch(MOCK + '/api/blocks/tip/height')).text());
}
async function mockReset({ rate = 50, tip = 1_000_000 } = {}) {
  await mockPost('/control/reset', { rate, tip });
}
async function mockSetTip(tip) {
  await mockPost('/control/tip', { tip });
}
async function mockSetTx({ txid, outputs, confirmed = true, confirmations = 0, blockHeight, blockTime }) {
  let height = blockHeight;
  if (confirmed && height === undefined) {
    height = (await mockTip()) - confirmations + 1;
  }
  await mockPost('/control/tx', {
    txid,
    outputs,
    confirmed,
    block_height: height,
    block_time: blockTime ?? 1_798_500_000,
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const txid = (n) => n.toString(16).padStart(64, '0');
const KEY_RE = /^PIXL-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/;
const TX_RE = /^PXL1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

async function createOrder(base = BASE) {
  const res = await call(base, '/api/orders', { method: 'POST', body: {} });
  assert.equal(res.status, 201, `create order failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function activate(key, deviceId, name, platform = 'windows', appVersion = '0.1.0') {
  return call(BASE, '/api/license/activate', {
    method: 'POST',
    body: { key, device_id: deviceId, device_name: name, platform, app_version: appVersion },
  });
}

async function main() {
  await mockReset();

  // -------------------------------------------------------------------------
  section = 'status';
  const status = await call(BASE, '/api/status');
  eq(status.status, 200, 'status is 200');
  eq(status.data.sales_open, true, 'sales open when flag + address are set');
  eq(status.data.price_eur, '5.00', 'price is €5.00');
  eq(status.data.price_eur_cents, 500, 'price in cents');
  eq(status.data.max_devices, 10, '10 devices per key');
  eq(status.data.required_confirmations, 2, '2 confirmations required');
  eq(status.data.payment_method, 'LTC', 'payment method is LTC');
  eq(status.headers.get('cache-control'), 'no-store', 'API responses are not cached');
  eq(status.headers.get('x-content-type-options'), 'nosniff', 'nosniff header on API responses');

  // -------------------------------------------------------------------------
  section = 'create order + locked quote';
  const orderA = await createOrder();
  ok(/^[a-f0-9]{32}$/.test(orderA.order_id), 'order id is 32 hex chars');
  eq(orderA.status, 'pending', 'new order is pending');
  eq(orderA.address, ADDRESS, 'order uses configured receiving address');
  eq(orderA.eur, '5.00', 'order EUR price');
  eq(orderA.amount_sats, 10_200_000, 'quote = ceil(5 / 50 * 1e8 * 1.02)');
  eq(orderA.amount_ltc, '0.10200000', 'LTC amount formatted with 8 decimals');
  eq(orderA.ltc_eur_rate, 50, 'locked rate');
  eq(orderA.expires_at - orderA.created_at, 1800, 'quote locked for 30 minutes');
  eq(orderA.license_key, null, 'no license key before payment');
  eq(orderA.paid_sats, 0, 'nothing paid yet');
  eq(orderA.txids.length, 0, 'no txids yet');

  // Rate change after order creation must not change the locked quote.
  await mockPost('/control/rate', { rate: 80 });
  const locked = await call(BASE, `/api/orders/${orderA.order_id}`);
  eq(locked.status, 200, 'get order 200');
  eq(locked.data.amount_sats, 10_200_000, 'quote stays locked when rate moves');
  const orderB = await createOrder();
  eq(orderB.amount_sats, 6_375_000, 'next order uses new rate: 5 / 80 * 1e8 * 1.02');
  eq(orderB.amount_ltc, '0.06375000', 'new LTC amount');
  await mockPost('/control/rate', { rate: 50 });
  const orderC = await createOrder();
  eq(orderC.amount_sats, 10_200_000, 'rate back to 50');

  // -------------------------------------------------------------------------
  section = 'order lookup errors';
  eq((await call(BASE, '/api/orders/00000000000000000000000000000000')).status, 404, 'unknown order');
  eq((await call(BASE, '/api/orders/00000000000000000000000000000000')).data.error, 'ORDER_NOT_FOUND', 'order error code');
  eq((await call(BASE, '/api/orders/not-an-order')).status, 404, 'malformed order id');

  // -------------------------------------------------------------------------
  section = 'transaction submission validation';
  let res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', body: { txid: 'abc' } });
  eq(res.status, 400, 'short txid rejected');
  eq(res.data.error, 'INVALID_TXID', 'invalid txid error code');
  res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', body: {} });
  eq(res.status, 400, 'missing txid rejected');
  res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', raw: 'not json' });
  eq(res.status, 400, 'non-JSON body rejected');
  eq(res.data.error, 'INVALID_JSON', 'invalid JSON error code');
  res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', body: { txid: txid(999) } });
  eq(res.status, 404, 'unknown txid not found');
  eq(res.data.error, 'TX_NOT_FOUND', 'tx not found error code');

  // -------------------------------------------------------------------------
  section = 'payment confirmation flow (order A)';
  const tx1 = txid(1);
  // 1 confirmation is not enough.
  await mockSetTx({
    txid: tx1,
    outputs: [
      { address: OTHER_ADDRESS, value: 5_000 },
      { address: ADDRESS, value: 10_200_000 },
    ],
    confirmations: 1,
  });
  res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', body: { txid: tx1.toUpperCase() } });
  eq(res.status, 200, 'tx submitted');
  eq(res.data.status, 'pending', 'still pending at 1 confirmation');
  eq(res.data.paid_sats, 0, 'not credited yet');
  eq(res.data.txids.length, 1, 'tx recorded');
  eq(res.data.txids[0].confirmations, 1, '1 confirmation');
  eq(res.data.txids[0].credited, false, 'not credited at 1 confirmation');
  eq(res.data.txids[0].sats, 10_200_000, 'outputs to the order address summed');
  eq(res.data.license_key, null, 'no license yet');

  // One more block -> 2 confirmations -> credited and license issued.
  await mockSetTip(1_000_001);
  res = await call(BASE, `/api/orders/${orderA.order_id}`);
  eq(res.data.status, 'paid', 'paid at 2 confirmations');
  eq(res.data.paid_sats, 10_200_000, 'paid sats credited');
  eq(res.data.paid_ltc, '0.10200000', 'paid LTC');
  eq(res.data.remaining_sats, 0, 'nothing remaining');
  ok(KEY_RE.test(res.data.license_key || ''), `license key format: ${res.data.license_key}`);
  ok(/^lic_[a-f0-9]{24}$/.test(res.data.license_id || ''), 'license id format');
  ok(Number.isInteger(res.data.paid_at) && res.data.paid_at > 0, 'paid_at set');
  eq(res.data.txids[0].confirmations, 2, '2 confirmations');
  eq(res.data.txids[0].credited, true, 'tx credited');
  const keyA = res.data.license_key;
  const licenseA = res.data.license_id;

  const again = await call(BASE, `/api/orders/${orderA.order_id}`);
  eq(again.data.license_key, keyA, 'license key stable across polls');
  eq(again.data.license_id, licenseA, 'license id stable across polls');
  res = await call(BASE, `/api/orders/${orderA.order_id}/tx`, { method: 'POST', body: { txid: tx1 } });
  eq(res.status, 200, 'submitting to a paid order is idempotent');
  eq(res.data.license_key, keyA, 'same key returned');

  // -------------------------------------------------------------------------
  section = 'txid reuse protection';
  res = await call(BASE, `/api/orders/${orderB.order_id}/tx`, { method: 'POST', body: { txid: tx1 } });
  eq(res.status, 409, 'same txid cannot pay another order');
  eq(res.data.error, 'TXID_ALREADY_USED', 'txid reuse error code');

  const tx2 = txid(2);
  await mockSetTx({ txid: tx2, outputs: [{ address: ADDRESS, value: 6_375_000 }], confirmed: false });
  res = await call(BASE, `/api/orders/${orderB.order_id}/tx`, { method: 'POST', body: { txid: tx2 } });
  eq(res.status, 200, 'mempool tx accepted for bookkeeping');
  eq(res.data.status, 'pending', 'mempool tx does not pay yet');
  eq(res.data.txids[0].confirmations, 0, '0 confirmations in mempool');
  eq(res.data.txids[0].credited, false, 'mempool tx not credited');
  res = await call(BASE, `/api/orders/${orderC.order_id}/tx`, { method: 'POST', body: { txid: tx2 } });
  eq(res.status, 409, 'pending txid is already claimed by order B');
  eq(res.data.error, 'TXID_ALREADY_USED', 'pending txid reuse error code');

  // -------------------------------------------------------------------------
  section = 'underpayment + second transaction (order C)';
  const tx3 = txid(3);
  await mockSetTx({ txid: tx3, outputs: [{ address: ADDRESS, value: 5_000_000 }], confirmations: 3 });
  res = await call(BASE, `/api/orders/${orderC.order_id}/tx`, { method: 'POST', body: { txid: tx3 } });
  eq(res.status, 200, 'partial payment accepted');
  eq(res.data.status, 'pending', 'underpaid order stays pending');
  eq(res.data.paid_sats, 5_000_000, 'partial amount credited');
  eq(res.data.remaining_sats, 5_200_000, 'remaining amount computed');
  eq(res.data.license_key, null, 'no license for underpayment');

  const tx4 = txid(4);
  await mockSetTx({ txid: tx4, outputs: [{ address: OTHER_ADDRESS, value: 5_200_000 }], confirmations: 3 });
  res = await call(BASE, `/api/orders/${orderC.order_id}/tx`, { method: 'POST', body: { txid: tx4 } });
  eq(res.status, 422, 'tx paying another address rejected');
  eq(res.data.error, 'TX_DOES_NOT_PAY_ADDRESS', 'wrong address error code');

  const tx5 = txid(5);
  await mockSetTx({ txid: tx5, outputs: [{ address: ADDRESS, value: 5_200_000 }], confirmed: false });
  res = await call(BASE, `/api/orders/${orderC.order_id}/tx`, { method: 'POST', body: { txid: tx5 } });
  eq(res.status, 200, 'second tx accepted');
  eq(res.data.status, 'pending', 'second tx still unconfirmed');
  eq(res.data.paid_sats, 5_000_000, 'only confirmed tx counted');

  // Confirm neq of tx5, then poll: order C becomes paid.
  await mockSetTx({ txid: tx5, outputs: [{ address: ADDRESS, value: 5_200_000 }], confirmations: 2 });
  res = await call(BASE, `/api/orders/${orderC.order_id}`);
  eq(res.data.status, 'paid', 'topped-up order paid after poll');
  eq(res.data.paid_sats, 10_200_000, 'sum of credited transactions');
  ok(KEY_RE.test(res.data.license_key || ''), 'license issued for order C');
  eq(res.data.txids.length, 2, 'two txids recorded');
  ok(res.data.txids.every((t) => t.credited === true), 'both txids credited');

  // Confirm tx2 -> order B gets paid too.
  await mockSetTx({ txid: tx2, outputs: [{ address: ADDRESS, value: 6_375_000 }], confirmations: 2 });
  res = await call(BASE, `/api/orders/${orderB.order_id}`);
  eq(res.data.status, 'paid', 'order B paid after tx2 confirms');
  eq(res.data.paid_sats, 6_375_000, 'order B paid amount');
  ok(KEY_RE.test(res.data.license_key || ''), 'license issued for order B');
  ok(res.data.license_key !== keyA, 'different order gets a different key');

  // -------------------------------------------------------------------------
  section = 'license activation';
  const dev1 = 'device-test-0001';
  const dev2 = 'device-test-0002';
  const deviceId = (n) => `device-test-${String(n).padStart(4, '0')}`;

  res = await activate(keyA.toLowerCase(), dev1, 'Test PC', 'windows', '0.1.0-beta.1');
  eq(res.status, 200, 'activate first device');
  eq(res.data.license_id, licenseA, 'license id matches');
  eq(res.data.key_prefix, keyA.slice(0, 10), 'key prefix for display');
  eq(res.data.active_devices, 1, '1 active device');
  eq(res.data.max_devices, 10, '10 max devices');
  ok(/^act_[a-f0-9]{24}$/.test(res.data.activation_id || ''), 'activation id format');
  ok(TX_RE.test(res.data.certificate || ''), 'certificate token format');
  const now = Math.floor(Date.now() / 1000);
  ok(Math.abs(res.data.certificate_expires_at - (now + 45 * 86400)) <= 10, 'certificate valid ~45 days');
  const act1 = res.data.activation_id;
  const cert1 = res.data.certificate;

  res = await activate(keyA, dev1, 'Test PC renamed', 'windows', '0.1.0-beta.1');
  eq(res.status, 200, 'same device re-activation');
  eq(res.data.activation_id, act1, 'same activation id reused');
  eq(res.data.active_devices, 1, 're-activation does not consume a seat');

  res = await activate('not-a-key', dev1, 'Test PC');
  eq(res.status, 400, 'malformed key rejected');
  eq(res.data.error, 'INVALID_KEY', 'malformed key error code');
  res = await activate('PIXL-00000-00000-00000-00000', dev1, 'Test PC');
  eq(res.status, 404, 'unknown key rejected');
  eq(res.data.error, 'INVALID_KEY', 'unknown key error code');
  res = await activate(keyA, dev1, 'Test PC', 'ios');
  eq(res.status, 400, 'unsupported platform rejected');
  eq(res.data.error, 'INVALID_PLATFORM', 'platform error code');
  res = await activate(keyA, 'tiny', 'Test PC');
  eq(res.status, 400, 'bad device id rejected');
  eq(res.data.error, 'INVALID_DEVICE', 'device id error code');

  const certs = { 1: cert1 };
  const acts = { 1: act1 };
  for (let n = 2; n <= 10; n++) {
    res = await activate(keyA, deviceId(n), `Device ${n}`, n % 2 ? 'android' : 'windows', '0.1.0-beta.1');
    eq(res.status, 200, `activate device ${n}`);
    eq(res.data.active_devices, n, `active devices = ${n}`);
    certs[n] = res.data.certificate;
    acts[n] = res.data.activation_id;
  }
  ok(new Set(Object.values(certs)).size === 10, 'each device gets a distinct certificate');
  res = await activate(keyA, deviceId(11), 'Device 11');
  eq(res.status, 409, '11th device rejected');
  eq(res.data.error, 'DEVICE_LIMIT_REACHED', 'device limit error code');

  // -------------------------------------------------------------------------
  section = 'device list + certificate validation';
  res = await call(BASE, '/api/license/devices', { method: 'POST', body: { key: keyA } });
  eq(res.status, 200, 'device list with key');
  eq(res.data.active_devices, 10, '10 active devices listed');
  eq(res.data.max_devices, 10, 'max devices 10');
  eq(res.data.devices.length, 10, '10 device rows');
  ok(res.data.devices.some((d) => d.name === 'Test PC renamed' && d.platform === 'windows'), 'device rename persisted');
  ok(res.data.devices.some((d) => d.name === 'Device 2' && d.platform === 'windows'), 'device 2 platform recorded');
  ok(res.data.devices.every((d) => Number.isInteger(d.activated_at) && Number.isInteger(d.last_seen_at)), 'device timestamps present');
  ok(!JSON.stringify(res.data).includes('key_hash'), 'device list never exposes key hashes');
  res = await call(BASE, '/api/license/devices', { method: 'POST', body: { key: 'PIXL-00000-00000-00000-00000' } });
  eq(res.status, 404, 'device list with unknown key rejected');

  res = await call(BASE, '/api/license/validate', { method: 'POST', body: { certificate: cert1 } });
  eq(res.status, 200, 'validate certificate');
  eq(res.data.license_id, licenseA, 'validated license id');
  eq(res.data.activation_id, act1, 'validated activation id');
  eq(res.data.active_devices, 10, 'active devices reported');
  ok(TX_RE.test(res.data.certificate || ''), 'fresh certificate returned');
  res = await call(BASE, '/api/license/validate', { method: 'POST', body: { certificate: 'garbage' } });
  eq(res.status, 400, 'garbage certificate rejected');
  eq(res.data.error, 'INVALID_CERTIFICATE', 'certificate error code');
  res = await call(BASE, '/api/license/validate', {
    method: 'POST',
    body: { certificate: cert1.slice(0, -3) + (cert1.endsWith('AAA') ? 'BBB' : 'AAA') },
  });
  eq(res.status, 400, 'tampered certificate rejected');

  // -------------------------------------------------------------------------
  section = 'device removal / reactivation';
  res = await call(BASE, '/api/license/deactivate', { method: 'POST', body: { key: keyA, activation_id: acts[2] } });
  eq(res.status, 200, 'deactivate device 2');
  eq(res.data.active_devices, 9, '9 active after removal');
  eq(res.data.devices.length, 9, '9 device rows after removal');

  res = await call(BASE, '/api/license/validate', { method: 'POST', body: { certificate: certs[2] } });
  eq(res.status, 403, 'removed device certificate no longer validates');
  eq(res.data.error, 'DEVICE_REVOKED', 'revoked device error code');

  res = await activate(keyA, deviceId(11), 'Device 11', 'android', '0.1.0-beta.1');
  eq(res.status, 200, 'freed seat can be used by device 11');
  eq(res.data.active_devices, 10, 'back to 10 active devices');

  res = await call(BASE, '/api/license/deactivate', { method: 'POST', body: { key: keyA, device_id: dev2 } });
  eq(res.status, 404, 'removing an already removed device is 404');
  eq(res.data.error, 'DEVICE_NOT_FOUND', 'device not found error code');

  res = await activate(keyA, dev2, 'Device 2 (reactivate)');
  eq(res.status, 409, 'reactivation blocked while full');
  eq(res.data.error, 'DEVICE_LIMIT_REACHED', 'reactivation limit error code');

  await call(BASE, '/api/license/deactivate', { method: 'POST', body: { key: keyA, activation_id: acts[3] } });
  res = await activate(keyA, dev2, 'Device 2 (reactivate)');
  eq(res.status, 200, 'reactivation after freeing a seat');
  eq(res.data.activation_id, acts[2], 'reactivation reuses the original activation id');
  eq(res.data.active_devices, 10, '10 active devices again');
  res = await call(BASE, '/api/license/validate', { method: 'POST', body: { certificate: certs[2] } });
  eq(res.status, 200, 'reactivated device certificate validates again');

  res = await call(BASE, '/api/license/deactivate', { method: 'POST', body: { key: keyA } });
  eq(res.status, 400, 'deactivate without identifiers rejected');
  eq(res.data.error, 'INVALID_REQUEST', 'deactivate request error code');

  // License C is independent from A and can still activate seats.
  const keyC = (await call(BASE, `/api/orders/${orderC.order_id}`)).data.license_key;
  res = await activate(keyC, 'device-other-0001', 'Other PC', 'windows', '0.1.0-beta.1');
  eq(res.status, 200, 'license C activates independently');
  eq(res.data.active_devices, 1, 'license C has its own seats');
  ok(res.data.license_id !== licenseA, 'license C is distinct');

  // -------------------------------------------------------------------------
  section = 'HTTP semantics';
  eq((await call(BASE, '/api/orders')).status, 405, 'GET /api/orders is 405');
  eq((await call(BASE, '/api/orders')).data.error, 'METHOD_NOT_ALLOWED', '405 error code');
  eq((await call(BASE, '/api/status', { method: 'POST', body: {} })).status, 405, 'POST /api/status is 405');
  eq((await call(BASE, `/api/orders/${orderA.order_id}/tx`)).status, 405, 'GET tx endpoint is 405');
  res = await call(BASE, '/api/unknown');
  eq(res.status, 404, 'unknown API route is JSON 404');
  eq(res.data.error, 'NOT_FOUND', 'unknown route error code');
  res = await call(BASE, '/api/license/devices', { method: 'POST', raw: 'not json' });
  eq(res.status, 400, 'non-JSON body on license endpoint rejected');
  eq(res.data.error, 'INVALID_JSON', 'invalid JSON error code');
  res = await call(BASE, '/api/license/activate', { method: 'POST', body: { key: keyA } });
  eq(res.status, 400, 'activation without device info rejected');

  // -------------------------------------------------------------------------
  section = 'quote expiry + rate limit (short-quote Worker)';
  res = await call(EXPIRY_BASE, '/api/status');
  eq(res.data.quote_minutes, 0, 'expiry worker uses 0 minute quotes');
  const orderE = await createOrder(EXPIRY_BASE);
  eq(orderE.expires_at, orderE.created_at, 'quote expires immediately');
  await sleep(1200);
  res = await call(EXPIRY_BASE, `/api/orders/${orderE.order_id}`);
  eq(res.data.status, 'expired', 'unpaid order marked expired');
  res = await call(EXPIRY_BASE, `/api/orders/${orderE.order_id}/tx`, { method: 'POST', body: { txid: txid(6) } });
  eq(res.status, 410, 'tx rejected after the payment grace period');
  eq(res.data.error, 'ORDER_EXPIRED', 'expired order error code');
  const orderF = await createOrder(EXPIRY_BASE);
  ok(orderF.order_id !== orderE.order_id, 'second order created');
  res = await call(EXPIRY_BASE, '/api/orders', { method: 'POST', body: {} });
  eq(res.status, 429, 'third order within the hour is rate limited');
  eq(res.data.error, 'RATE_LIMITED', 'rate limit error code');

  console.log(`\nE2E PASSED: ${checks} checks across ${section ? 'all sections' : 'sections'}.`);
}

main().catch((err) => {
  console.error('\nE2E FAILED:', err && err.stack ? err.stack : err);
  process.exit(1);
});
