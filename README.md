# PixlGuard

**Privacy. Protected.** — an offline encrypted vault for Windows, Android and macOS (beta), built by **Infinitepixelworks**.

> ### Free public beta
> **28 December 2026 → 5 February 2027, 23:59:59 UTC.** Anyone can download and use PixlGuard 0.1.13 beta for free (current build: **0.1.13 beta**, build 17). No PixlGuard account, no license key, no email. **After 5 February 2027 the beta build becomes read-and-export only.** From beta 3 onward Android beta updates install from inside the app (**Settings → Updates**); 0.1.10 brought in-app updates to Windows (older Windows builds need one manual update to 0.1.10 or later first); **0.1.13 adds the macOS beta** — a universal (Apple silicon + Intel) unsigned ZIP built and tested on GitHub Actions macOS runners, with a native macOS title bar, Mac Keychain token storage, SQLite FFI, file pickers, drag-and-drop, native ⌘ shortcuts, cloud accounts / live folder sync and encrypted backups (no in-app macOS updater or Touch ID yet; Gatekeeper needs right-click → Open or `xattr -cr` once). The Rust core also now recreates a missing vault `.tmp` folder on import. 0.1.12 fixed the maximized/full-screen backdrop (texture, ledger rule and bottom crop marks fill the whole window below short pages); 0.1.11 made the Windows title bar seamless with custom pixel-style minimize / maximize / close controls and moved the Settings gear beside the brand wordmark; 0.1.10 added in-app updates on Windows; 0.1.9 made the logo keyhole a transparent cut-out and added the Windows EXE installer; 0.1.8 added Dropbox live folder sync; 0.1.7 replaced the logo with the final artwork; 0.1.6 fixed Dropbox sync; 0.1.5 merged the duplicate Android Cloud sync card; 0.1.4 added the cloud setup guide; 0.1.3 added built-in Dropbox/Google Drive/OneDrive accounts; 0.1.2 added QuillSeal naming and mobile vault-deletion shortcuts; beta 4 added optional fingerprint/face unlock.

This repository is the public home of the PixlGuard beta: release downloads, release notes, documentation, the website source, and the issue tracker. The application source code (Rust core + Flutter apps) is currently private.

- **Website:** <https://pixlguard.infinitepixelworks.workers.dev>
- **Download:** [v0.1.13 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.13) (earlier betas remain available under their own tags)
- **License & devices:** <https://pixlguard.infinitepixelworks.workers.dev/license> — checkout and device management are built but **not on sale yet** (opens only after the independent security audit)
- **Bug reports & feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues)
- **Security reports:** privately, per [`SECURITY.md`](SECURITY.md) — never a public issue

---

## Download the free beta (v0.1.13)

**0.1.13 beta** (build 17) adds the **macOS beta** (macOS 12+, universal `x86_64` + `arm64`, unsigned/ad-hoc signed ZIP built on GitHub Actions `macos-15`) and fixes vault imports when the empty `.tmp` directory is missing (existing vaults copied/synced between machines, and the golden format-v1 fixture in a fresh checkout). Windows and Android keep all features from 0.1.12 and earlier; this release is a version bump plus the Rust `.tmp` fix for them. See [`docs/macos.md`](docs/macos.md) and [`CHANGELOG.md`](CHANGELOG.md).

| Platform | File | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — universal x86_64 + arm64, unsigned/ad-hoc | [`PixlGuard-0.1.13-macos-universal-unsigned.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.13/PixlGuard-0.1.13-macos-universal-unsigned.zip) | 27.3 MB | `afd008f8b568c14b35a2d89b77d38db3337db88c415de3bc8b355fc1324319f1` |
| Windows 10/11 x64 — installer | [`PixlGuard-0.1.13-windows-x64-setup.exe`](https://github.com/bucks340/pixlguard/releases/download/v0.1.13/PixlGuard-0.1.13-windows-x64-setup.exe) | 13.5 MB | `fbd150a51668c8c2cbfb9c69d19920a5b515f8e2672f4a443c9ad796b9ca1b26` |
| Windows 10/11 x64 — portable ZIP | [`PixlGuard-0.1.13-windows-x64.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.13/PixlGuard-0.1.13-windows-x64.zip) | 16.2 MB | `b6f5983d63c4f9bc201613c08b83dac77e08ea6cbe468231fbefe093f500417c` |
| Android 8.0+ (API 26+) | [`PixlGuard-0.1.13-android.apk`](https://github.com/bucks340/pixlguard/releases/download/v0.1.13/PixlGuard-0.1.13-android.apk) | 74.2 MB | `bc2cfd9b3371cc1958dd0b7818534d649704fee6c7e13ea64a867d160d572217` |

Reference checksums: [`SHA256SUMS.txt`](https://github.com/bucks340/pixlguard/releases/download/v0.1.13/SHA256SUMS.txt) (4 entries, 411 bytes, SHA-256 `61b1552387921a86e4c7ab53d3c2161031feea37b3116d9c114142758904f677`)

Verify downloads before running them:

```powershell
# Windows
certutil -hashfile PixlGuard-0.1.13-windows-x64-setup.exe SHA256
certutil -hashfile PixlGuard-0.1.13-windows-x64.zip SHA256
```

```bash
# macOS / Linux (after downloading SHA256SUMS.txt alongside the assets)
shasum -a 256 -c SHA256SUMS.txt   # macOS
sha256sum -c SHA256SUMS.txt       # Linux
```

### macOS notes (beta)

- **Requirements:** macOS 12.0 or later; universal binary for Apple silicon and Intel (`lipo -info` reports `x86_64 arm64`).
- **First launch (unsigned/ad-hoc signed):** unzip `PixlGuard.app`, move it to Applications, then **right-click → Open** and confirm **Open** — or run `xattr -cr /Applications/PixlGuard.app` once in Terminal. There is no Apple Developer ID certificate or notarization yet, so Gatekeeper warns. The app is **not sandboxed** (direct-download beta) so user-chosen vault folders remain accessible across launches.
- **What works:** encrypted vaults in folders you choose; SQLite library; native macOS title bar; file/folder/save pickers and drag-and-drop; native primary-modifier shortcuts (⌘F search, ⇧⌘N new folder, ⌘I import files, ⇧⌘I import folder, ⌘L lock) and tooltips; desktop conflict-copy scanning; cloud accounts (Dropbox, Google Drive, OneDrive) with OAuth tokens stored in the **login Keychain** via a native channel (`MainFlutterWindow.swift`); encrypted-only mirror upload/restore; Dropbox live folder sync; encrypted `.pxbackup` and folder backups; lock on close/minimise.
- **Not included yet:** in-app macOS updater (Settings → Updates is hidden; download future builds manually), Touch ID / biometric unlock (Android only), App Store sandboxed build, Apple Developer ID signing/notarization.
- **Verification scope:** the macOS app is compiled, linked, ad-hoc signed, inspected (`lipo`/`codesign`), zipped and tested (Rust + Flutter suites) by the GitHub Actions workflow in the private source repo; the maintainer has no Mac, so interactive launch/UI was not exercised on physical hardware. See [`docs/macos.md`](docs/macos.md).

### Windows notes

- **In-app updates (0.1.10+):** open **Settings → Updates**; **Check for updates** (also run silently when Settings opens) offers a newer beta with **Download & install**. The official setup EXE is downloaded with progress, verified against the published SHA-256, run silently per-user and relaunches PixlGuard on the new version. Older Windows builds need a one-time manual update to 0.1.10 first.
- **EXE installer:** run `PixlGuard-0.1.13-windows-x64-setup.exe`. It installs per user into `%LOCALAPPDATA%\Programs\PixlGuard` (no admin/UAC prompt), creates a Start Menu shortcut, optional Desktop shortcut and an uninstaller (Settings → Apps), and offers **Launch PixlGuard**. Uninstalling removes only the app files and shortcuts — vaults, settings and cloud tokens are untouched.
- **Portable ZIP:** unzip anywhere and run `pixlguard.exe`. No installation and no admin rights. Vaults are stored in folders you choose (default `Documents\PixlGuard`).
- **Not code-signed yet:** neither the installer nor the app is signed because there is no trusted Windows code-signing certificate (self-signing would not stop SmartScreen warnings). SmartScreen may warn; verify the SHA-256 above, then choose **More info → Run anyway**.

### Android notes

- Direct APK, not on Google Play. Android will ask you to allow installing from your browser or file manager.
- **Signed with the permanent PixlGuard release key** — certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`. 0.1.13 beta is `versionCode` 17 / `versionName` 0.1.13 signed with the same key, so it installs in place over beta 1–0.1.12; future versions will use the same key too.
- **In-app updates (beta 3+):** open **Settings → Updates**, tap **Check for updates** (or let the card check when Settings opens) and **Download & install**. PixlGuard downloads the APK over HTTPS, verifies its size and SHA-256, and opens Android’s installer for confirmation.
- **Biometric unlock (beta 4+):** optional per-vault fingerprint/face unlock backed by Android Keystore with strong-biometric auth-per-use; the password always remains the fallback. Android is the only platform with biometric unlock in 0.1.13.
- **Cloud accounts & backups:** **Settings → Cloud accounts** (OAuth PKCE with your own free client IDs, redirect URI `http://localhost:53682/oauth/callback`); per-vault **Security & integrity → Cloud & backup** links vaults to cloud accounts (encrypted-only mirror), SAF encrypted backup folders and `.pxbackup` single-file backups. Android 0.1.8+ also has **Dropbox live folder sync** (plaintext two-way folder sync while the app is open).
- Vaults live in app-private storage. Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling or clearing app data.

---

## What PixlGuard is

PixlGuard encrypts file contents, file names, folder names, and directory structure on your device before anything reaches disk. It has no PixlGuard accounts, servers, subscriptions, cloud dependencies or telemetry, and vaults never need the network. Network use is opt-in: Android beta updates (Settings → Updates) and Windows in-app updates (0.1.10+) plus future license activation; optional built-in cloud accounts (encrypted mirror); and optional Dropbox live folder sync / cloud-folder workflows you configure yourself. macOS has no in-app updater yet.

- **QuillSeal encryption suite** — PixlGuard's name for its Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction, with a copy-on-write encrypted tree, atomic `state/root.pxr` commits and 1 MiB authenticated streaming chunks. The name is branding for those standard primitives, not a new cipher, and it has not been independently audited yet — see [`docs/quillseal.md`](docs/quillseal.md). Keys never leave Rust and never enter Dart or SQLite.
- **macOS beta (0.1.13)** — native macOS runner, Rust core via Cargokit (`rust_lib_pixlguard.framework`), SQLite FFI, `window_manager` lifecycle/close-to-lock, native title bar, `file_selector` pickers, drag-and-drop, macOS Keychain token storage, native primary-modifier shortcuts and desktop conflict scanning; built and tested on GitHub Actions `macos-15` as a universal unsigned ZIP. See [`docs/macos.md`](docs/macos.md).
- **Cloud accounts & sync** — optional built-in Dropbox, Google Drive and OneDrive mirror sync of encrypted vault files, with OAuth PKCE sign-in and OS-protected tokens (Android Keystore / Windows DPAPI / macOS Keychain). In-app setup steps live under **Settings → Cloud accounts** (“How to connect — 3 steps” + per-provider Setup steps, copyable redirect URI, browser shortcuts); the website has a **How to connect your cloud** section. See [`docs/cloud-accounts.md`](docs/cloud-accounts.md).
- **Dropbox live folder sync (0.1.8)** — two-way sync between a Dropbox folder and a vault folder while PixlGuard is open and the vault is unlocked: full-Dropbox folder browser, conflict copies that keep both versions, delete propagation, Pause/Resume/Sync now/Remove, SQLite `live_sync_pairs` (DB v4). Files uploaded to the chosen Dropbox folder are plaintext; Dropbox files imported into the vault are encrypted. Foreground-only and Dropbox-only; no OS virtual drive yet.
- **Maximized/full-screen backdrop fix (0.1.12)** — `WelcomeScreen`, `AppPage` and Explorer backdrop `Stack`s now use `StackFit.expand`, so paper/midnight gradient, fibres, pixel grid, ledger rule and crop marks fill the full viewport below short content on tall/maximized windows.
- **Seamless Windows title bar (0.1.11)** — native caption bar hidden, the app's own backdrop reaches the top edge, custom pixel-grid minimize / maximize / restore / close controls, page content padded below the 32 px strip, and the Settings gear moved beside the brand wordmark on Dashboard/Welcome.
- **Windows in-app updates (0.1.10)** — Settings → Updates checks `/api/updates/windows`, downloads the official setup EXE (~13.5 MB), verifies size + SHA-256, launches it silently per-user (`/AUTOUPDATE=1`), and the installer restarts PixlGuard on the new build. Both Windows downloads remain unsigned during beta.
- **Transparent logo keyhole & Windows EXE installer (0.1.9)** — the keyhole (“lock”) in the P of the wordmark and icon is a transparent cut-out rather than a painted shape, so it takes on the background; Windows has a per-user Inno Setup installer alongside the portable ZIP.
- **Cloud folders & backups** — on desktop (Windows/macOS), vault folders can live inside Dropbox/OneDrive/Google Drive with conflict-copy warnings; on Android, choose a SAF **encrypted backup folder** for encrypted upload/restore, or save/share a single-file `.pxbackup` backup. Encrypted folder backup and `.pxbackup` restore are available on all platforms.
- **Biometric unlock (Android)** — optional per-vault fingerprint/face unlock backed by Android Keystore with strong-biometric auth-per-use; the password always remains the fallback. See [`docs/user-guide.md`](docs/user-guide.md) §12.
- **Flutter UI** — hand-built paper-and-ink design system with dark and light themes; SQLite stores only the local vault library and preferences.

## Beta terms

| | During beta (until 5 Feb 2027, 23:59:59 UTC) | After beta ends | After paid launch |
|---|---|---|---|
| Price | Free | Beta builds stay free to use read-only | **€5 one-time** (planned) |
| License key | Not needed | No license-key screen in beta builds | 1 key per purchase, up to **10 devices** across Windows + Android (macOS support planned) |
| What works | Everything | Unlock, browse, search, verify, export, encrypted backups | Everything |
| New downloads | Open to anyone | Paused until the paid release | Paid release |
| Beta tester rewards | — | — | **No free keys for testers** |

- The paid release is planned **only after an independent security audit is complete**, with **Litecoin** payment straight to the developer's wallet. The checkout page (`/license`) and license activation API already exist in the website Worker (receiving wallet configured) but are switched off (`SALES_OPEN=false`) until the audit and app-side license entry are ready; the license backend currently validates Windows and Android device platforms only.
- Beta expiry is a **local clock check, not tamper-proof DRM**.
- The vault stays **100% offline**: no license checks or telemetry run in the beta. Android/Windows contact the update server only for in-app updates (Settings open or explicit download); macOS has no in-app updater yet.

## Verification at a glance

- 0.1.13 beta: **52 Rust tests, 76 Flutter tests and 17 licensing-worker tests pass**; `flutter analyze` and `cargo fmt --check` are clean. The Rust suite passes in a fresh checkout without the golden fixture's empty `.tmp` directory.
- **macOS CI (`macos-15`, private source repo):** Rust tests, Flutter analyze/tests, `flutter build macos --release`, `lipo`/`codesign` inspection and ZIP packaging passed (final run `52516415008`): `PixlGuard.app` is universal (**x86_64 + arm64**), bundle ID `com.infinitepixelworks.pixlguard`, **ad-hoc signed** (`TeamIdentifier=not set`), with `rust_lib_pixlguard.framework` embedded. Interactive macOS launch/UI was not exercised by the maintainer on a physical Mac.
- **Windows/Android 0.1.13:** release APK `versionCode` 17 / `versionName` 0.1.13 with the permanent release certificate (`349303c4…8f21`, verified with `apksigner`); Windows release build `FileVersion 0.1.13+17`; setup EXE `FileVersion 0.1.13 beta` / `ProductVersion 0.1.13.17`. Both Windows downloads remain unsigned (SmartScreen may warn).
- Earlier runtime checks (0.1.1–0.1.12) covered Windows release launches (including the maximized backdrop capture), a live Windows updater service probe against the deployed manifest/GitHub setup EXE (fetch → download → SHA-256 → silent install → relaunch → uninstall), and Android 15 emulator flows (SAF streaming, encrypted folder backup, `.pxbackup` save/restore, cloud-folder link/upload/restore, auto-lock, in-app update handoff). Physical Android devices, live Dropbox/Google Drive/OneDrive sign-in/transfers and live Dropbox live-folder-sync remain unverified in a release build.
- **Not independently audited yet.** See [`docs/security-review.md`](docs/security-review.md) and [`docs/verification.md`](docs/verification.md) for exactly what was and was not verified.

## Repository contents

| Path | Contents |
|---|---|
| [`CHANGELOG.md`](CHANGELOG.md) | Public release notes for every beta |
| [`docs/macos.md`](docs/macos.md) | macOS beta status, GitHub Actions build, unsigned install steps, limitations |
| [`docs/quillseal.md`](docs/quillseal.md) | **QuillSeal** naming: what the name covers, spelling/usage rules, where it appears |
| [`docs/updates.md`](docs/updates.md) | Android/Windows **in-app updates**: flow, manifest endpoints, SHA-256 verification, release checklist |
| [`docs/user-guide.md`](docs/user-guide.md) | How to use PixlGuard, including beta behaviour and cloud/backup workflows |
| [`docs/cloud-sync.md`](docs/cloud-sync.md) | Dropbox, OneDrive, Google Drive and backup guidance |
| [`docs/cloud-accounts.md`](docs/cloud-accounts.md) | Built-in cloud accounts setup and security model |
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
