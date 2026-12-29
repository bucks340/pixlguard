# PixlGuard

**Privacy. Protected.** — an offline encrypted vault for Windows, Android and macOS (beta), built by **Infinitepixelworks**.

> ### Free public beta
> **28 December 2026 → 5 February 2027, 23:59:59 UTC.** Anyone can download and use PixlGuard 0.1.19 beta for free (current build: **0.1.19 beta**, build 23). No PixlGuard account, no license key, no email. **After 5 February 2027 the beta build becomes read-and-export only.** In-app updates are available on Android (beta 3+), Windows (0.1.10+) and macOS (0.1.14+). **0.1.19 adds Live folder sync for Google Drive and OneDrive** alongside Dropbox: provider chips, generic cloud folder picker, stable Google Drive/OneDrive folder ids (DB v5), per-provider change fingerprints (Dropbox content_hash, Google Drive md5Checksum, OneDrive quickXorHash/eTag fallback), and native Google Docs/Sheets/Slides/shortcuts + OneDrive packages skipped with an unsupported count. Google Drive now requests full `drive` scope and OneDrive `Files.ReadWrite` so arbitrary user folders can be browsed; existing Google Drive/OneDrive accounts reconnect once (encrypted mirror paths stay My Drive/PixlGuard and Apps/PixlGuard). Live folder sync remains foreground-only and plaintext in the selected cloud folder. **0.1.18's Android landscape fixes and corner-mark removal everywhere**, **0.1.17's Android delete-vault dialog keyboard fix**, **0.1.16's clean Windows updates**, and the **styled macOS disk image installer (.dmg) from 0.1.15** are retained. **0.1.14** added Touch ID on macOS, Windows Hello on Windows and in-app updates on macOS. 0.1.13 added the macOS beta; 0.1.12 fixed the maximized/full-screen backdrop; 0.1.11 made the Windows title bar seamless; 0.1.10 added Windows in-app updates; 0.1.9 made the logo keyhole transparent and added the Windows EXE installer; 0.1.8 added Dropbox live folder sync; 0.1.7 replaced the logo; 0.1.6 fixed Dropbox sync; 0.1.5 merged the duplicate Android Cloud sync card; 0.1.4 added the cloud setup guide; 0.1.3 added built-in Dropbox/Google Drive/OneDrive accounts; 0.1.2 added QuillSeal naming; beta 4 added Android fingerprint/face unlock.

This repository is the public home of the PixlGuard beta: release downloads, release notes, documentation, the website source, and the issue tracker. The application source code (Rust core + Flutter apps) is currently private.

- **Website:** <https://pixlguard.infinitepixelworks.workers.dev>
- **Download:** [v0.1.19 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.19) (earlier betas remain available under their own tags)
- **License & devices:** <https://pixlguard.infinitepixelworks.workers.dev/license> — checkout and device management are built but **not on sale yet** (opens only after the independent security audit)
- **Bug reports & feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues)
- **Security reports:** privately, per [`SECURITY.md`](SECURITY.md) — never a public issue

---

## Download the free beta (v0.1.19)

**0.1.19 beta** (build 23) adds **Live folder sync for Google Drive and OneDrive** alongside Dropbox: the Live folder sync screen now has provider chips, a generic cloud folder picker (New folder, root selection), provider-labelled pair cards/plaintext warnings and server-returned change fingerprints (Dropbox `content_hash`, Google Drive `md5Checksum`, OneDrive `quickXorHash`/eTag fallback). Google Drive and OneDrive pairs store the selected `remote_folder_id` (DB v5; existing Dropbox pairs keep working); Google Docs/Sheets/Slides/shortcuts and OneDrive packages/shortcuts are skipped with an unsupported count. Google Drive requests full `drive` scope and OneDrive `Files.ReadWrite`, so older Google Drive/OneDrive accounts must reconnect once (encrypted mirror paths stay `My Drive/PixlGuard` and `Apps/PixlGuard`). Live folder sync remains foreground-only and plaintext in the selected cloud folder. The **0.1.18 Android landscape fixes / removal of corner crop marks everywhere**, **0.1.17 phone dialog keyboard fix**, **0.1.16 clean Windows updates**, and **styled macOS `.dmg` installer from 0.1.15** are retained. See [`CHANGELOG.md`](CHANGELOG.md), [`docs/cloud-accounts.md`](docs/cloud-accounts.md), [`docs/macos.md`](docs/macos.md), [`docs/updates.md`](docs/updates.md).

| Platform | File | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | [`PixlGuard-0.1.19-macos-universal.dmg`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/PixlGuard-0.1.19-macos-universal.dmg) | 28.2 MB | `fa7ac8c7fe7feeb53c2170c79e477216ff94ff313809f56e67595771285b2f8f` |
| macOS 12+ — portable / updater ZIP, universal x86_64 + arm64, unsigned/ad-hoc | [`PixlGuard-0.1.19-macos-universal-unsigned.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/PixlGuard-0.1.19-macos-universal-unsigned.zip) | 27.5 MB | `4230f9b3f0106b3191a62f9f3c9753165a2b26f9ecddb88c79b9551f558281c5` |
| Windows 10/11 x64 — installer | [`PixlGuard-0.1.19-windows-x64-setup.exe`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/PixlGuard-0.1.19-windows-x64-setup.exe) | 13.6 MB | `b906b9f3501b2ab4b8387bd3cb952ed52a8e10427d7482835afdbab8dff5c737` |
| Windows 10/11 x64 — portable ZIP | [`PixlGuard-0.1.19-windows-x64.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/PixlGuard-0.1.19-windows-x64.zip) | 16.3 MB | `69c5298897c5a3bb0e7e15503bff2cbcf270cfe5ec8774cc786cec37e909d72a` |
| Android 8.0+ (API 26+) | [`PixlGuard-0.1.19-android.apk`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/PixlGuard-0.1.19-android.apk) | 74.7 MB | `aa4ad55df4b906c517cc29ef45a2d9e7cfe84bbd24cdefd3025594fb572c756b` |

Reference checksums: [`SHA256SUMS.txt`](https://github.com/bucks340/pixlguard/releases/download/v0.1.19/SHA256SUMS.txt) (5 entries, 514 bytes, SHA-256 `d5b2eaa6170feb82274403863c043ede7e6353019f0e873088c43127389c0a14`)

Verify downloads before running them:

```powershell
# Windows
certutil -hashfile PixlGuard-0.1.19-windows-x64-setup.exe SHA256
certutil -hashfile PixlGuard-0.1.19-windows-x64.zip SHA256
```

```bash
# macOS / Linux (after downloading SHA256SUMS.txt alongside the assets)
shasum -a 256 -c SHA256SUMS.txt   # macOS
sha256sum -c SHA256SUMS.txt       # Linux
```

### macOS notes (beta)

- **Requirements:** macOS 12.0 or later; universal binary for Apple silicon and Intel (`lipo -info` reports `x86_64 arm64`).
- **DMG installer (0.1.15, kept in 0.1.16–0.1.19):** download `PixlGuard-0.1.19-macos-universal.dmg`, verify its SHA-256, open it, drag **PixlGuard** onto **Applications**, eject the disk image and launch the app. The disk image has a custom paper/ink background, PixlGuard icon → Applications layout, themed volume icon and the same ad-hoc signed universal app as the ZIP. (Prefer the ZIP? Unzip `PixlGuard.app` and move it to Applications.) **0.1.16:** the macOS app no longer draws the four decorative corner crop marks (the DMG artwork is unchanged). **0.1.17/0.1.18:** shared phone/Android dialog keyboard and landscape fixes; **0.1.19:** live folder sync for Google Drive and OneDrive (shared cloud UI); macOS desktop spacing is unchanged.
- **First launch (unsigned/ad-hoc signed):** **right-click → Open** and confirm **Open** — or run `xattr -cr /Applications/PixlGuard.app` once in Terminal. There is no Apple Developer ID certificate or notarization yet, so Gatekeeper warns. The app is **not sandboxed** (direct-download beta) so user-chosen vault folders remain accessible across launches.
- **Touch ID quick unlock (0.1.14):** after unlocking a vault with its password you can enable Touch ID for that vault. The password is stored in your login **Keychain** in an item protected by `biometryCurrentSet` (invalidated when enrolled fingerprints change). The Unlock screen then offers **Unlock with Touch ID** (auto-prompting on open); **Security & integrity → Touch ID** shows status and disables it. Password changes and vault deletion clear it. Because the beta is ad-hoc signed, replacing the app during an update may prompt for Keychain access or require re-enabling Touch ID until Developer ID signing is added.
- **In-app updates (0.1.14):** **Settings → Updates** checks the macOS manifest (`GET /api/updates/macos`), downloads the universal ZIP with progress, verifies size + SHA-256 in Dart and again in Swift, preflights/extracts the archive next to the app, then locks vaults and quits so a detached helper can swap `PixlGuard.app`, clear quarantine and reopen it. Keep `PixlGuard.app` in a folder you can write to (for example Applications) and not in a translocated path; on permission/location errors PixlGuard explains the requirement and keeps the verified ZIP for **Try again**. macOS 0.1.13 and earlier need one manual update to 0.1.14.
- **Also included:** encrypted vaults in folders you choose; SQLite library; native macOS title bar; file/folder/save pickers and drag-and-drop; native primary-modifier shortcuts (⌘F, ⇧⌘N, ⌘I, ⇧⌘I, ⌘L) and tooltips; desktop conflict-copy scanning; cloud accounts with OAuth tokens in the login Keychain; encrypted-only mirror upload/restore; Dropbox live folder sync; encrypted `.pxbackup` and folder backups; lock on close/minimise; Touch ID quick unlock and in-app updates via the ZIP manifest. From 0.1.16 the macOS app omits the decorative corner crop marks; the full-bleed paper backdrop stays. The 0.1.17/0.1.18 dialog keyboard and landscape fixes target Android phones; 0.1.19 extends live folder sync to Google Drive and OneDrive. Desktop layout is unchanged.
- **Not included yet:** Apple Developer ID signing/notarization (DMG/ZIP/app ad-hoc signed only), App Store sandboxed build, Windows-style custom caption bar.
- **Verification scope:** the macOS app is compiled, linked, ad-hoc signed, inspected (`lipo`/`codesign`), zipped, packaged into the styled DMG and tested (Rust + Flutter suites) by the GitHub Actions workflow in the private source repo; CI verifies the DMG with `hdiutil verify` and a read-only mount checking `PixlGuard.app`, `Applications`, `.background.tiff`, `.DS_Store` and `.VolumeIcon.icns`. The maintainer has no Mac, so opening the DMG in Finder, Touch ID prompts and the update swap/relaunch were not exercised on physical hardware. See [`docs/macos.md`](docs/macos.md).

### Windows notes

- **Clean updates (0.1.16):** installing an update removes the previous build's `pixlguard.exe`, DLLs and `data\` folder before copying; silently uninstalls old registered PixlGuard copies from Infinitepixelworks in other folders; deletes stale files in `%TEMP%\updates`; and deletes the downloaded update installer from that cache after Setup exits. Manual installers in Downloads are untouched; vaults, AppData settings and cloud tokens are never removed. Windows/macOS pages no longer draw the four corner crop marks (0.1.16); Android keeps them.
- **Windows Hello quick unlock (0.1.14):** after unlocking a vault with its password you can enable Windows Hello (face, fingerprint or PIN) for that vault. Windows Hello is verified by Windows; only after verification does PixlGuard decrypt the vault password from a current-user **DPAPI**-protected file (`%LOCALAPPDATA%\Infinitepixelworks\PixlGuard\hello`). The DPAPI blob is gated by the Hello prompt rather than hardware-bound to Hello. Manage/disable in **Security & integrity → Windows Hello** (section 03); password changes and vault deletion clear it.
- **In-app updates (0.1.10+):** open **Settings → Updates**; **Check for updates** (also run silently when Settings opens) offers a newer beta with **Download & install**. The official setup EXE is downloaded with progress, verified against the published SHA-256, run silently per-user and relaunches PixlGuard on the new version. Older Windows builds need a one-time manual update to 0.1.10 first.
- **EXE installer:** run `PixlGuard-0.1.19-windows-x64-setup.exe`. It installs per user into `%LOCALAPPDATA%\Programs\PixlGuard` (no admin/UAC prompt), creates a Start Menu shortcut, optional Desktop shortcut and an uninstaller (Settings → Apps), and offers **Launch PixlGuard**. Uninstalling removes only the app files and shortcuts — vaults, settings and cloud tokens are untouched.
- **Portable ZIP:** unzip anywhere and run `pixlguard.exe`. No installation and no admin rights. Vaults are stored in folders you choose (default `Documents\PixlGuard`).
- **Not code-signed yet:** neither the installer nor the app is signed because there is no trusted Windows code-signing certificate (self-signing would not stop SmartScreen warnings). SmartScreen may warn; verify the SHA-256 above, then choose **More info → Run anyway**.

### Android notes

- Direct APK, not on Google Play. Android will ask you to allow installing from your browser or file manager.
- **Signed with the permanent PixlGuard release key** — certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`. 0.1.19 beta is `versionCode` 23 / `versionName` 0.1.19 signed with the same key, so it installs in place over beta 1–0.1.18; future versions will use the same key too.
- **Live folder sync for Google Drive & OneDrive (0.1.19):** Live folder sync now works with Dropbox, Google Drive and OneDrive (provider chips, generic folder picker, provider-labelled pair cards/plaintext warnings). Google Drive requests full `drive` scope and OneDrive `Files.ReadWrite` so arbitrary folders can be browsed; existing Google Drive/OneDrive accounts reconnect once (mirror paths `My Drive/PixlGuard` and `Apps/PixlGuard` stay the same). Google Drive/OneDrive pairs store the selected folder id (`remote_folder_id`, DB v5); fingerprints are Dropbox `content_hash`, Google Drive `md5Checksum`, OneDrive `quickXorHash`/eTag fallback; Google Docs/Sheets/Slides/shortcuts and OneDrive packages/shortcuts are skipped with an unsupported count. Broad scopes let a connected token access files beyond the mirror folder while connected; live sync remains foreground-only and plaintext in the chosen cloud folder.
- **Android landscape & corner marks (0.1.18):** the decorative corner crop marks are removed everywhere (the `CropMarks` widget is deleted). In Android landscape, Welcome uses Android on-device wording, Explorer hides desktop shortcut hints/tooltips, Create vault doesn't auto-open the keyboard on entry, and the delete-vault/shared dialogs pin a slim title above the scroll body and action row while the keyboard is open.
- **Dialog keyboard layout (0.1.17):** the delete-vault confirmation dialog on Android phones now keeps its full input field and action buttons visible above the keyboard (compact phone spacing, scrollable header + body above pinned actions, focused-field centering). Rename, change-password and unlock-prompt dialogs share the same dialog shell; desktop spacing is unchanged.
- **In-app updates (beta 3+):** open **Settings → Updates**, tap **Check for updates** (or let the card check when Settings opens) and **Download & install**. PixlGuard downloads the APK over HTTPS, verifies its size and SHA-256, and opens Android’s installer for confirmation.
- **Fingerprint/face unlock (beta 4+):** optional per-vault biometric quick unlock backed by Android Keystore with strong-biometric auth-per-use; the password always remains the fallback. Android is the only platform with a hardware-biometric-bound quick unlock.
- **Cloud accounts & backups:** **Settings → Cloud accounts** (OAuth PKCE with your own free client IDs, redirect URI `http://localhost:53682/oauth/callback`); per-vault **Security & integrity → Cloud & backup** (section 04) links vaults to cloud accounts (encrypted-only mirror), SAF encrypted backup folders and `.pxbackup` single-file backups. Android 0.1.8+ also has **Dropbox live folder sync** (plaintext two-way folder sync while the app is open).
- Vaults live in app-private storage. Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling or clearing app data.

---

## What PixlGuard is

PixlGuard encrypts file contents, file names, folder names, and directory structure on your device before anything reaches disk. It has no PixlGuard accounts, servers, subscriptions, cloud dependencies or telemetry, and vaults never need the network. Network use is opt-in: in-app beta updates (Android beta 3+, Windows 0.1.10+, macOS 0.1.14+) plus future license activation; optional built-in cloud accounts (encrypted mirror); and optional Dropbox live folder sync / cloud-folder workflows you configure yourself.

- **QuillSeal encryption suite** — PixlGuard's name for its Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction, with a copy-on-write encrypted tree, atomic `state/root.pxr` commits and 1 MiB authenticated streaming chunks. The name is branding for those standard primitives, not a new cipher, and it has not been independently audited yet — see [`docs/quillseal.md`](docs/quillseal.md). Keys never leave Rust and never enter Dart or SQLite.
- **Clean Windows updates (0.1.16)** — the per-user installer clears old build files (`pixlguard.exe`, DLLs, `data\`), silently removes old registered PixlGuard copies in other folders, cleans stale `%TEMP%\updates` files and schedules deletion of the downloaded update installer after exit; vaults and AppData settings are never touched. The Windows and macOS apps also drop the four decorative corner crop marks while keeping the full-bleed paper backdrop.
- **Live folder sync for Google Drive and OneDrive (0.1.19)** — provider chips and generic folder picker on the Live folder sync screen; Google Drive full `drive` / OneDrive `Files.ReadWrite` scopes (reconnect once) and broader-scope warning; stable `remote_folder_id` storage (DB v5) for Drive/OneDrive pairs; provider fingerprints and native Google/OneDrive package skipping; existing Dropbox pairs and encrypted mirror paths unchanged. No Rust/vault/crypto/updater changes.
- **Android landscape fixes & corner marks removed everywhere (0.1.18)** — decorative corner crop marks are gone on every platform (`CropMarks` deleted; full-bleed paper backdrop stays). Android landscape gets Android Welcome copy, no desktop shortcut hints in Explorer, no Create-vault keyboard autofocus on entry, and a slim pinned title in short keyboard-open dialogs. No security/vault/crypto/updater changes; desktop layout is unchanged.
- **Android dialog keyboard layout fix (0.1.17)** — on phones the shared `AppDialog` uses compact spacing/type, scrolls its header + body above the pinned action row and centers the focused field when the keyboard opens, so the delete-vault typed-confirmation dialog no longer clips or overlaps its input on small screens, large text or landscape. No security/vault/crypto/updater changes; desktop spacing is unchanged.
- **Styled macOS disk image installer (introduced 0.1.15, kept in 0.1.16–0.1.19)** — `PixlGuard-0.1.19-macos-universal.dmg` with drag-to-Applications drop link, custom paper/ink background, themed volume icon (built from the app icon), pixel arrow and configured Finder window layout generated headlessly in CI by `dmgbuild`; verified with `hdiutil verify` and a read-only content mount. The DMG and ZIP contain the same ad-hoc signed universal app; the ZIP remains for manual extraction and the in-app updater.
- **Quick unlock (0.1.14 on macOS/Windows; Android beta 4+)** — optional per-vault unlock via Touch ID (macOS), Windows Hello (Windows) or Android biometrics (Android). None of these replace the password; each returns the password to the same Rust Argon2id unlock. macOS: Keychain `biometryCurrentSet` item; Windows: Hello prompt gating a DPAPI-protected password file; Android: AES-256-GCM under an Android Keystore key requiring strong biometric auth per use.
- **macOS beta (0.1.13, extended 0.1.14)** — native macOS runner, Rust core via Cargokit (`rust_lib_pixlguard.framework`), SQLite FFI, `window_manager` lifecycle/close-to-lock, native title bar, `file_selector` pickers, drag-and-drop, Keychain token storage, native primary-modifier shortcuts, desktop conflict scanning, Touch ID quick unlock and the verified universal ZIP in-app updater; built and tested on GitHub Actions `macos-15` as a universal unsigned ZIP. See [`docs/macos.md`](docs/macos.md).
- **Cloud accounts & sync** — optional built-in Dropbox, Google Drive and OneDrive mirror sync of encrypted vault files, with OAuth PKCE sign-in and OS-protected tokens (Android Keystore / Windows DPAPI / macOS Keychain). In-app setup steps live under **Settings → Cloud accounts**; the website has a **How to connect your cloud** section. See [`docs/cloud-accounts.md`](docs/cloud-accounts.md).
- **Dropbox live folder sync (0.1.8)** — two-way sync between a Dropbox folder and a vault folder while PixlGuard is open and the vault is unlocked: full-Dropbox folder browser, conflict copies that keep both versions, delete propagation, Pause/Resume/Sync now/Remove, SQLite `live_sync_pairs` (DB v4). Files uploaded to the chosen Dropbox folder are plaintext; Dropbox files imported into the vault are encrypted. Foreground-only and Dropbox-only; no OS virtual drive yet.
- **In-app updates** — Android beta 3+ (APK + package installer), Windows 0.1.10+ (silent per-user setup EXE + relaunch), macOS 0.1.14+ (verified universal ZIP + detached swap helper). Windows/macOS artifacts are unsigned/ad-hoc signed during beta, so their update integrity rests on HTTPS + the manifest SHA-256 (Android's APK is verified against the permanent release key signature).
- **Maximized/full-screen backdrop fix (0.1.12)** — `WelcomeScreen`, `AppPage` and Explorer backdrop `Stack`s use `StackFit.expand`, so paper/midnight gradient, fibres, pixel grid, ledger rule and crop marks fill the full viewport below short content.
- **Seamless Windows title bar (0.1.11)** — native caption bar hidden, the app's own backdrop reaches the top edge, custom pixel-grid minimize / maximize / restore / close controls, page content padded below the 32 px strip, and the Settings gear beside the brand wordmark on Dashboard/Welcome.
- **Transparent logo keyhole & Windows EXE installer (0.1.9)** — the keyhole (“lock”) in the P of the wordmark and icon is a transparent cut-out; Windows has a per-user Inno Setup installer alongside the portable ZIP.
- **Cloud folders & backups** — on desktop (Windows/macOS), vault folders can live inside Dropbox/OneDrive/Google Drive with conflict-copy warnings; on Android, choose a SAF **encrypted backup folder** for encrypted upload/restore, or save/share a single-file `.pxbackup` backup. Encrypted folder backup and `.pxbackup` restore are available on all platforms.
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
- The vault stays **100% offline**: no license checks or telemetry run in the beta. In-app update checks contact the update server only when Settings is opened or an update is explicitly downloaded.

## Verification at a glance

- 0.1.19 beta: **52 Rust tests, 98 Flutter tests and 18 licensing-worker tests pass**; `flutter analyze` and `cargo fmt --check` are clean. New tests cover OAuth scopes/`CloudTokens.hasScope`, live-sync pair/root/folder-id storage, and fake-HTTP Google Drive/OneDrive live browsing/upload/native-doc skipping.
- **macOS CI (`macos-15`, private source repo, run `52550693268`):** Rust tests, Flutter analyze/tests, `flutter build macos --release`, `lipo`/`codesign` inspection, `ditto` ZIP, `dmgbuild` DMG, `hdiutil verify`, DMG content checks and artifact upload passed: `PixlGuard.app` is universal (**x86_64 + arm64**), bundle ID `com.infinitepixelworks.pixlguard`, **ad-hoc signed** (`TeamIdentifier=not set`). The DMG keeps the 0.1.15 layout and contains `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store` and `.VolumeIcon.icns`. Opening the DMG in Finder, Touch ID prompts, Keychain ACL behavior and the macOS update swap/relaunch were not exercised by the maintainer on a physical Mac.
- **Android emulator smoke (release APK, Android 15, 1080x2400 at 420 dpi):** created/unlocked a vault, opened Security & integrity → Live folder sync…; provider chips for Dropbox/Google Drive/OneDrive and provider-specific account status rendered, selecting Google Drive updated the account panel/connect prompt, no Flutter errors. No real OAuth client IDs/accounts configured, so no live provider transfer was exercised. App uninstalled and emulator shut down afterwards.
- **Windows 0.1.19 real upgrade:** the final setup installed silently over the installed 0.1.18 (`%LOCALAPPDATA%\\Programs\\PixlGuard`) with exit 0, installed payload matching the 0.1.19 portable ZIP (32 files; 34 with uninstaller), one `PixlGuard 0.1.19 beta` uninstall entry and updated shortcuts.
- **Windows/Android 0.1.19:** release APK `versionCode` 23 / `versionName` 0.1.19 with the permanent release certificate (`349303c4…8f21`, verified with `apksigner`); Windows release build `FileVersion` 0.1.19+23; setup EXE `FileVersion` 0.1.19 beta / `ProductVersion` 0.1.19.23. Windows downloads remain unsigned (SmartScreen may warn).
- Earlier runtime checks (0.1.1–0.1.13) covered Windows release launches (including the maximized backdrop capture), a live Windows updater service probe against the deployed manifest/GitHub setup EXE, and Android 15 emulator flows (SAF streaming, encrypted folder backup, `.pxbackup` save/restore, cloud-folder link/upload/restore, auto-lock, in-app update handoff). Physical Android devices, live cloud provider sign-in/transfers and live Dropbox live-folder-sync remain unverified in a release build.
- **Not independently audited yet.** See [`docs/security-review.md`](docs/security-review.md) and [`docs/verification.md`](docs/verification.md) for exactly what was and was not verified.

## Repository contents

| Path | Contents |
|---|---|
| [`CHANGELOG.md`](CHANGELOG.md) | Public release notes for every beta |
| [`docs/macos.md`](docs/macos.md) | macOS beta status, GitHub Actions build, styled DMG installer (kept in 0.1.16–0.1.19), Touch ID, in-app updater, crop-mark removal, unsigned install steps, limitations |
| [`docs/quillseal.md`](docs/quillseal.md) | **QuillSeal** naming: what the name covers, spelling/usage rules, where it appears |
| [`docs/updates.md`](docs/updates.md) | Android/Windows/macOS **in-app updates**: flow, manifest endpoints, SHA-256 verification, release checklist |
| [`docs/user-guide.md`](docs/user-guide.md) | How to use PixlGuard, including quick unlock, updates, beta behaviour and cloud/backup workflows |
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
