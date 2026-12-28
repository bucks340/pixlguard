// Litecoin price discovery and transaction lookups for the checkout Worker.
//
// The Worker only talks to public HTTPS APIs configured through env vars:
//   - three EUR/LTC spot price sources (median is used for the locked quote)
//   - an Esplora-compatible Litecoin API (Litecoin Space by default) for tx lookups

import { ApiError, envInt } from './util.js';

const RATE_SOURCES = [
  {
    name: 'kraken',
    envKey: 'KRAKEN_URL',
    url: 'https://api.kraken.com/0/public/Ticker?pair=LTCEUR',
    parse: (body) => {
      const result = body && body.result && typeof body.result === 'object' ? body.result : null;
      if (!result) return NaN;
      const first = Object.values(result)[0];
      return Number(first && first.c ? first.c[0] : NaN);
    },
  },
  {
    name: 'coinbase',
    envKey: 'COINBASE_URL',
    url: 'https://api.coinbase.com/v2/prices/LTC-EUR/spot',
    parse: (body) => Number(body && body.data ? body.data.amount : NaN),
  },
  {
    name: 'bitstamp',
    envKey: 'BITSTAMP_URL',
    url: 'https://www.bitstamp.net/api/v2/ticker/ltceur/',
    parse: (body) => Number(body ? body.last : NaN),
  },
];

/** Returns the median EUR price of one LTC across the available spot sources. */
export async function fetchLtcEurRate(env, fetchImpl = fetch) {
  const results = await Promise.allSettled(
    RATE_SOURCES.map(async (source) => {
      const url = env[source.envKey] || source.url;
      const response = await fetchImpl(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw new Error(`${source.name} HTTP ${response.status}`);
      const rate = source.parse(await response.json());
      if (!Number.isFinite(rate) || rate <= 0) throw new Error(`${source.name} invalid rate`);
      return rate;
    })
  );
  const rates = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value)
    .sort((a, b) => a - b);
  if (rates.length === 0) {
    throw new ApiError(
      502,
      'RATE_UNAVAILABLE',
      'Could not fetch a Litecoin exchange rate right now. Please try again in a minute.'
    );
  }
  const mid = Math.floor(rates.length / 2);
  return rates.length % 2 === 1 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2;
}

/**
 * Converts a EUR price into lites (1 LTC = 100,000,000 lites) with a small
 * rate buffer, rounded up. A relative epsilon keeps exact values from being
 * bumped by one lite due to floating point noise.
 */
export function quoteSats({ eurCents, rateEur, bufferBps }) {
  if (!Number.isFinite(eurCents) || eurCents <= 0) throw new Error('invalid eurCents');
  if (!Number.isFinite(rateEur) || rateEur <= 0) throw new Error('invalid rateEur');
  if (!Number.isFinite(bufferBps) || bufferBps < 0 || bufferBps > 2000) throw new Error('invalid bufferBps');
  const priceEur = eurCents / 100;
  const raw = (priceEur / rateEur) * 1e8 * (1 + bufferBps / 10000);
  return Math.ceil(raw - raw * 1e-12);
}

export function formatLtc(sats) {
  return (Number(sats || 0) / 1e8).toFixed(8);
}

export function formatEur(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

function bech32Polymod(values) {
  const GENERATOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const value of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i++) {
      if ((top >> i) & 1) chk ^= GENERATOR[i];
    }
  }
  return chk;
}

/**
 * Validates a mainnet native-SegWit (bech32, witness v0) Litecoin address.
 * Only lowercase `ltc1...` P2WPKH (20-byte) or P2WSH (32-byte) addresses are
 * accepted, so a typo or a testnet address can never be used for orders.
 */
export function isValidLtcAddress(address) {
  if (typeof address !== 'string') return false;
  if (address.length < 14 || address.length > 90) return false;
  if (address !== address.toLowerCase()) return false;
  const separator = address.lastIndexOf('1');
  if (separator < 1 || separator + 7 > address.length) return false;
  const hrp = address.slice(0, separator);
  if (hrp !== 'ltc') return false;
  const data = [];
  for (const ch of address.slice(separator + 1)) {
    const index = BECH32_CHARSET.indexOf(ch);
    if (index === -1) return false;
    data.push(index);
  }
  const expanded = [
    ...[...hrp].map((c) => c.charCodeAt(0) >> 5),
    0,
    ...[...hrp].map((c) => c.charCodeAt(0) & 31),
  ];
  if (bech32Polymod([...expanded, ...data]) !== 1) return false;
  if (data[0] !== 0) return false; // witness version 0
  const program = data.slice(1, -6);
  return program.length === 20 || program.length === 32;
}

export function normalizeTxid(txid) {
  if (typeof txid !== 'string') return null;
  const normalized = txid.trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(normalized) ? normalized : null;
}

export function requiredConfirmations(env) {
  return Math.min(12, Math.max(1, envInt(env, 'REQUIRED_CONFIRMATIONS', 2)));
}

export function ltcApiBases(env) {
  return String(env.LTC_API_BASE || 'https://litecoinspace.org/api')
    .split(',')
    .map((base) => base.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

async function chainGetText(env, path, fetchImpl) {
  let lastError = null;
  for (const base of ltcApiBases(env)) {
    try {
      const response = await fetchImpl(`${base}${path}`, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 404) return { notFound: true };
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }
      return { text: await response.text() };
    } catch (err) {
      lastError = err;
    }
  }
  console.error('licensing worker: Litecoin API unavailable', lastError && lastError.message);
  throw new ApiError(
    502,
    'CHAIN_UNAVAILABLE',
    'The Litecoin network API could not be reached right now. Please try again in a minute.'
  );
}

export async function fetchTipHeight(env, fetchImpl = fetch) {
  const response = await chainGetText(env, '/blocks/tip/height', fetchImpl);
  if (response.notFound) throw new ApiError(502, 'CHAIN_UNAVAILABLE', 'The Litecoin tip height is unavailable.');
  const height = Number(String(response.text).trim());
  if (!Number.isSafeInteger(height) || height <= 0) {
    throw new ApiError(502, 'CHAIN_UNAVAILABLE', 'The Litecoin tip height is invalid.');
  }
  return height;
}

/**
 * Fetches a transaction and normalises it to the fields the checkout needs.
 * Works for both confirmed and mempool transactions (Esplora-style API).
 */
export async function fetchLtcTransaction(env, txid, fetchImpl = fetch) {
  const response = await chainGetText(env, `/tx/${txid}`, fetchImpl);
  if (response.notFound) {
    throw new ApiError(
      404,
      'TX_NOT_FOUND',
      'That transaction was not found on the Litecoin network yet. Wait a moment and try again.'
    );
  }
  let tx;
  try {
    tx = JSON.parse(response.text);
  } catch {
    throw new ApiError(502, 'CHAIN_UNAVAILABLE', 'The Litecoin network API returned an invalid response.');
  }
  const status = tx && tx.status && typeof tx.status === 'object' ? tx.status : {};
  const confirmed = status.confirmed === true;
  const blockHeight = Number.isSafeInteger(status.block_height) ? status.block_height : null;
  const blockTime = Number.isSafeInteger(status.block_time) ? status.block_time : null;
  let confirmations = 0;
  if (confirmed && blockHeight !== null) {
    const tip = await fetchTipHeight(env, fetchImpl);
    confirmations = Math.max(0, tip - blockHeight + 1);
  }
  const outputs = Array.isArray(tx && tx.vout)
    ? tx.vout.map((out) => ({
        address: out && typeof out.scriptpubkey_address === 'string' ? out.scriptpubkey_address : '',
        value: out && Number.isSafeInteger(out.value) && out.value >= 0 ? out.value : 0,
      }))
    : [];
  return { txid, confirmed, confirmations, blockHeight, blockTime, outputs };
}

/** Sums every output paying the given address, in lites. */
export function sumOutputsToAddress(tx, address) {
  if (!tx || !Array.isArray(tx.outputs) || typeof address !== 'string' || !address) return 0;
  let total = 0;
  for (const output of tx.outputs) {
    if (output.address === address) total += output.value;
  }
  return total;
}
