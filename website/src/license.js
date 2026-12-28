// License key format, device validation and signed offline entitlement tokens.
//
// Keys look like PIXL-XXXXX-XXXXX-XXXXX-XXXXX (Crockford base32, 100 bits of
// entropy). Only a SHA-256 hash of each key is stored in the licenses table;
// the plaintext key lives on the order row (reachable only with the order's
// 128-bit bearer id) so the buyer can read it on the success page.
//
// Certificates are Ed25519-signed tokens: PXL1.<base64url(payload)>.<base64url(sig)>.
// The private signing key is a Worker secret; the public key is in config so
// future app versions can verify certificates offline.

import { ApiError, base64UrlDecode, base64UrlEncode, clamp, envInt } from './util.js';

export const KEY_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: no I, L, O, U
const KEY_BODY_LENGTH = 20;
const KEY_GROUP_LENGTH = 5;
const KEY_GROUPS = 4;

export function generateLicenseKey() {
  const chars = [];
  const buffer = new Uint8Array(32);
  while (chars.length < KEY_BODY_LENGTH) {
    crypto.getRandomValues(buffer);
    for (const byte of buffer) {
      if (chars.length >= KEY_BODY_LENGTH) break;
      // 256 is divisible by 32, so masking the low 5 bits is uniform.
      chars.push(KEY_ALPHABET[byte & 31]);
    }
  }
  const body = chars.join('');
  const groups = [];
  for (let g = 0; g < KEY_GROUPS; g++) {
    groups.push(body.slice(g * KEY_GROUP_LENGTH, (g + 1) * KEY_GROUP_LENGTH));
  }
  return `PIXL-${groups.join('-')}`;
}

/**
 * Normalises user input to the canonical PIXL-XXXXX-XXXXX-XXXXX-XXXXX form,
 * accepting lowercase, missing/extra separators and common Crockford typos
 * (O -> 0, I/L -> 1). Returns null when the key cannot be valid.
 */
export function normalizeLicenseKey(input) {
  if (typeof input !== 'string' || input.length > 128) return null;
  let raw = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length === 24 && raw.startsWith('PIXL')) raw = raw.slice(4);
  if (raw.length !== KEY_BODY_LENGTH) return null;
  raw = raw.replace(/O/g, '0').replace(/[IL]/g, '1');
  for (const ch of raw) {
    if (!KEY_ALPHABET.includes(ch)) return null;
  }
  const groups = [];
  for (let g = 0; g < KEY_GROUPS; g++) {
    groups.push(raw.slice(g * KEY_GROUP_LENGTH, (g + 1) * KEY_GROUP_LENGTH));
  }
  return `PIXL-${groups.join('-')}`;
}

export function licenseKeyPrefix(canonicalKey) {
  return canonicalKey.slice(0, 'PIXL-XXXXX'.length);
}

export function validDeviceId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(value);
}

export function sanitizeDeviceName(value) {
  if (typeof value !== 'string') return 'Unknown device';
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
  return cleaned || 'Unknown device';
}

export function validPlatform(value) {
  return value === 'windows' || value === 'android';
}

export function sanitizeAppVersion(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[^0-9A-Za-z.+-]/g, '').slice(0, 20);
  return cleaned || null;
}

function licensingNotConfigured() {
  return new ApiError(503, 'LICENSING_NOT_CONFIGURED', 'License signing is not configured on the server yet.');
}

async function importSigningKey(env) {
  if (!env.LICENSE_SIGNING_KEY) throw licensingNotConfigured();
  let jwk;
  try {
    jwk = JSON.parse(env.LICENSE_SIGNING_KEY);
  } catch {
    throw licensingNotConfigured();
  }
  return crypto.subtle.importKey('jwk', jwk, { name: 'Ed25519' }, false, ['sign']);
}

async function importVerifyKey(env) {
  if (!env.LICENSE_PUBLIC_KEY) throw licensingNotConfigured();
  let jwk;
  try {
    jwk = JSON.parse(env.LICENSE_PUBLIC_KEY);
  } catch {
    throw licensingNotConfigured();
  }
  return crypto.subtle.importKey('jwk', jwk, { name: 'Ed25519' }, false, ['verify']);
}

/** Creates a signed entitlement token for one device activation. */
export async function issueCertificate(env, { licenseId, activationId, deviceId, now }) {
  const validDays = clamp(envInt(env, 'CERT_VALID_DAYS', 45), 1, 365);
  const payload = {
    v: 1,
    typ: 'pixlguard-license',
    lid: licenseId,
    aid: activationId,
    did: deviceId,
    plan: 'paid',
    iat: now,
    exp: now + validDays * 86400,
  };
  const payloadPart = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = `PXL1.${payloadPart}`;
  const key = await importSigningKey(env);
  const signature = await crypto.subtle.sign('Ed25519', key, new TextEncoder().encode(signingInput));
  return { token: `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`, payload };
}

/**
 * Verifies the token signature and structure. Does NOT check expiry or the
 * device/license state — callers do that against D1. Returns the payload or
 * null when the certificate is malformed or the signature is invalid.
 */
export async function verifyCertificate(env, token) {
  if (typeof token !== 'string' || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'PXL1') return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[1])));
    if (!payload || payload.v !== 1 || payload.typ !== 'pixlguard-license') return null;
    if (typeof payload.lid !== 'string' || typeof payload.aid !== 'string' || typeof payload.did !== 'string') {
      return null;
    }
    if (!Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp)) return null;
    const signature = base64UrlDecode(parts[2]);
    const key = await importVerifyKey(env);
    const valid = await crypto.subtle.verify(
      'Ed25519',
      key,
      signature,
      new TextEncoder().encode(`PXL1.${parts[1]}`)
    );
    return valid ? payload : null;
  } catch {
    return null;
  }
}
