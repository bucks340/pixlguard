# Litecoin Checkout & License Activation

This document describes the paid-release licence system that lives in the website Worker (`website/src/`): **€5 one-time, up to 10 devices per key, paid in Litecoin (LTC) on-chain to the receiving wallet, no accounts and no email**.

> **Current status: built, tested and deployed in sales-closed mode.** `SALES_OPEN` is `false` in production. The receiving wallet is configured to the owner's Litecoin address `ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0` (`LTC_ADDRESS`, mainnet bech32), so `payment_configured` is `true`; because the sales switch is off, `/license` still shows “Licenses are not on sale yet.” Sales must only be opened after the independent security audit is complete and the app-side license entry (see [Not yet implemented](#not-yet-implemented)) ships. Parent/guardian involvement remains for seller terms, tax and cashing out LTC.

## Overview

| Piece | Where |
|---|---|
| Worker code (API router, handlers, Litecoin/price clients, certificate signing) | `website/src/{worker,api,chain,license,util}.js` |
| D1 schema / migration | `website/migrations/0001_licensing.sql` |
| Worker + D1 + vars config | `website/wrangler.jsonc` |
| Checkout / device-management page | `website/public/license.html` + `license.js` (served at `/license`) |
| Self-hosted QR generator (MIT, v2.0.4) | `website/public/vendor/qrcode-generator.js` |
| Unit tests (`node --test`) | `website/test/unit.test.mjs` (15 tests) |
| Local end-to-end test + upstream mock | `website/test/e2e.mjs`, `website/test/mock-upstream.mjs` (177 checks) |

The Worker is part of the existing `pixlguard` Cloudflare Worker. `wrangler.jsonc` sets `assets.run_worker_first: ["/api/*"]`, so only `/api/*` reaches the Worker script; pages, fonts, scripts and images are still served directly from Cloudflare's static asset layer. All API responses are same-origin JSON with `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`. The page keeps the strict CSP in `_headers` (no inline scripts/styles, no third-party requests).

## Money flow

1. **Create order** (`POST /api/orders`): requires `SALES_OPEN=true` and a valid mainnet bech32 `LTC_ADDRESS`. The Worker fetches the EUR/LTC spot price from **Kraken, Coinbase and Bitstamp** in parallel (6 s timeout each), takes the **median** of the successful sources, and computes
   `amount_sats = ceil((price_eur / rate) * 1e8 * (1 + RATE_BUFFER_BPS/10000))` (default buffer 2%, relative epsilon avoids float off-by-one).
   The quote is locked for `QUOTE_MINUTES` (30) and stored with a random 128-bit order id (bearer token for the order). A license id, license key and key hash are pre-generated on the order row; the license only becomes an active row once the order is paid.
   Orders are rate-limited per client IP (`SHA-256(salt + IP)` only; the raw IP is never stored) to `MAX_ORDERS_PER_HOUR` (12).
2. **Pay on-chain**: `/license` shows the exact LTC amount, receiving address, `litecoin:` wallet link, a locally generated QR code (self-hosted `qrcode-generator`, no external QR service) and a live countdown.
3. **Submit txid** (`POST /api/orders/:id/tx`): the 64-hex txid is validated and the transaction is fetched **server-side** from an Esplora-compatible Litecoin API (`LTC_API_BASE`, default `https://litecoinspace.org/api`, comma-separated fallbacks allowed). The Worker sums every `vout` whose `scriptpubkey_address` equals the order's receiving address, asks for the tip height and computes confirmations. Client claims are never trusted.
   - A txid can only ever belong to **one order** (`order_txids.txid` is the primary key, enforced with `INSERT … ON CONFLICT DO NOTHING` + owner re-check) — prevents replaying one payment across orders.
   - Transactions are accepted while the order is pending and for `PAYMENT_GRACE_HOURS` (24) after the quote expires, so a payment sent just before expiry is not lost.
   - Mempool transactions (0 conf) are recorded and shown as “0 of 2 confirmations”; they are re-checked on each order poll (`GET /api/orders/:id`, UI polls every 12 s).
   - Amounts are credited only once `confirmations >= REQUIRED_CONFIRMATIONS` (2, ~5 minutes).
   - **Underpayments** are credited partially; the page shows the remaining LTC and accepts a second txid. **Overpayments** satisfy the order. A transaction paying a different address is rejected (`422 TX_DOES_NOT_PAY_ADDRESS`).
4. **Settle**: when credited sats ≥ quoted sats, one D1 batch marks the order `paid` and inserts the license row (`INSERT … SELECT … FROM orders WHERE status='paid' ON CONFLICT(order_id) DO NOTHING`), so concurrent polls are idempotent. The plaintext key is returned only in the order summary for the holder of the 128-bit order id.
5. **License key**: `PIXL-XXXXX-XXXXX-XXXXX-XXXXX` — 20 Crockford base32 characters (100 bits from `crypto.getRandomValues`). Input normalisation accepts lowercase, missing separators and Crockford typos (`O→0`, `I/L→1`). Only the SHA-256 hash of the canonical key is stored in `licenses`; the plaintext key sits on the order row so the buyer can read it again from their success page (no email is collected).
6. **Activation** (`POST /api/license/activate`): `{ key, device_id, device_name, platform: "windows"|"android", app_version? }`.
   - Device ids must match `^[A-Za-z0-9_-]{16,64}$` (the app generates a random install id). Device names are stripped of control characters and capped at 64 chars.
   - Re-activating the same device keeps its seat. A removed device can re-activate only if a seat is free. New devices are inserted with a single conditional `INSERT … SELECT … WHERE (active count) < max_devices`, so concurrent requests cannot exceed the cap.
   - Returns a signed **offline entitlement certificate**: `PXL1.<base64url(payload)>.<base64url(Ed25519 signature)>` with payload `{ v:1, typ:"pixlguard-license", lid, aid, did, plan:"paid", iat, exp }`. `CERT_VALID_DAYS` is 45. The private signing key is the Worker secret `LICENSE_SIGNING_KEY`; the public key is the `LICENSE_PUBLIC_KEY` config value (embedded in future app builds for offline verification).
7. **Validate / renew** (`POST /api/license/validate`): accepts an existing certificate, verifies its Ed25519 signature, checks the activation and license in D1, updates `last_seen_at` and returns a fresh certificate. A revoked device or license returns `403 DEVICE_REVOKED` / `LICENSE_REVOKED`. Structurally valid but expired certificates are still accepted so the app can renew them when online.
8. **Device management** (`/license#devices`): the key is the only credential (no accounts).
   - `POST /api/license/devices { key }` → seats used + active devices (name, platform, app version, activated/last seen dates). Key hashes are never returned.
   - `POST /api/license/deactivate { key, activation_id | device_id }` → marks the activation revoked (frees a seat). Vault data on the device is untouched. The next `/validate` call for that device returns `403 DEVICE_REVOKED`.

### D1 tables

- `orders` — id, timestamps, status (`pending|paid|expired`), EUR cents, locked rate, buffer, quoted/paid sats, address, salted IP hash, pre-generated license material (`license_id`, `license_key`, `license_key_hash`, `license_prefix`).
- `order_txids` — txid (PK), order id, first seen, sats, confirmations, block height/time, credited_at, last_checked_at.
- `licenses` — id, order id (unique), key hash (unique), key prefix, max devices, status, created_at.
- `activations` — id, license id, device id, device name, platform, app version, created_at, last_seen_at, revoked_at, unique `(license_id, device_id)`.

## API summary

| Method & path | Purpose | Notes |
|---|---|---|
| `GET /api/status` | Public sale state + pricing/limits | `sales_open` is true only when `SALES_OPEN=true` **and** `LTC_ADDRESS` validates |
| `POST /api/orders` | Create an order with a locked LTC quote | `503 SALES_CLOSED` until sales open; `429 RATE_LIMITED` per IP/hour |
| `GET /api/orders/:id` | Order summary, tx confirmations, license key when paid | Order id is a 128-bit bearer token; re-checks pending txids |
| `POST /api/orders/:id/tx` | Submit a txid for verification | `400 INVALID_TXID`, `404 TX_NOT_FOUND`, `409 TXID_ALREADY_USED`, `410 ORDER_EXPIRED`, `422 TX_DOES_NOT_PAY_ADDRESS`, `502 CHAIN_UNAVAILABLE` |
| `POST /api/license/activate` | Activate a device with a license key | `409 DEVICE_LIMIT_REACHED` at 10 active devices; returns certificate |
| `POST /api/license/validate` | Validate a certificate and renew it | `403 DEVICE_REVOKED`, `403 LICENSE_REVOKED`, `400 INVALID_CERTIFICATE` |
| `POST /api/license/devices` | List active devices for a key | Key is the bearer credential |
| `POST /api/license/deactivate` | Remove a device from a key | Frees a seat; vault data is never touched |

All error responses are `{ "error": "CODE", "message": "human readable" }`. Unknown API routes return JSON `404`; wrong methods return `405 METHOD_NOT_ALLOWED`; bodies are capped at 4 KiB.

## Configuration

Non-secret settings in `website/wrangler.jsonc` → `vars`:

| Var | Current value | Meaning |
|---|---|---|
| `SALES_OPEN` | `"false"` | Master switch. Keep `false` until the audit is complete, the wallet is set and the apps can accept keys. |
| `LTC_ADDRESS` | `ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0` | The owner's receiving Litecoin wallet (mainnet, lowercase `ltc1…` bech32 v0). Validated at runtime; orders are refused while empty or invalid. Change it in `wrangler.jsonc` and redeploy if the wallet changes. |
| `PRICE_EUR_CENTS` | `"500"` | €5.00 |
| `MAX_DEVICES` | `"10"` | Active devices per key |
| `QUOTE_MINUTES` | `"30"` | Locked quote lifetime |
| `PAYMENT_GRACE_HOURS` | `"24"` | How long an expired quote still accepts txid submissions |
| `REQUIRED_CONFIRMATIONS` | `"2"` | Confirmations before crediting |
| `RATE_BUFFER_BPS` | `"200"` | 2% buffer on the LTC quote |
| `MAX_ORDERS_PER_HOUR` | `"12"` | Per-IP order rate limit |
| `CERT_VALID_DAYS` | `"45"` | Offline certificate lifetime |
| `LTC_API_BASE` | `"https://litecoinspace.org/api"` | Esplora-compatible Litecoin API (comma-separated fallbacks allowed) |
| `LICENSE_PUBLIC_KEY` | Ed25519 public JWK | Verifies certificates (`x: dZqtn5ITm4PrsMvO6rT5yBEedpFUx8C_syMGzDDQP2g`) |

Secrets (set with Wrangler, never committed):

- `LICENSE_SIGNING_KEY` — the Ed25519 **private JWK** (JSON). Stored outside the repo in `..\pixlguard-keys\license-signing-key.private.jwk.json`; uploaded with
  `cmd /c "npx wrangler secret put LICENSE_SIGNING_KEY < ..\pixlguard-keys\license-signing-key.private.jwk.json"`.
  If the secret is missing, activation/validation return `503 LICENSING_NOT_CONFIGURED`; order creation and device listing keep working.
- Optional `IP_HASH_SALT` — salt for IP hashing (a default constant is used if unset).
- Optional URL overrides for local testing: `KRAKEN_URL`, `COINBASE_URL`, `BITSTAMP_URL`.

The license-signing keypair and its usage notes live in the workspace's sibling `..\pixlguard-keys\` folder, outside the repository, alongside the Android keystore: `license-signing-key.private.jwk.json`, `license-signing-key.public.jwk.json`, `LICENSE-SIGNING-KEY-README.txt`. **Back these up offline.** Rotating the key requires updating the Worker secret + `LICENSE_PUBLIC_KEY` and shipping apps that trust the new public key.

The D1 database `pixlguard-licenses` (binding `DB`, id `868dd94f-8a91-486b-9bc1-a41cd6328948`) was created with `npx wrangler d1 create pixlguard-licenses` and migrated with `npx wrangler d1 migrations apply DB --remote`.

## Opening sales after the audit

1. Finish the independent audit, arrange parent/guardian-owned seller terms, tax/records process and app-side license entry.
2. Confirm the receiving wallet in `wrangler.jsonc` → `vars.LTC_ADDRESS` — already set to the owner's address `ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0` (lowercase `ltc1…`, validated by the Worker). Update it and redeploy if the receiving wallet changes.
3. Confirm the Worker secret `LICENSE_SIGNING_KEY` matches `LICENSE_PUBLIC_KEY`.
4. Send a small real test payment end-to-end from a wallet to that address, create an order, submit the txid, confirm 2 confirmations and that the license key appears and activates a device. (Optionally temporarily use a small `PRICE_EUR_CENTS` for the live test, then restore `500`.)
5. Set `SALES_OPEN` to `"true"`, deploy (`npx wrangler deploy`), and check `GET /api/status` → `"sales_open": true`.
6. Never flip `SALES_OPEN` before the apps can accept keys — buyers would receive a key they cannot use yet.

## Deployment record (28 Dec 2026)

- D1 `pixlguard-licenses` created and migration `0001_licensing.sql` applied remotely (9 statements).
- Licensing backend first deployed as version `855d86b7-5606-4a82-a80b-8324887fc009` (with `LTC_ADDRESS=""`); secret `LICENSE_SIGNING_KEY` uploaded (confirmed via `wrangler secret list`).
- **Current active version: `1274dc18-84d5-4786-bde4-87ac37e4cfaf`** (28 Dec 2026, later pass) at <https://pixlguard.infinitepixelworks.workers.dev>. This pass set `LTC_ADDRESS` to the owner's address and shipped the QuillSeal naming and `v0.1.0-beta.2` downloads on the website; the Worker code was unchanged apart from config.
- Current production vars: `SALES_OPEN=false`, `LTC_ADDRESS=ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0`, price 500 cents, max devices 10, quote 30 min, grace 24 h, 2 confirmations, buffer 200 bps, 12 orders/h, certificates 45 days.
- Live checks (all passed):
  - `GET /api/status` → `200`, `sales_open: false`, `sales_flag_open: false`, `payment_configured: true`, `price_eur: "5.00"`, `max_devices: 10`, `Cache-Control: no-store`.
  - `POST /api/orders` → `503 {"error":"SALES_CLOSED", …}` while `SALES_OPEN=false`.
  - `POST /api/license/devices` / `activate` with an unknown key → `404 {"error":"INVALID_KEY", …}` (proves D1 lookup; malformed key → `400 INVALID_KEY`).
  - `GET /api/orders/<unknown>` → `404 ORDER_NOT_FOUND`; unknown `/api/...` routes → JSON `404`.
  - `/`, `/security`, `/license`, `/license.js`, `/vendor/qrcode-generator.js` (+ LICENSE), `/styles.css`, `/sitemap.xml` → `200` with CSP headers; `/nope` → styled `404`.
  - Headless Chrome on `/license`: no console errors/warnings; closed-state panel renders “Licenses are not on sale yet.” with the free-beta CTA; nav/footer links to `/license` present on `/` and `/security`.

## Testing

```powershell
cd website
npm test                 # 15 unit tests (node --test test/unit.test.mjs)
npx wrangler d1 migrations apply DB --local --persist-to <dir>
# terminal A: mock upstream (rates + Esplora LTC API) on :8788
node test/mock-upstream.mjs 8788
# terminal B: Worker with test vars on :8787 (SALES_OPEN=true, LTC_ADDRESS=<valid test address>,
#             KRAKEN_URL/COINBASE_URL/BITSTAMP_URL/LTC_API_BASE pointing at :8788, D1 persist <dir>)
# terminal C: second Worker on :8789 with QUOTE_MINUTES=0, PAYMENT_GRACE_HOURS=0, MAX_ORDERS_PER_HOUR=2
node test/e2e.mjs        # 177 checks, see test/e2e.mjs
```

`LICENSE_SIGNING_KEY` is supplied to local Wrangler through `website/.dev.vars` (git-ignored).

**Unit tests (15):** bech32 address validation (accepts the canonical `ltc1…` P2WPKH address, rejects typos/uppercase/Bitcoin/testnet), quote maths incl. buffer and float edge cases, formatting, txid parsing, output summing, rate median/fallback/failure, Esplora tx normalisation (confirmed/mempool/404/unreachable), confirmation clamping, license key format/normalisation (50 random keys, typo mapping, invalid inputs), device/platform/version sanitisation, Ed25519 certificate issue/verify/tamper/wrong-key/missing-key, util helpers (SHA-256, base64url, JSON body limits, error responses), status gating.

**End-to-end (177 checks):**

- status & headers; order creation (quote = 10,200,000 lites at mocked €50/LTC with 2% buffer; 30-minute lock); rate moves do not change a locked quote; new orders use the new rate;
- order lookup errors; txid validation errors (`INVALID_TXID`, missing body, non-JSON, `TX_NOT_FOUND`);
- 1 confirmation is **not** credited; 2 confirmations credit and issue a key; polling is idempotent; paid orders stay idempotent on re-submit;
- txid reuse across orders rejected at both confirmed and pending stages (`TXID_ALREADY_USED`);
- underpayment credited partially, remaining amount shown, wrong-address tx rejected (`TX_DOES_NOT_PAY_ADDRESS`), second tx tops up and pays the order;
- activation: lowercase key accepted, same device re-activation keeps seat, malformed/unknown keys rejected, platform/device-id validation, devices 2–10 fill the seats, 11th rejected (`DEVICE_LIMIT_REACHED`), per-license independence;
- device list (names/platforms/timestamps, no key hashes), certificate validation/renewal, garbage/tampered certificates rejected, deactivated device certificate → `403 DEVICE_REVOKED`, freed seat reusable, reactivation reuses the original activation id and its old certificate validates again, removing an already-removed device → `404`, missing identifiers → `400`; wrong methods → `405`; unknown API route → JSON `404`;
- quote expiry: unpaid order becomes `expired`, txid rejected after grace (`410 ORDER_EXPIRED`), third order within the hour rate-limited (`429 RATE_LIMITED`).

**Headless Chrome UI test (local Wrangler `SALES_OPEN=true` + mock chain):** sales-open panel shown; “Buy for €5 with Litecoin” creates an order and shows `0.10200000 LTC`, the address, a locally generated QR data URL (164×164 px), a ticking `30:00` countdown, a valid `litecoin:` URI and hides the buy button; after pasting the txid with 1 confirmation the page shows “1 of 2 confirmations” and no license; after the mock tip advances the 12 s poll flips to the paid panel with a valid `PIXL-…` key, payment summary and the key prefilled in device management; device lookup shows “0 of 10 devices active” with the key prefix; zero console errors/warnings. Screenshots were reviewed for visual quality.

## Security notes & residual risks

- **The vault stays offline.** None of this code is in the Rust core or the Flutter app. The beta app makes no network calls. When the paid app build adds license activation, it will make explicit HTTPS requests to `/api/license/activate` and `/api/license/validate` only — never during vault operations and never sending vault contents, filenames or passwords.
- **Order id is a bearer secret** (128 bits). Anyone with an order URL/response can read the order and, once paid, the license key. The UI stores the order id in `localStorage` so a refresh recovers the key; it is not put in the URL. Buyers are told to save the key because there is no email recovery.
- **Key storage:** only SHA-256 hashes are used for lookup; plaintext keys exist on the order row until the order row is purged (no purge job yet — a future scheduled cleanup can delete old paid order rows once buyers have had time to save keys, but doing so makes the key unrecoverable from the site, by design).
- **Chain data trust:** verification relies on the public Esplora API (Litecoin Space by default). A malicious/broken explorer could misreport a transaction or tip height. Two confirmations reduce reorg risk; for higher assurance add a second independent explorer to `LTC_API_BASE` and/or cross-check both. This is a payment-integrity risk only for the €5 checkout, not a vault confidentiality risk.
- **Price sources:** median of three independent spot sources with a 2% buffer and a 30-minute lock. A compromised majority of sources could skew one quote by a small amount.
- **Expired orders / abandoned orders** stay in D1; there is no automatic cleanup job yet. `order_txids` and `orders` grow slowly at this scale.
- **No admin dashboard:** refunds and manual fixes are done by the operator via Wrangler D1 queries; there are no admin endpoints in the Worker. Keep operator credentials safe.
- **Seller/tax/consumer obligations** (VAT, receipts, refunds, terms) sit with the parent/guardian-owned seller. Crypto payments are irreversible; the page states this clearly.
- **Sales are closed** (`SALES_OPEN=false`) until after the audit and until the apps can accept keys. Do not set `SALES_OPEN=true` before then.

## Not yet implemented

- **App-side license entry & offline certificate verification** (Windows + Android; macOS to follow): reading the Ed25519 public key, storing the certificate, activating/validating via HTTPS, replacing the beta read-only cut-off with “beta active **or** valid license”, and license/device UI in Settings. Until this ships, a purchased key could not be used in the app — which is why sales stay closed.
- Automated cleanup of old orders and an operator admin view.
- A second independent Litecoin explorer (optional hardening).
- Real-money end-to-end test: the receiving wallet (`LTC_ADDRESS`) is configured to the owner's address `ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0`, but sales are closed and no live LTC payment has been tested yet. Before opening sales, send a small real LTC amount to that address, create an order, submit its txid, and confirm 2 confirmations, key issuance and device activation end-to-end. (The bech32 validator accepts mainnet `ltc1…` addresses only.)
