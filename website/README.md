# PixlGuard Website & Licensing Worker

Marketing site, security dossier, public-beta downloads and the **Litecoin checkout / license activation API** for PixlGuard — served from one **Cloudflare Worker** with **D1** and static assets.

- Live URL: <https://pixlguard.infinitepixelworks.workers.dev>
- License & checkout page: <https://pixlguard.infinitepixelworks.workers.dev/license> (sales are closed until after the independent audit)
- No framework, no build step, no third-party scripts, no analytics, no cookies on the pages.
- Fonts are self-hosted from `public/fonts/` (Fraunces, Manrope, JetBrains Mono — SIL Open Font License).
- `public/_headers` sets a strict Content Security Policy, clickjacking/referrer/permissions headers and long-lived font caching.
- `/api/*` is handled by `src/worker.js`; everything else is served directly from `public/` by Cloudflare's asset layer (`assets.run_worker_first: ["/api/*"]`).

## Files

| Path | Purpose |
|---|---|
| `public/index.html` | Landing page: hero, why, features, app preview, security summary, platforms, **beta downloads**, FAQ, CTA |
| `public/pixlguard-wordmark.svg`, `-reversed.svg`, `pixlguard-mark.svg`, `favicon.svg`, `og.png`, `apple-touch-icon.png` | Pixel PixlGuard brand assets (primary + reversed wordmark, keyhole-P monogram tile, favicon and social card) |
| `public/license.html` | **License, Litecoin checkout & device management page** (`/license`) |
| `public/license.js` | Checkout flow: status, create order, QR (local), txid submission, polling, license key display, device manager |
| `public/security.html` | Security dossier: keys, format, tree commits, integrity checks, Android specifics, threat boundaries, release status |
| `public/404.html` | Styled not-found page |
| `public/styles.css` | Paper-and-ink design system shared by all pages (including checkout) |
| `public/script.js` | Progressive enhancements: mobile nav, header state, scroll reveals, beta expiry swap, hash copy buttons (no tracking/network) |
| `public/vendor/qrcode-generator.js` (+ `.LICENSE.txt`) | Self-hosted QR code generator (qrcode-generator v2.0.4, MIT) used only on `/license` |
| `src/worker.js` | Worker entry: routes `/api/*` (including `GET /api/updates/android`, `/api/updates/windows`, `/api/updates/macos`), falls back to static assets |
| `src/api.js` | Android/Windows/macOS update manifests, order, tx verification, license activation, certificate validation, device list/deactivation handlers |
| `src/chain.js` | EUR/LTC price median (Kraken, Coinbase, Bitstamp), Esplora Litecoin client, bech32 validation, quote maths |
| `src/license.js` | License key format/normalisation, Ed25519 certificate issue/verify, device input sanitation |
| `src/util.js` | JSON responses, error mapping, size-capped JSON body parsing, hashing/base64url helpers |
| `migrations/0001_licensing.sql` | D1 schema: `orders`, `order_txids`, `licenses`, `activations` |
| `test/unit.test.mjs` | 18 unit tests (`npm test`) — quote maths, Ed25519 certificates, licensing handlers and Android/Windows/macOS update-manifest validation |
| `test/e2e.mjs`, `test/mock-upstream.mjs` | 177-check local end-to-end test against Wrangler dev + a mock rate/chain server |
| `wrangler.jsonc` | Worker name, compatibility date, assets routing, D1 binding, non-secret vars (`SALES_OPEN`, `LTC_ADDRESS`, price, limits, public key) |
| `public/sitemap.xml`, `public/robots.txt` | Basic SEO |

Full documentation of the payment/license system (flow, API, schema, configuration, key management, testing, residual risks): `docs/licensing.md` in the repository.

## Configuration & secrets

Non-secret settings live in `wrangler.jsonc` → `vars`. **Production is deliberately shipped with `SALES_OPEN: "false"` and `LTC_ADDRESS` set to the owner's own Litecoin address**; `/license` shows “Licenses are not on sale yet.” Opening sales requires (in order): completed independent audit, the `LICENSE_SIGNING_KEY` secret, app builds that can accept license keys, and a small real test payment. See `docs/licensing.md` → “Opening sales after the audit”.

- `ANDROID_UPDATE_MANIFEST` (JSON string): the latest published Android build, served as `GET /api/updates/android` for the in-app updater (beta 3+). It must contain `version_code`, `version_name`, `build_label`, `channel`, `apk_url` (an `https://github.com/bucks340/pixlguard/releases/download/...` URL), lowercase `sha256`, `size_bytes`, `released_at` and `release_notes_url`.
- `WINDOWS_UPDATE_MANIFEST` (JSON string): the latest published Windows build, served as `GET /api/updates/windows` for the Windows in-app updater (0.1.10+). Same fields with `installer_url` (HTTPS GitHub release `.exe`).
- `MACOS_UPDATE_MANIFEST` (JSON string): the latest published macOS build, served as `GET /api/updates/macos` for the macOS in-app updater (0.1.14+). Same fields with `zip_url` (HTTPS GitHub release `.zip`, e.g. `PixlGuard-0.1.14-macos-universal-unsigned.zip`).
- Update all three manifests and redeploy on every release; full checklist in `docs/updates.md`.

- Secret: `LICENSE_SIGNING_KEY` (Ed25519 private JWK). Upload with `npx wrangler secret put LICENSE_SIGNING_KEY < path\to\license-signing-key.private.jwk.json`. Never commit it or `.dev.vars`.
- Local dev: put `LICENSE_SIGNING_KEY=<private jwk>` in `website/.dev.vars` (git-ignored).
- The public key for certificate verification is the `LICENSE_PUBLIC_KEY` var (JWK, `x: dZqtn5ITm4PrsMvO6rT5yBEedpFUx8C_syMGzDDQP2g`); it is not a secret.

## Commands

```powershell
cd website
npm install
npm run dev                 # http://127.0.0.1:8787 (local D1 in .wrangler/state)
npm test                    # unit tests (node --test test/unit.test.mjs)
npm run db:migrate:local    # apply D1 migrations to the local database
npm run db:migrate:remote   # apply D1 migrations to the production database (requires Wrangler login)
npm run dry-run             # validate config + bundle without deploying
npm run deploy              # deploy Worker + assets; prints the live URL and version ID
```

End-to-end test (local): start `node test/mock-upstream.mjs 8788`, a Wrangler dev instance on `:8787` with `SALES_OPEN=true`, a valid test `LTC_ADDRESS`, `KRAKEN_URL`/`COINBASE_URL`/`BITSTAMP_URL`/`LTC_API_BASE` pointing at the mock, and a second Wrangler dev instance on `:8789` with `QUOTE_MINUTES=0`, `PAYMENT_GRACE_HOURS=0`, `MAX_ORDERS_PER_HOUR=2`; then run `npm run test:e2e`. Use separate `--persist-to` directories with fresh local migrations for each run. See `docs/licensing.md` for the exact steps.

## Deploy to Cloudflare

Requires a logged-in Wrangler session (`npx wrangler whoami`) with Workers Scripts upload permission for the account.

```powershell
cd website
npm run dry-run   # validates config and lists the bundle + bindings
npm run deploy    # uploads the Worker script and public/ assets to the pixlguard Worker
```

The deploy output prints the live `*.workers.dev` URL and version ID. To serve the site from a custom domain, attach it to the `pixlguard` Worker in the Cloudflare dashboard (Workers & Pages → pixlguard → Settings → Domains & Routes) and update the canonical/OG URLs plus `sitemap.xml` and `robots.txt`.
