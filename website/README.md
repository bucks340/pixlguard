# PixlGuard Website

Marketing and security-dossier site for PixlGuard, served from **Cloudflare Workers Static Assets**.

- Live URL: <https://pixlguard.infinitepixelworks.workers.dev>
- No framework, no build step, no third-party scripts, no analytics, no cookies.
- Fonts are self-hosted from `public/fonts/` (Fraunces, Manrope, JetBrains Mono — SIL Open Font License).
- `public/_headers` sets a strict Content Security Policy, clickjacking/referrer/permissions headers and long-lived font caching.

## Files

| Path | Purpose |
|---|---|
| `public/index.html` | Landing page: hero, why, features, app preview, security summary, platforms, FAQ, CTA |
| `public/security.html` | Security dossier: keys, format, tree commits, integrity checks, Android specifics, threat boundaries, release status |
| `public/404.html` | Styled not-found page |
| `public/styles.css` | Paper-and-ink design system shared by all pages |
| `public/script.js` | Small progressive enhancements: mobile nav, header state, scroll reveals (no tracking/network) |
| `public/favicon.svg`, `public/og.png` | Brand mark and social preview image |
| `wrangler.jsonc` | Worker name, compatibility date, static asset routing |
| `public/sitemap.xml`, `public/robots.txt` | Basic SEO |

## Local preview

```powershell
cd website
npm install
npm run dev
# http://127.0.0.1:8787
```

## Deploy to Cloudflare

Requires a logged-in Wrangler session (`npx wrangler whoami`) with Workers Scripts upload permission for the account.

```powershell
cd website
npm run dry-run   # validates config and lists bundled assets
npm run deploy    # uploads public/ as static assets to the pixlguard Worker
```

The deploy output prints the live `*.workers.dev` URL and version ID. To serve the site from a custom domain, attach it to the `pixlguard` Worker in the Cloudflare dashboard (Workers & Pages → pixlguard → Settings → Domains & Routes) and update the canonical/OG URLs plus `sitemap.xml` and `robots.txt`.
