# PixlGuard

**Privacy. Protected.** — an offline encrypted vault for Windows and Android, built by **Infinitepixelworks**.

> ### Free public beta
> **28 December 2026 → 5 February 2027, 23:59:59 UTC.** Anyone can download and use PixlGuard 0.1.12 beta for free (current build: **0.1.12 beta**, build 16). No PixlGuard account, no license key, no email. **After 5 February 2027 the beta build becomes read-and-export only.** From beta 3 onward Android beta updates install from inside the app (**Settings → Updates**); 0.1.10 brought in-app updates to Windows (older Windows builds need one manual update to 0.1.10 or later first); **0.1.12 fixes the maximized/full-screen backdrop** — the paper/midnight texture, fibres, grid, ledger rule and crop marks now fill the whole window below short pages (no flat band at the bottom); 0.1.11 made the Windows title bar seamless with custom pixel-style minimize / maximize / close controls and moved the Settings gear beside the brand wordmark. 0.1.9 made the keyhole (“lock”) in the logo a **transparent cut-out** and added the Windows EXE installer; 0.1.8 added **Dropbox live folder sync** — two-way sync between a Dropbox folder and a vault folder while PixlGuard is open and the vault is unlocked (conflict copies keep both versions, deletes propagate; files in the chosen Dropbox folder are ordinary plaintext Dropbox files; Full Dropbox developer app needed to browse all folders). 0.1.7 replaced the logo with the final artwork; 0.1.6 fixed Dropbox sync; 0.1.5 merged the duplicate Android Cloud sync card into Cloud & backup (04); 0.1.4 added the cloud setup guide; 0.1.3 added built-in Dropbox/Google Drive/OneDrive accounts; 0.1.2 added QuillSeal naming and mobile vault-deletion shortcuts; beta 4 added optional fingerprint/face unlock.

This repository is the public home of the PixlGuard beta: release downloads, release notes, documentation, the website source, and the issue tracker. The application source code (Rust core + Flutter apps) is currently private.

- **Website:** <https://pixlguard.infinitepixelworks.workers.dev>
- **Download:** [v0.1.12 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.12) (earlier betas remain available under their own tags)
- **License & devices:** <https://pixlguard.infinitepixelworks.workers.dev/license> — checkout and device management are built but **not on sale yet** (opens only after the independent security audit)
- **Bug reports & feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues)
- **Security reports:** privately, per [`SECURITY.md`](SECURITY.md) — never a public issue

---

## Download the free beta (v0.1.12)

**0.1.12 beta** (build 16) fixes the **maximized / full-screen backdrop** on Windows: the paper/midnight gradient, fibres, pixel grid, double ledger rule and crop marks now fill the entire window below short pages. Previously the Welcome/onboarding screen and `AppPage` scaffold placed the backdrop in a shrink-wrapping `Stack`, so on tall/maximized windows the texture stopped at content height (~774 px) and the bottom of the window showed flat colour. All backdrop stacks (Welcome, AppPage, Explorer) now expand to the viewport. Visual-only layout fix; delivered in-app to Android testers on 0.1.11 and Windows 0.1.11 testers via **Settings → Updates**.

**0.1.11 beta** (build 15) made the **Windows title bar seamless**: the native caption bar is hidden and the app's own paper/midnight backdrop reaches the top edge with no separate bar colour. Minimize, maximize/restore and close are custom PixlGuard pixel-grid glyphs (tooltips, hover ink/paper tiles, vermilion close hover; drag, double-click maximize, right-click system menu and Windows 11 Snap Layouts). Page content sits below the 32 px strip, and the Dashboard/Welcome Settings gear moved next to the brand wordmark so it no longer clusters beneath the window controls.

**0.1.10 beta** (build 14) added **in-app updates on Windows**, matching Android's **Settings → Updates** card: opening Settings silently checks the Windows update manifest; **Check for updates** runs it on demand. **Download & install** fetches the official setup EXE (~13.5 MB) with progress, verifies its size + SHA-256 in Dart, runs it silently as a per-user install (no admin/UAC prompt) and the installer closes PixlGuard, replaces the files and relaunches the new build automatically. Vaults, settings and cloud tokens are untouched. No Android-style permission screen is needed. **Bootstrap:** the Windows updater first ships in 0.1.10, so older Windows builds and portable ZIPs must be updated to 0.1.10 or later manually once; later releases install in-app. Both Windows downloads remain unsigned during beta, so the Windows update's integrity gate is HTTPS to the Worker + GitHub, strict URL validation and the manifest SHA-256 (see `docs/updates.md`).

**0.1.9 beta** (build 13) made the keyhole (“lock”) in the PixlGuard logo a true **transparent cut-out** in the wordmark (primary and reversed), icon tile, launcher icons, Windows icon, favicons and social card, and added the **Windows EXE installer** (Inno Setup, per-user) alongside the portable ZIP.

**0.1.8 beta** (build 12) added **Dropbox live folder sync**: open a vault → **Security & integrity → Cloud & backup (Android) / Cloud sync (Windows) → Live folder sync with Dropbox…**, pick a Dropbox folder and a vault folder, and keep them in two-way sync while PixlGuard is open and the vault is unlocked (about every 15 seconds, on app resume/unlock, and **Sync now**). Conflicts keep both copies (`<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>`), deletes propagate, and a file-vs-folder name clash stops the pass with a message. **The chosen Dropbox folder holds ordinary, unencrypted Dropbox files** — files from the vault folder are uploaded there as plaintext; Dropbox files are imported and encrypted into the vault. To browse all of your Dropbox, create the Dropbox developer app with **Full Dropbox** access (App folder apps only see `Apps › PixlGuard`; Dropbox cannot change access type later — create a new app). Foreground-only, Dropbox-only, no OS virtual drive yet. Android’s SAF mirror card is relabelled **Android encrypted backup folder (SAF)** with **Choose encrypted backup folder…** to make clear it is a backup mirror, not an import. Delivered in-app to 0.1.7 testers (**Settings → Updates**). Earlier history: 0.1.7 replaced the logo with the final artwork; 0.1.6 fixed Dropbox sync (OAuth requests the required `files.metadata.read` and Upload verifies the remote file list + `state/root.pxr` — enable the permission in the Dropbox App Console and tap Reconnect if you connected on 0.1.5 or earlier); 0.1.5 put built-in cloud accounts inside Cloud & backup (04); 0.1.4 added the setup guide; 0.1.3 added built-in Dropbox/Google Drive/OneDrive accounts.

| Platform | File | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 — installer | [`PixlGuard-0.1.12-windows-x64-setup.exe`](https://github.com/bucks340/pixlguard/releases/download/v0.1.12/PixlGuard-0.1.12-windows-x64-setup.exe) | 13.5 MB | `a8d2c724e33c491268583c0e3f05330b41353367a8f3fe366d08e19540d5cd3e` |
| Windows 10/11 x64 — portable ZIP | [`PixlGuard-0.1.12-windows-x64.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.12/PixlGuard-0.1.12-windows-x64.zip) | 16.2 MB | `c5d11033a4e4c488df4cd10c77f27bbfa460c54c8d27f9229181435dc491ee27` |
| Android 8.0+ (API 26+) | [`PixlGuard-0.1.12-android.apk`](https://github.com/bucks340/pixlguard/releases/download/v0.1.12/PixlGuard-0.1.12-android.apk) | 74.2 MB | `418ef8f982aebe84a9fbe97be6c372581a4becd642e5569f8b090d64741a4c81` |

Reference checksums: [`SHA256SUMS.txt`](https://github.com/bucks340/pixlguard/releases/download/v0.1.12/SHA256SUMS.txt) (SHA-256 `91a2db1ee7b4b58b94790c89ca7b6a11f6c7a6875b5393da26f146faf2104c01`)

Verify the Windows downloads before running them:

```powershell
certutil -hashfile PixlGuard-0.1.12-windows-x64-setup.exe SHA256
certutil -hashfile PixlGuard-0.1.12-windows-x64.zip SHA256
```

or on Linux/macOS with the checksum file: `sha256sum -c SHA256SUMS.txt`.

### Windows notes

- **In-app updates (0.1.10+):** open **Settings → Updates**; **Check for updates** (also run silently when Settings opens) offers a newer beta with **Download & install**. The official setup EXE is downloaded with progress, verified against the published SHA-256, run silently per-user and relaunches PixlGuard on the new version. Older Windows builds need a one-time manual update to 0.1.10 first.
- **EXE installer:** run `PixlGuard-0.1.12-windows-x64-setup.exe`. It installs per user into `%LOCALAPPDATA%\Programs\PixlGuard` (no admin/UAC prompt), creates a Start Menu shortcut, optional Desktop shortcut and an uninstaller (Settings → Apps), and offers **Launch PixlGuard**. Uninstalling removes only the app files and shortcuts — vaults, settings and cloud tokens are untouched.
- **Portable ZIP:** unzip anywhere and run `pixlguard.exe`. No installation and no admin rights. Vaults are stored in folders you choose (default `Documents\PixlGuard`).
- **Not code-signed yet:** neither the installer nor the app is signed because there is no trusted Windows code-signing certificate (self-signing would not stop SmartScreen warnings). SmartScreen may warn; verify the SHA-256 above, then choose **More info → Run anyway**.

### Android notes

- Direct APK, not on Google Play. Android will ask you to allow installing from your browser or file manager.
- **Signed with the permanent PixlGuard release key** — certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`. 0.1.12 beta is `versionCode` 16 signed with the same key, so it installs in place over beta 1–0.1.11; future versions will use the same key too.
- **Built-in cloud accounts (0.1.3):** open **Settings → Cloud accounts** — the screen starts with a **How to connect — 3 steps** guide and each provider card has **Setup steps**, a copyable redirect URI and an **Open console** button. Paste your own free OAuth client ID for Dropbox, Google Drive and/or OneDrive (redirect URI `http://localhost:53682/oauth/callback`; same guide in [`docs/cloud-accounts.md`](docs/cloud-accounts.md) and on the website under **How to connect your cloud**), then connect. For each vault, open **Security & integrity → Cloud & backup → Choose cloud account…** on Android (built-in accounts now live in section 04, above the folder-link and `.pxbackup` blocks), or **Security & integrity → Cloud sync → Choose cloud account…** on Windows. Tap **Link this vault**, then **Upload to account** / **Restore from account** (Android) or **Upload encrypted copy** / **Restore from cloud** (Windows). The working vault stays local; only encrypted vault files are uploaded; tokens are stored in Android Keystore / Windows DPAPI. The encrypted mirror is manual and single-writer. **Dropbox live folder sync (0.1.8)** is the separate automatic option: it syncs a chosen Dropbox folder with a vault folder two-way while PixlGuard is open, uploads plaintext copies to Dropbox, keeps conflict copies and propagates deletes — see [`docs/cloud-accounts.md`](docs/cloud-accounts.md) → Live folder sync. Live provider sign-in/transfers (and live folder sync against a real Dropbox account) have not been tested in this build.
- **QuillSeal naming (0.1.2):** the encryption-suite display name is now simply **QuillSeal** (no numeric suffix) across app, website and docs. No cryptographic, format or updater changes.
- **Delete a vault (0.1.2):** from the dashboard, tap a vault card's **⋯** menu → **Delete vault…** (unlock first if prompted), then type the vault name and confirm. Inside an unlocked vault, the shield button in the Explorer top bar opens **Security & integrity**; the delete card is at the bottom. On wide Windows windows the Explorer sidebar also has **02 Security & integrity**.
- **New pixel logo (0.1.1):** the wordmark in the app and on the website is now the pixel-art PixlGuard logo (black slab “Pixl” with a keyhole in the P, navy italic “Guard”), with a keyhole-P monogram app icon on an ink tile. No cryptographic, vault-format or updater changes.
- **Biometric unlock (beta 4):** after unlocking a vault with its password, PixlGuard offers to enable fingerprint/face unlock for that vault. The vault password is stored encrypted (AES-256-GCM) under a per-vault Android Keystore key that requires a strong biometric for every use and is invalidated when biometrics change; after a scan the password goes straight to the same Rust unlock. Manage or disable it in **Security & integrity → Biometric unlock**; your password always remains the fallback, and changing the vault password turns biometric unlock off. Biometric scans are handled by Android; PixlGuard never sees biometric data. Windows has no biometric unlock.
- **In-app updates (Android beta 3+, Windows 0.1.10+):** open **Settings → Updates**, tap **Check for updates** (or let the card check when Settings opens) and **Download & install**. On Android PixlGuard downloads the APK over HTTPS, verifies its size and SHA-256, and opens Android’s installer for confirmation. On Windows it downloads the official setup EXE, verifies its size and SHA-256 in Dart, runs it silently as a per-user update and relaunches PixlGuard automatically; both Windows downloads remain unsigned during beta, so the Windows updater relies on HTTPS + the manifest SHA-256 (see [`docs/updates.md`](docs/updates.md)). Beta 3 added the Android `INTERNET` permission (only for update checks/downloads and future license activation) and `REQUEST_INSTALL_PACKAGES` (for the verified update handoff); the vault itself stays offline — vault contents, file names and keys are never sent.
- Vaults live in app-private storage. Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling or clearing app data.

---

## What PixlGuard is

PixlGuard encrypts file contents, file names, folder names, and directory structure on your device before anything reaches disk. It has no PixlGuard accounts, servers, subscriptions, cloud dependencies or telemetry, and vaults never need the network. On Android, internet access is used for the in-app beta updater (Settings → Updates), future license activation, optional cloud accounts (encrypted mirror) and Dropbox live folder sync / cloud-folder workflows you configure yourself.

- **QuillSeal encryption suite** — PixlGuard's name for its Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction, with a copy-on-write encrypted tree, atomic `state/root.pxr` commits and 1 MiB authenticated streaming chunks. The name is branding for those standard primitives, not a new cipher, and it has not been independently audited yet — see [`docs/quillseal.md`](docs/quillseal.md). Keys never leave Rust.
- **Cloud accounts & sync** — optional built-in Dropbox, Google Drive and OneDrive mirror sync of encrypted vault files, with OAuth PKCE sign-in and OS-protected tokens. In-app setup steps live under **Settings → Cloud accounts** (“How to connect — 3 steps” + per-provider Setup steps, copyable redirect URI, browser shortcuts); the website has a **How to connect your cloud** section. See [`docs/cloud-accounts.md`](docs/cloud-accounts.md).
- **Maximized/full-screen backdrop fix (0.1.12)** — `WelcomeScreen`, `AppPage` and Explorer backdrop `Stack`s now use `StackFit.expand`, so paper/midnight gradient, fibres, pixel grid, ledger rule and crop marks fill the full viewport below short content on tall/maximized windows (previously a flat band of Scaffold colour appeared at the bottom). Visual-only fix.
- **Seamless Windows title bar (0.1.11)** — the native caption bar is hidden so the app's own paper/midnight backdrop reaches the top edge, with custom pixel-grid minimize / maximize / restore / close controls (tooltips, hover ink/paper tiles, vermilion close hover, drag, double-click maximize, system menu, Windows 11 Snap Layouts), page content padded below the 32 px strip, and the Settings gear moved beside the brand wordmark on Dashboard/Welcome. Visual-only Windows chrome change.
- **Windows in-app updates (0.1.10)** — Settings → Updates on Windows checks `/api/updates/windows`, downloads the official setup EXE, verifies size + SHA-256, launches it silently as a per-user update (`/AUTOUPDATE=1`) and the installer restarts PixlGuard on the new build. Older Windows builds need one manual update to 0.1.10 first; the installer/app remain unsigned during beta, so the integrity gate is HTTPS + the manifest SHA-256.
- **Transparent logo keyhole (0.1.9)** — the keyhole (“lock”) in the P of the wordmark and icon is a transparent cut-out rather than a painted white/ink/teal shape, so it takes on the background colour (paper on the website header, ink on dark surfaces, tile teal in the icon). All SVG/PNG/ICO/favicon/OG assets were regenerated from the same vector; no Rust, vault or cloud changes.
- **Dropbox live folder sync (0.1.8)** — two-way sync between a Dropbox folder and a vault folder while PixlGuard is open and the vault is unlocked: full-Dropbox folder browser (Full Dropbox developer app), conflict copies that keep both versions, delete propagation, Pause/Resume/Sync now/Remove, SQLite `live_sync_pairs` (DB v4). Files uploaded to the chosen Dropbox folder are plaintext; Dropbox files imported into the vault are encrypted. Foreground-only and Dropbox-only; no OS virtual drive yet (Android DocumentsProvider / Windows WinFsp, Dokany or Cloud Files API are future phases).
- **Final logo (0.1.7)** — the supplied final vector wordmark: black pixel-slab “Pixl” with a white keyhole and teal-blue (`#005B7F`) italic “Guard”, plus a matching teal keyhole-P icon tile. Used across the app, Android launcher icons, Windows icon, favicon, website and social card; the reversed cut (paper / ink keyhole / light teal) is used on dark ink surfaces. Artwork lives in `apps/pixlguard_flutter/assets/brand/` and `website/public/`.
- **Mobile vault management** — a shield button in the vault Explorer top bar opens Security & integrity on phones; the vault card menu offers a **Delete vault…** shortcut.
- **Biometric unlock (Android)** — optional per-vault fingerprint/face unlock backed by Android Keystore with strong-biometric auth-per-use; the password always remains the fallback. See [`docs/user-guide.md`](docs/user-guide.md) §12.
- **Flutter UI** — hand-built paper-and-ink design system with dark and light themes; SQLite stores only the local vault library and preferences.
- **Cloud folders & backups** — on Windows, vault folders can live inside Dropbox/OneDrive/Google Drive with conflict-copy warnings; on Android, choose a SAF **encrypted backup folder** for encrypted upload/restore (a backup mirror, not an import), or save/share a single-file `.pxbackup` backup (for example to Dropbox).

## Beta terms

| | During beta (until 5 Feb 2027, 23:59:59 UTC) | After beta ends | After paid launch |
|---|---|---|---|
| Price | Free | Beta builds stay free to use read-only | **€5 one-time** (planned) |
| License key | Not needed | No license-key screen in beta builds | 1 key per purchase, up to **10 devices** across Windows + Android |
| What works | Everything | Unlock, browse, search, verify, export, encrypted backups | Everything |
| New downloads | Open to anyone | Paused until the paid release | Paid release |
| Beta tester rewards | — | — | **No free keys for testers** |

- The paid release is planned **only after an independent security audit is complete**, with **Litecoin** payment straight to the developer's wallet. The checkout page (`/license`) and license activation API already exist in the website Worker (receiving wallet configured) but are switched off (`SALES_OPEN=false`) until the audit and app-side license entry are ready.
- Beta expiry is a **local clock check, not tamper-proof DRM**. It exists so the official beta build cannot remain an unlimited free copy.
- The vault stays **100% offline**: no license checks or telemetry run in the beta. On Android the app contacts the update server only when you open Settings (silent check) or choose to download an update; all other app features work offline. Windows has no in-app updater so far.

## Verification at a glance

- 52 Rust tests and 60 Flutter tests pass; `cargo fmt`, `cargo clippy -D warnings` and `flutter analyze` are clean. The website/licensing Worker has 16 unit tests, a 177-check end-to-end test and a headless-browser checkout test. Biometric unlock is covered by 13 Flutter tests; built-in cloud accounts by 9 Flutter tests (PKCE, authorize URLs, token parsing, loopback callback, paths/whitelist, account JSON, Windows DPAPI round-trip). **Live OAuth sign-in and transfers against real Dropbox/Google Drive/OneDrive accounts were not exercised in this build.**
- 0.1.7 beta Windows release build (`FileVersion 0.1.7+11`) and Android release APK built from the same source; the APK (`versionCode` 11, `versionName` 0.1.7) signature was verified with `apksigner` (same permanent release certificate as earlier builds) and declares `INTERNET` + `REQUEST_INSTALL_PACKAGES` for the in-app updater and cloud accounts, and `USE_BIOMETRIC` for optional biometric unlock.
- Android 15 (API 35) emulator checks covered SAF file/folder streaming, encrypted folder backup, `.pxbackup` save/share/import, full restore after reinstall, cloud-folder link/upload/restore, background auto-lock, release `FLAG_SECURE`, and the in-app update flow up to Android’s “Do you want to update this app?” confirmation (download → size/SHA-256 verification → installer handoff). The on-device biometric scan itself has not yet been exercised on a physical device, and the 0.1.1–0.1.3 builds did not have a new emulator pass (see `docs/verification.md` §13–§16).
- **Not independently audited yet.** See [`docs/security-review.md`](docs/security-review.md) and [`docs/verification.md`](docs/verification.md) for exactly what was and was not verified.

## Repository contents

| Path | Contents |
|---|---|
| [`docs/quillseal.md`](docs/quillseal.md) | **QuillSeal** naming: what the name covers, spelling/usage rules, where it appears |
| [`docs/updates.md`](docs/updates.md) | Android **in-app updates**: flow, manifest endpoint, SHA-256 verification, permissions, release checklist |
| [`docs/user-guide.md`](docs/user-guide.md) | How to use PixlGuard, including beta behaviour and cloud/backup workflows |
| [`docs/cloud-sync.md`](docs/cloud-sync.md) | Dropbox, OneDrive, Google Drive and Android backup guidance |
| [`docs/threat-model.md`](docs/threat-model.md) | Security objectives, adversaries, assumptions and limitations |
| [`docs/architecture.md`](docs/architecture.md) | Rust core, Flutter UI and bridge design |
| [`docs/vault-format-v1.md`](docs/vault-format-v1.md) | `pixlguard-vault` v1 on-disk format |
| [`docs/licensing.md`](docs/licensing.md) | Litecoin checkout & license activation backend (Worker + D1), configuration and test results |
| [`docs/security-review.md`](docs/security-review.md) | Internal self-review (not a third-party audit) |
| [`docs/verification.md`](docs/verification.md) | Executed test, build and runtime verification matrix |
| [`website/`](website/) | Source of the Cloudflare-hosted site, dossier, license page and licensing Worker (`src/`, `migrations/`, `test/`) |
| [`SECURITY.md`](SECURITY.md) | Private vulnerability reporting policy |
| [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) | Bug report and feature request forms |

## Feedback and security

- **Bugs and feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues). Issues stay open as the feedback channel until the independent audit is complete.
- **Security vulnerabilities:** use GitHub's private vulnerability reporting — see [`SECURITY.md`](SECURITY.md). Please do **not** open a public issue for a vulnerability.

## License and ownership

© 2026 Infinitepixelworks. All rights reserved. PixlGuard application source is not published in this repository. Third-party open-source components remain under their own licenses; the list is available inside the app under **Settings → About → Open-source licenses**.
