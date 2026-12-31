# Verification Matrix — PixlGuard 0.1.0

Date: 2026-12-28
Environment: Windows 11 (25H2/26300), Flutter 3.50.4, Dart 3.14.4, Rust 1.94.0, VS Build Tools 2026, Android SDK 36.1, NDK 28.2.13676358, JDK 25.

## 1. Automated checks

| Check | Command | Result |
|---|---|---|
| Rust tests | `cargo test --workspace` | **52 passed, 0 failed** (crypto 8, file-engine 14, metadata 6, vault config 4, vault integration 19, format fixture 1) |
| Rust formatting | `cargo fmt --all -- --check` | Pass |
| Rust lints | `cargo clippy --workspace --all-targets -- -D warnings` | Pass |
| Flutter analysis | `flutter analyze` | **No issues found** |
| Flutter tests | `flutter test` | **26 passed** (helpers + Welcome widget tests desktop/phone/default window + 8 cloud-sync unit tests + 7 beta policy / write-guard / expired onboarding UI tests) |
| FRB bindings | `flutter_rust_bridge_codegen generate` (FRB 2.13.0) | Success; generated Rust/Dart committed |

Automated tests include: vault creation/opening, correct/incorrect passwords, storage confidentiality scans, Argon2id bounds, AEAD/HKDF/key wrap tests, file chunk tamper/reorder/remove/duplicate/truncate/append, boundary sizes, large multi-chunk files, folder imports/exports/merges/KeepBoth/Overwrite, rename/move/delete/search, password changes, integrity tampering in root/metadata/file layers, orphan cleanup, cancellation cleanup, auto-lock reaper, multiple vaults, chunked streaming import/export, lock cleanup of streaming sessions, folder listing for move picker, and golden format-v1 fixture compatibility.

## 2. Builds

| Artifact | Result |
|---|---|
| Windows debug `flutter build windows --debug` | Built (`build/windows/x64/runner/Debug/pixlguard.exe`) |
| Windows release `flutter build windows --release` | **Built** (`build/windows/x64/runner/Release/pixlguard.exe`; final beta build 51.2 s) and launched successfully; packaged as portable ZIP (unsigned) |
| Android debug APK | **Built** (`app-debug.apk`, all three ABIs contain `librust_lib_pixlguard.so`) |
| Android release APK | **Built** (`app-release.apk`, 70,861,623 bytes / 67.6 MiB, arm64-v8a/armeabi-v7a/x86_64 Rust libraries verified inside APK) |
| Android release signing | **Permanent release key** (`pixlguard` alias in external PKCS12 keystore; cert SHA-256 `349303c4…8f21`; `apksigner verify` passes, APK Signature Scheme v2 true). Keystore and `android/key.properties` are outside/ignored by the repo. Debug signing is only a compile fallback when `key.properties` is absent — never distributed. |
| Windows signing | Unsigned beta build: SmartScreen may warn. Integrity is communicated via SHA-256 checksums. |
| Windows installer/MSIX | Not produced (portable ZIP of the Release folder is the beta artifact). |

Note: First Android release build compiles the transitive `cnativeapi` native C++ library for each ABI and can take ~5 minutes on a cold cache. The produced release APK bundles that third-party native library for all ABIs; see security review open items (dependency bloat/supply chain).

## 3. Windows runtime verification (manual, running app)

Performed against debug and release builds on Windows 11:

- Welcome screen (dark and light themes), first-run empty library.
- Create vault: validation, location default and Browse picker, live password strength meter, confirmation mismatch, Argon2id creation, vault folder created, registration, navigation to Unlock with success banner.
- Unlock: wrong password error, field selection/focus, correct password, auto-lock default 5 minutes passed to Rust, access timestamp update.
- Dashboard: locked/unlocked status pills, last-opened relative time, Open/Unlock buttons, Rename and Details menus, light/dark themes persisted.
- Open existing vault: native folder picker, validation, duplicate detection, import into library, Unlock with "added to library" banner.
- Explorer: empty state, new folder dialog/validation, folder navigation and breadcrumbs, column headers/sorting UI, hover rows, row/context menus, status bar.
- Native folder import of a nested folder (`Field Notes/2026`, three files) with progress and success snackbar.
- Native file import (`Welcome.txt`) using file picker with progress.
- Global search for nested file (`plan` → `Field Notes / 2026 / plan.md`), result opens containing folder, search cleared.
- Export single file through native Save dialog: exported SHA-256 matched source; no overwrite verified by code/tests and dialogs.
- Vault information: counts, sizes, generation, KDF/cipher details.
- Integrity verification: healthy report with checked folders/files/bytes, last verified timestamp.
- Change-password dialog presented (full success/reopen path covered by Rust integration tests).
- Settings: appearance segmented control switched System→Light immediately, persisted; auto-lock and background-lock controls rendered.
- Window close (X): close interception locked all vaults and exited cleanly.
- App icon/titlebar branding updated to PixlGuard (custom multi-size ICO).

Not manually exercised on Windows: drag-and-drop import (same code path as picker import below `_importFilePath`/`_importFolderPath`), folder export Save flow via UI (covered by Rust integration tests), change-password success through UI (covered by Rust tests), auto-lock timeout expiry via UI clock (covered by Rust reaper test and timer logic).

## 4. Android runtime verification (Android 15 / API 35 x86_64 emulator, host GPU)

No physical Android device was connected. An AVD `pixlguard_test` was created with `system-images;android-35;default;x86_64`; emulator package 37.3.10 was installed. The emulator was run in host-GPU mode with a visible window (`-gpu host`); software GPU modes crashed the host `qemu-system-x86_64-headless` process while rendering, which is recorded as an emulator/environment limitation. Debug and release APKs were installed and run.

Verified on device:

- App installs and launches (release and debug).
- Mobile Welcome layout (compact), light theme.
- Create vault (private app storage), live strength meter, Argon2id creation.
- Unlock vault with correct password; Dashboard locked/unlocked states; Android storage key resolution.
- SAF multi-file picker opens from Import menu; single-file import (`AndroidNote.txt`, 78 B) streams through Kotlin→Dart→Rust and commits.
- SAF tree picker (Documents/AndroidFolder) with permission grant; recursive folder listing, top folder creation, nested folder creation, and streaming import of 3 files including subfolder `2026`; success snackbar reported 3 files in 1 subfolder.
- Android folder row menu, file export via SAF CreateDocument: exported file pulled and SHA-256 matched original.
- Folder export via SAF tree picker: recursive directory/file creation, 3 files exported; `data.bin`/`field-photo.jpg` hashes matched; structure matched.
- Folder export no-overwrite guard: selecting Documents when `AndroidFolder` already existed returned "already exists — nothing was overwritten" and left existing folder intact.
- Downloaded file `AndroidFolder/2026/plan.md` included; `data.bin` size/hash verified.
- Security & integrity screen on mobile: stats, details, layout scroll.
- Integrity verification on Android: 4 files, 3 folders, 488 KB authenticated, 0 unused, healthy, 61 ms; last-verified updated.
- Encrypted backup export: confirmation → vault locked → SAF tree picker → encrypted-only backup `TestVault-backup.pixlguard` copied (`vault.pxl`, `state/root.pxr`, `nodes/*.pxd`, `objects/*.pxf`; `.lock`, `.tmp`, registry excluded); locked panel shown after snapshot.
- **Uninstall → reinstall → Open existing vault** via SAF tree picker on the exported backup: encrypted files copied to app-private staging, validated by Rust, registered as `TestVault-backup`, unlocked with password, original `AndroidFolder` and `AndroidNote.txt` present. Full backup/restore cycle verified.
- Background auto-lock: pressing Home and returning showed the locked-vault panel.
- SAF picker lifecycle: after fix, opening pickers no longer locks the vault prematurely; cancelling a picker returned to an unlocked vault. Genuine backgrounding still locks.
- Dialog lifecycle: fixed controller disposal assertion discovered on Android; repeated dialog cancel/reopen and row menu use succeeded after fix.
- Debug QA build allowed `adb screencap`; release APK applies `FLAG_SECURE` (screenshot attempts returned blank while release app was foreground).

Not verified on Android:

- Physical ARM64/ARMv7 devices and OEM ROMs.
- Third-party SAF providers (Google Drive, OneDrive, SD card, USB OTG) and providers that omit size or alter display names.
- Multi-gigabyte transfers, low-memory conditions, incoming calls/process death mid-transfer, rotation while a transfer dialog is open, Android 16.
- Biometric unlock runtime (implemented in beta 4 for Android; unit/widget tested, but an on-device biometric scan was not exercised at this pass — see §13).
- Release APK cold-start performance/ANR traces on low-end hardware.

## 5. Known environment/toolchain observations

- `window_manager 0.7.2`'s legacy `waitUntilReadyToShow` left a blank window in this environment; direct `setSize/center/show` calls are used. Deprecation info-level notices are suppressed with an explicit file ignore; migrate to the new native API before the legacy shim is removed upstream.
- `desktop_drop 0.8.4` is pinned for `cross_file` compatibility with `file_selector 1.1.0`.
- The transitive `cnativeapi` native asset hook can appear to hang on first build while `clang` compiles a large C++ library; allow several minutes, do not terminate it. Concurrency with other Flutter build commands should be avoided.
- The dev environment now has Android emulator packages and AVD `pixlguard_test` installed; launch with `-gpu host` for this machine.

## 6. Release readiness summary

| Area | Status |
|---|---|
| Core cryptography & format | Implemented, tested; external audit pending |
| Windows functionality | Working; debug + release built; manual UI flows verified |
| Android functionality | Working; debug + release built; SAF/backup/lifecycle verified on API 35 emulator |
| UI/branding/themes | Implemented; visual QA on Windows and Android emulator |
| Documentation | Format, architecture, threat model, security self-review, user/development guides, this matrix |
| External security audit | **Not performed — paid release waits on it; a free public beta runs until 5 Feb 2027 23:59:59 UTC and then becomes read/export-only** |
| Signing / installers | Android APK signed with the permanent release key (verified with `apksigner`); Windows beta is an unsigned portable ZIP (no installer/MSIX) |
| Public beta distribution | Free public beta v0.1.0-beta.1 on GitHub Releases (`bucks340/pixlguard`) and the website download section; feedback via GitHub Issues; no free tester keys |
| Physical Android device testing | **Not performed** |
| Biometric quick unlock | **Implemented for Android in beta 4** (Android Keystore + BiometricPrompt; see §13). Unit/widget tested; on-device biometric scan pending. Windows has no biometric unlock. |
| Windows Explorer integration | **Not implemented (future scope)** |
| Marketing website | Live on Cloudflare Workers Static Assets at <https://pixlguard.infinitepixelworks.workers.dev> |
| Cloud folders & Android backups | Implemented; Windows + Android SAF cloud-folder/`.pxbackup` flows verified on emulator; real Dropbox/Drive providers and physical devices pending |

## 7. UI redesign and website verification (2026-12-28, later pass)

### App UI — "paper & ink archive" redesign

The generic rounded-card / blue-gradient Material look was replaced across the app with a hand-built design system:

- Bundled **Fraunces** (display serif + italic accents), **Manrope** (interface) and **JetBrains Mono** (labels, paths, values), all self-hosted.
- Warm paper/ink palette for light theme and midnight archive palette for dark theme, with blueprint blue and vermilion stamp accents.
- Custom-drawn elements (`lib/core/widgets/paper.dart`, `brand_mark.dart`): chamfered `TicketBorder` panels, hard offset shadows, paper-fibre `PaperBackdrop`, crop marks, pixel-shield `BrandMark`, `InkButton`/`InkIconButton`, `StampSeal`, `RoundSeal`, `EmptyCardsEmblem`, `KeyCap`, `DottedLeader`, and a custom-painted vault dial.
- First-run Welcome was rewritten as a practical app onboarding screen (two start cards + "Before you begin" notes) instead of a marketing landing page.
- All screens restyled: Create vault, Unlock, Dashboard, Explorer (dark ink spine, ledger table, keycaps), Settings (custom paper swatch theme picker, square `InkSwitch`), Security & integrity (ledger stats, dotted-leader spec rows, verification roundel), dialogs and snackbars.

Verification performed after the redesign:

- `flutter analyze`: **No issues found**; `flutter test`: **11 passed** at that pass (Welcome tests updated for onboarding copy and desktop/phone/default-window layouts; 19 tests total after the later cloud-sync pass).
- Windows debug build: launched and manually exercised Welcome → Create vault (with validation/banner) → Unlock → Explorer empty state → New folder dialog → row listing → Lock → Dashboard → Settings → Light theme switch → Unlock → Security & integrity → Verify integrity (roundel report) → Light explorer. Screens checked in both dark and light themes.
- Fixed two visual/rendering defects found during QA: non-uniform `BoxDecoration` borders combined with `borderRadius` (which asserts in debug) were removed from `InfoBanner` and similar panels; primary/outline `InkButton` width sizing was corrected so buttons size to content unless `expand` is set.
- Rebuilt final artifacts after the redesign: Windows debug + release (`build/windows/x64/runner/Debug|Release/pixlguard.exe`), Android debug APK and Android release APK (`67.3 MB`, Rust `.so` for arm64-v8a / armeabi-v7a / x86_64; all self-hosted fonts verified inside the APK).
- Android debug APK installed on the API 35 x86_64 emulator (host GPU); redesigned light-theme Welcome screen rendered correctly (onboarding cards, brand tagline, custom fonts) with no overflow. Emulator app uninstalled and emulator shut down after the check.

### Website

- Source: `website/` (static HTML/CSS/JS, no framework/build step, no third-party scripts, no cookies or analytics).
- Pages: landing page (`public/index.html`), security dossier (`public/security.html`), styled 404 (`public/404.html`), `sitemap.xml`, `robots.txt`, `favicon.svg`, `og.png`.
- Features: custom paper-and-ink visual language matching the app (layered archive plate with engraved dial SVG, mini encrypted-file listing, feature cards with diagrams, app-workspace mockup, dark architecture/spec section, audit-pending status, platforms, FAQ, closing seal), fully responsive.
- Hosting: **Cloudflare Workers Static Assets** via Wrangler 4.177.0 (`website/wrangler.jsonc`, asset directory `./public`).
- Deployed: **<https://pixlguard.infinitepixelworks.workers.dev>** (`/security` also live). Company name is **Infinitepixelworks** across app, website and docs. (Version ID at the redesign pass was `953ed9f1-e255-4575-8dff-adeedf4e620f`; superseded by the public-beta deployment in §9.)
- Cloud-folder pass updated the FAQ, Android platform bullets and Android/security dossier copy to describe linked SAF cloud folders and `.pxbackup` sharing to Dropbox, and refreshed the Flutter test count to 19.

## 8. Cloud folders & Android backup pass (2026-12-28, later pass)

### Implemented

- **Windows direct cloud folders:** detection of Dropbox/OneDrive/Google Drive/iCloud Drive/Box/pCloud/MEGA/Nextcloud/Syncthing paths; Create Vault shows provider-specific guidance (“Available offline”, one device at a time, wait for sync). Unlock scans root + `state/` for conflict copies and requires explicit “Unlock anyway”. Security & integrity shows a cloud-folder card with conflicts and disables orphan cleanup while conflicts exist (cleanup re-scans immediately before running).
- **Android linked SAF cloud folder:** SQLite schema v2 adds `cloud_tree_uri`, `cloud_folder_uri`, `cloud_folder_name`, `cloud_last_synced_ms` (migration from v1). Security & integrity → **Cloud & backup** can link a SAF folder tree (creates `<vault>.pixlguard`), **Upload encrypted copy** (locks vault; uploads objects/nodes/`vault.pxl` then `state/root.pxr` last; deletes obsolete encrypted objects afterwards), **Restore from cloud** (locks vault; downloads whitelisted files to staging, validates with Rust and checks vault ID, swaps local copy with rollback), and **Unlink** (remote files untouched). Opening an existing vault folder auto-links it.
- **Android single-file encrypted backup (`.pxbackup`):** plain ZIP of already-encrypted vault files via Kotlin `ZipOutputStream`/`ZipInputStream`, with strict entry whitelist, duplicate/unexpected-entry rejection and entry-count cap. **Save backup file…** uses SAF create-document; **Share to app…** creates a cache archive and opens Android's share sheet through a read-only `FileProvider` URI (manifest provider + `res/xml/file_paths.xml`); **Open existing vault → Backup file (.pxbackup)** imports via staging + Rust validation. `pickTree` now requests read+write so imported cloud folders can be linked.
- **Tests:** `test/cloud_sync_test.dart` (8 tests) covers provider detection, conflict-copy scanning, folder-name sanitization, backup alias parsing, guidance text, and `VaultRecord` cloud-field copying/clearing. `flutter analyze` clean; `flutter test` **19 passed**.
- **Docs:** added `docs/cloud-sync.md`; updated README, user guide, threat model, security self-review, website FAQ/security dossier.
- **Final artifacts rebuilt after this pass:** Windows debug + release, Android debug APK and Android release APK (`67.6 MB`, Rust libraries for arm64-v8a / armeabi-v7a / x86_64 verified inside).

### Windows manual QA

- Created a vault (`DBox`) in a simulated Dropbox path (`...\Dropbox\PixlGuard`): Create Vault displayed the Dropbox-synced-folder notice, and the vault folder was created there.
- Security & integrity displayed **SECTION 03 — Dropbox-synced folder** with guidance and vault path.
- Added a simulated conflict copy `state/root (conflicted copy).pxr`; unlocking showed the **Cloud sync conflict files found** dialog listing the file and allowed “Unlock anyway”/Cancel.
- Details then showed the conflict warning with filename and disabled unused-data cleanup.
- QA vault/temp data removed after testing.

### Android emulator QA (API 35 x86_64, host GPU)

No physical Android device or real Dropbox/Drive install was available; a local SAF folder (`/sdcard/Documents/CloudDest`) stood in for a cloud provider, and the AOSP image had no share-target apps.

- Created vault `TestVault`, linked `/sdcard/Documents/CloudDest` as cloud folder: folder `TestVault.pixlguard` was created and initial upload produced `vault.pxl`, `state/root.pxr`, and root node `.pxd` (no `.lock`/`.tmp`).
- Locked/unlocked; modified local vault by creating folder `UploadTest`; **Upload encrypted copy** uploaded a second node and updated remote `state/root.pxr` whose SHA-256 matched the local committed root.
- **Save backup file…** produced a 1.17 KB `TestVault-backup.pxbackup`; **Share to app…** opened the Android share sheet (showed “No apps can perform this action” on the bare AOSP image, as expected without Dropbox/Gmail targets).
- Uninstalled the app (wiping private storage), reinstalled, used **Open existing vault → Backup file (.pxbackup)** to import the saved archive, and unlocked successfully.
- Uninstalled/reinstalled again, used **Open existing vault → Vault folder** on `TestVault.pixlguard`: import succeeded and auto-linked the folder. Added local folder `TempLocal`, then **Restore from cloud** replaced the local copy; after unlock the vault was back to the uploaded empty state (`TempLocal` gone).
- Emulator app uninstalled, test folders removed, emulator shut down.

### Not yet verified / limitations

- Real Dropbox, Google Drive, OneDrive and SD-card providers on physical Android devices; Dropbox's Android app is generally not a SAF folder-tree provider, so Dropbox on Android relies on the `.pxbackup` share/save workflow (upload through Dropbox's share target and restore after downloading the file).
- Actual Dropbox upload via the Android share sheet and real vendor file-picker quirks (display-name changes, write restrictions, permission revocation) were not exercised on this emulator.
- Multi-device concurrent editing is intentionally unsupported; cloud folders are single-writer, and cloud version history of `vault.pxl` retains the old password-wrapped envelope after a password change.
- Very large `.pxbackup` archives (memory/time/storage limits) and process death mid-upload/restore were not stress-tested.
- Security headers from `public/_headers`: strict CSP (`default-src 'self'`, no inline scripts/styles), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, immutable font caching. All fonts/images/scripts are same-origin.
- Verified: `npm run dry-run` passed; deployed routes return 200 (`/`, `/security`, `/og.png`, `/favicon.svg`, `/styles.css`, `/fonts/*`, `/sitemap.xml`, `/robots.txt`) and `/nope` returns the styled 404 page with HTTP 404. Headless Chrome renders of the live and local site reported **no console errors**; desktop, mobile and Open Graph screenshots were reviewed.
- Not yet configured: custom domain (e.g. `pixlguard.com`), analytics (intentionally none), and production CDN cache rules beyond defaults.

## 9. Public beta pass (2026-12-28, final pass)

### Implemented

- **Beta policy** (`apps/pixlguard_flutter/lib/core/beta/beta_policy.dart`): `endsAtUtc = 2027-02-05 23:59:59 UTC`, `isExpired`/`isActive`, `setClockForTesting` hook, labels and URLs (`github.com/bucks340/pixlguard/issues`, `/releases`). `BETA_EXPIRED` maps to a friendly read/export-only message in `friendlyPixlError`.
- **Engine write guard** (`EngineService._ensureWriteAllowed`): blocks `createVault`, `deleteVault`, `changePassword`, `createFolder`, `renameEntry`, `deleteEntry`, `moveEntry`, `importFile`, `importFolder`, `streamImportBegin`, `cleanupOrphans` and `cleanupOrphansLocked` after expiry. Unlock, browse, search, verify, export, list and settings paths remain available.
- **UI read-only gating:** shared `BetaBanner` on Welcome, Dashboard, Unlock, Explorer, Security & integrity and Settings; expired Welcome/Dashboard/Create vault show ended panels; Dashboard hides *Import existing*/*Create vault*; Explorer hides import/new folder/drag-and-drop and disables those shortcuts, row menus keep only Open/Export, empty-folder actions are hidden; Details disables change password, Android cloud link/upload/restore/unlink, unused-data cleanup and delete vault while keeping verify, rename alias and save/share/export encrypted backups; `importExistingVault`, `importExistingVaultAndroid`, link/upload/restore helpers guard with a snackbar.
- **Tests:** new `test/beta_policy_test.dart` (7 tests: end timestamp, boundary at 23:59:59 vs one second after, non-UTC clock conversion, friendly error mapping, all 12 guarded `EngineService` calls throw `BETA_EXPIRED`, guard inactive during beta, expired Welcome onboarding panel). `test/widget_test.dart` pins the beta clock so onboarding tests stay deterministic after Feb 2027. `flutter analyze` clean; `flutter test` **26 passed**. Rust code unchanged: **52 tests**, `cargo fmt --check` and `cargo clippy -D warnings` clean.
- **Android release signing:** permanent PKCS12 keystore generated outside the repo (`..\pixlguard-keys\pixlguard-release.jks`; alias `pixlguard`; RSA 4096; validity 10,000 days; password stored in git-ignored `apps/pixlguard_flutter/android/key.properties` and an offline credentials note beside the keystore). `android/app/build.gradle.kts` loads `key.properties` and signs release builds with it; debug signing is only a compile fallback when the file is missing (warning logged). `apksigner verify --verbose --print-certs`: **Verifies**, APK Signature Scheme v2 **true**, signer DN `CN=Infinitepixelworks, OU=PixlGuard, O=Infinitepixelworks, C=DE`, certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`.
- **Final beta artifacts** (kept outside the source tree in `..\pixlguard-release\v0.1.0-beta.1\` and attached to the GitHub release):

| Asset | Size | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.0-beta.1-windows-x64.zip` | 15,788,012 bytes | `a97a01ed8dd7f1f9ea0c8e3935e73d392fa52f50a59cf49d5b9977542b0d6bd2` |
| `PixlGuard-0.1.0-beta.1-android.apk` | 70,861,623 bytes | `db00442578f0e80685b356250d4e16ea2c65534060df2d3d405bf5768762d297` |
| `SHA256SUMS.txt` | 208 bytes | `ce260b95f9a05a898cc564f0fe93b8c7c63cf5cad85c65be754f0b54c6aa7662` |

- Artifact checks: ZIP lists the portable folder (`pixlguard.exe`, DLLs, `data/`); Windows EXE metadata `CompanyName=Infinitepixelworks`, `ProductName=PixlGuard`, `FileVersion=0.1.0+1`; APK badging `com.infinitepixelworks.pixlguard`, versionCode 1, versionName 0.1.0, minSdk 26, targetSdk 36. GitHub release asset digests match the local hashes and all three asset URLs return HTTP 200. Windows release launched on Windows 11 and the Welcome screenshot was reviewed (shows the “Free public beta · ends 5 February 2027.” banner).
- **GitHub public repo + release:** created public <https://github.com/bucks340/pixlguard> (`main`) with public README, `SECURITY.md`, `CHANGELOG.md`, issue forms (`bug_report.yml`, `feature_request.yml`, `config.yml`), public docs (user guide, cloud sync, threat model, architecture, vault format, security self-review, verification) and website source. Issues enabled, private vulnerability reporting enabled, wiki/projects disabled, homepage and topics set. Prerelease **v0.1.0-beta.1** published with Windows ZIP, Android APK, `SHA256SUMS.txt` and release notes. Application source stays private and is not in the public repo.
- **Website:** public-beta hero note/CTA, new `#download` section (Windows/Android cards with size, version, SHA-256 + copy buttons, signing notes; beta facts strip with live countdown; fine print and GitHub links), updated audit box, platform footers, FAQ (cost/expiry, planned €5/10-device/LTC price, feedback/security, source/audit), closing and footer columns; `security.html` status section updated (26 tests, release key fingerprint, beta expiry, release gate, download CTA, GitHub footer column). `script.js` swaps the download panel for a “Beta closed” notice after 5 Feb 2027 23:59:59 UTC, updates CTA labels, the countdown and copy buttons; no inline scripts, CSP unchanged.
- **Website verification:** pre-deploy local `wrangler dev` and post-deploy live site rendered with headless Chrome: **no console errors/warnings**; desktop (1440×1000) and mobile (390×844) screenshots reviewed (download cards, hashes and facts strip). Simulated post-expiry clock (6 Feb 2027 00:00 UTC) on local dev: downloads hidden, closed panel + updated nav/CTA/hero labels + countdown shown, no errors.
- **Deployed:** version ID **`66bff267-e33f-4c5b-95a2-57242e93a5d2`** → <https://pixlguard.infinitepixelworks.workers.dev>. Live checks: `/`, `/security`, `/styles.css`, `/script.js`, `/og.png`, `/favicon.svg`, `/sitemap.xml`, `/robots.txt` return 200 with CSP headers; `/nope` returns the styled 404. Live homepage contains the download section, release download links and GitHub Issues links; old “private preview” wording and `#availability` references removed.

### Not done / limitations (honest status)

- No independent third-party security audit yet. License key entry, license/activation backend, Litecoin checkout and `/license` device management are intentionally deferred until after the audit and parent/guardian-owned seller setup. The €5 price (10 devices per key) and LTC address are only described as planned on the site and docs.
- Windows beta builds are unsigned (no code-signing certificate): SmartScreen warnings are expected; SHA-256 checksums are the integrity reference. The Android APK is signed with the permanent release key.
- Beta expiry is a local clock check, not tamper-proof DRM.
- The Android beta-gated build was compiled and its signature verified, but was not re-exercised on the emulator after the beta-gating change (Dart-only UI/guard changes, covered by `flutter analyze` and 26 tests; earlier emulator passes remain in §4 and §8).

## 10. Litecoin checkout & license backend pass (2026-12-28, later pass)

### Implemented

- **Cloudflare Worker API** (`website/src/{worker,api,chain,license,util}.js`) added to the existing `pixlguard` Worker with `assets.run_worker_first: ["/api/*"]` (pages still served by static assets). Endpoints: `GET /api/status`, `POST /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/tx`, `POST /api/license/activate`, `POST /api/license/validate`, `POST /api/license/devices`, `POST /api/license/deactivate`. Same-origin JSON, `Cache-Control: no-store`, `nosniff`, `no-referrer`; 4 KiB body cap; no CORS headers; unknown API routes → JSON 404; wrong methods → 405.
- **D1 database `pixlguard-licenses`** (id `868dd94f-8a91-486b-9bc1-a41cd6328948`, binding `DB`) created and migration `migrations/0001_licensing.sql` applied (local and remote): tables `orders`, `order_txids`, `licenses`, `activations` with uniqueness constraints for txid reuse (`order_txids.txid` PK), one license per order (`licenses.order_id` UNIQUE), and one activation per `(license_id, device_id)`.
- **Litecoin checkout:** EUR/LTC spot price fetched from Kraken, Coinbase and Bitstamp (median of successful sources, 6 s timeouts); quote = `ceil(5 / rate * 1e8 * 1.02)` lites locked for 30 minutes with a 2% buffer and float-safe rounding; random 128-bit order id; per-IP order rate limit (12/h, salted IP hash only). Stored `LTC_ADDRESS` is validated as lowercase mainnet bech32 witness-v0 (`ltc1…`, 20/32-byte program) so testnet/typos cannot be used.
- **On-chain verification:** txid submitted by the buyer is fetched server-side from an Esplora API (`LTC_API_BASE`, default `https://litecoinspace.org/api`; live API verified reachable, tip height and tx JSON shape inspected from a real block). Outputs to the order address are summed; mempool txs are recorded at 0 confirmations; credit happens at 2 confirmations; underpayments are partially credited with a second-txid top-up flow; overpayments satisfy the order; txs paying another address are rejected; a txid can only belong to one order; orders stay payable for 24 h after their quote expires; settlement is an idempotent D1 batch (`UPDATE orders … WHERE status != 'paid'` + `INSERT licenses … SELECT … ON CONFLICT(order_id) DO NOTHING`).
- **License keys & activation:** `PIXL-XXXXX-XXXXX-XXXXX-XXXXX` from Crockford base32 (20 chars = 100 bits, `crypto.getRandomValues`), typo-tolerant normalisation (`O→0`, `I/L→1`), only SHA-256 hash in `licenses`; plaintext key returned only in the buyer's order summary. Activation validates key, device id (`^[A-Za-z0-9_-]{16,64}$`), device name (control chars stripped, 64 cap) and platform (`windows|android`); re-activation keeps the seat; a conditional `INSERT … SELECT … WHERE (active count) < max_devices` enforces the 10-device cap under concurrency; removed devices free a seat. Returns an Ed25519-signed offline certificate `PXL1.<payload>.<sig>` (45-day validity) with claims `{v,typ,lid,aid,did,plan,iat,exp}`. `validate` checks signature + activation/license state (renewing even an expired certificate) and returns `403 DEVICE_REVOKED` / `LICENSE_REVOKED` for revoked entries. Device list/deactivate are key-authenticated (no accounts).
- **Key management:** fresh Ed25519 keypair generated with Node WebCrypto. Private JWK saved **outside the repo** at `..\pixlguard-keys\license-signing-key.private.jwk.json` (plus `LICENSE-SIGNING-KEY-README.txt`) and uploaded as the Worker secret `LICENSE_SIGNING_KEY`; public JWK (`x: dZqtn5ITm4PrsMvO6rT5yBEedpFUx8C_syMGzDDQP2g`) is in `wrangler.jsonc` → `vars.LICENSE_PUBLIC_KEY`. No private key material is in either repository.
- **Website `/license` page** (`public/license.html`, `public/license.js`, `public/vendor/qrcode-generator.js` v2.0.4 MIT self-hosted + license notice, CSS in `styles.css`): closed-state panel by default (“Licenses are not on sale yet.”), sales-open panel with “Buy for €5 with Litecoin”, order panel (exact LTC amount, EUR/rate, address + copy, `litecoin:` wallet link, locally generated QR data URL, 30-minute countdown, txid form, confirmation dots, underpayment/remaining guidance, start-new-order), paid panel (license key, copy button, save warning, payment summary, next steps), “Manage devices” panel (key → seats + device list with remove buttons, textContent-only rendering), payment terms & privacy notes. Index/security pages link to `/license` (download fine print, FAQ, footer columns, security CTA); `sitemap.xml` includes `/license`. `_headers` CSP unchanged (self-hosted scripts, no inline styles/scripts, no third-party requests).
- **Non-secret config:** `SALES_OPEN=false`, `LTC_ADDRESS=""`, `PRICE_EUR_CENTS=500`, `MAX_DEVICES=10`, `QUOTE_MINUTES=30`, `PAYMENT_GRACE_HOURS=24`, `REQUIRED_CONFIRMATIONS=2`, `RATE_BUFFER_BPS=200`, `MAX_ORDERS_PER_HOUR=12`, `CERT_VALID_DAYS=45`, `LTC_API_BASE=https://litecoinspace.org/api`, `LICENSE_PUBLIC_KEY=…`. Sales are closed until after the independent audit and until the parent/guardian-owned receiving wallet address is set.

### Verification performed

- **Unit tests:** `node --test test/unit.test.mjs` → **15 passed** (address validation, quote/rounding, formatting, txid parsing, output summing, rate median/fallback/failure, Esplora normalisation incl. confirmed/mempool/404/offline, confirmation clamping, key generation/normalisation, device sanitisers, Ed25519 issue/verify/tamper/wrong-key/unconfigured, util helpers, status gating). `npm test` passes.
- **Local end-to-end:** two Wrangler dev instances (fresh local D1 each; main instance `SALES_OPEN=true`, quote 30 min, 12 orders/h; expiry instance `QUOTE_MINUTES=0`, `PAYMENT_GRACE_HOURS=0`, `MAX_ORDERS_PER_HOUR=2`) plus `test/mock-upstream.mjs` (rate + Esplora mock). `node test/e2e.mjs` → **177 checks passed** across status/headers, order creation and quote locking, rate changes, tx validation errors, 1-vs-2 confirmation crediting, idempotent polling/submission, txid reuse (confirmed and pending), underpayment + second tx top-up, wrong-address rejection, mempool flow, activation of 10 devices, 11th rejection, re-activation keeping seats, device list content (no hashes), certificate validation/renewal, tampered certificate rejection, deactivation → `403 DEVICE_REVOKED`, seat reuse/reactivation, independent licenses, HTTP semantics, quote expiry → `410 ORDER_EXPIRED`, and `429 RATE_LIMITED`.
- **Headless Chrome UI test (local Worker + mock chain):** **passed** — sales-open state, Buy → order panel with `0.10200000 LTC`, address, local QR data URL (164×164), ticking 30:00 countdown, `litecoin:` URI, order id persisted in `localStorage`; txid with 1 confirmation → “1 of 2 confirmations” and no license; tip advance → 12 s poll shows paid panel with valid `PIXL-…` key, `0.10200000 LTC · €5.00` summary, key prefilled in device manager; device lookup → “0 of 10 devices active”; zero console errors/warnings. Order/paid screenshots reviewed.
- **Production deploy:** remote migration applied (9 statements), Worker deployed, secret `LICENSE_SIGNING_KEY` uploaded (confirmed via `wrangler secret list`). Active version **`855d86b7-5606-4a82-a80b-8324887fc009`**. Live checks: `/api/status` → `200`, `sales_open:false`, `sales_flag_open:false`, `payment_configured:false`, `price_eur:"5.00"`, `max_devices:10`, `no-store`; `POST /api/orders` → `503 SALES_CLOSED`; unknown valid-format key → `404 INVALID_KEY` (malformed → `400 INVALID_KEY`); unknown order → `404 ORDER_NOT_FOUND`; 404 for unknown API route; `/license`, `/license.js`, `/vendor/qrcode-generator.js` (+ license), `/`, `/security`, `/styles.css`, `/sitemap.xml` all `200` with CSP; `/nope` styled `404`. Headless Chrome on live `/license`: zero console errors, closed panel shows “Licenses are not on sale yet.”, screenshot reviewed. First live check caught and fixed a wording bug (closed page wrongly showed “Checkout is being prepared”); fix verified live (`sales_flag_open` added to `/api/status`, unit tests re-run, e2e re-run 177 checks, redeployed).

### Not done / limitations

- **App-side license entry is not implemented yet** (Windows/Android): no key entry UI, no certificate storage/verification with the public key, no activation/validate HTTPS calls, and the beta expiry cut-off still means read/export-only regardless of license. This is the next milestone before sales may open.
- **Sales remain closed:** `SALES_OPEN=false`, `LTC_ADDRESS=""`. The parent/guardian-owned receiving wallet must be configured in `wrangler.jsonc` before opening sales; the previously validated address `ltc1qz38…emq0` is not set as the production receiving address.
- No real-money live transaction was made (sales closed; no wallet configured). Chain API parsing was verified against the live Litecoin Space API; full tx-confirmation flow was tested with the mock upstream.
- No cleanup job for old/abandoned orders; no admin dashboard (manual D1 operations only); single chain API provider (no second-explorer cross-check yet).
- Paid launch, tax/VAT/refund terms and seller identity remain gated on the independent security audit and parent/guardian seller setup.

## 11. QuillSeal naming & beta 2 pass (2026-12-28, final pass)

### Naming

- PixlGuard's encryption suite is now branded **QuillSeal** — a display name for the existing Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction (not a new cipher, not an audit claim). Terminology and usage rules: [`quillseal.md`](quillseal.md). No format identifiers changed (`pixlguard-vault` v1, suite `xchacha20poly1305`/`0x01`); no Rust or cryptographic code changed.
- **App:** new constants file `lib/core/brand/quillseal.dart`. UI strings updated in the Dashboard vault card (`QuillSeal · Argon2id`), Explorer status bar (`ENCRYPTED IN MEMORY · QUILLSEAL`), Create vault footer (`Protected with QuillSeal · Argon2id + XChaCha20-Poly1305`), Security & integrity Cipher suite (`QuillSeal · XChaCha20-Poly1305 · 256-bit key · 192-bit nonce`) and Master password description, and Settings → About (`Encryption: QuillSeal · XChaCha20-Poly1305 · HKDF-SHA256`, description “sealed with QuillSeal”). Argon2id derivation progress messages stay as they are.
- **Version/build:** bumped to build 2 — `pubspec.yaml` `0.1.0+2`, `appBuild = '2'` (Settings shows `0.1.0 beta (build 2)`), Android `versionCode` 2 / `versionName` 0.1.0.
- **Website:** landing hero archive plate (`Cipher: QuillSeal`), Rust-core architecture node, new spec-table row “Encryption suite”, audit box, FAQ “What is QuillSeal?”, download intro/fine print; security dossier meta description, design rule (“Only established primitives — named QuillSeal”), Passwords and keys intro, stamp `v0.1.0-beta.2` and status copy. Download section now points at `v0.1.0-beta.2` assets/checksums; no `beta.1` references remain on the live homepage.
- **Docs:** new [`quillseal.md`](quillseal.md); naming notes added to README, user guide, vault format, architecture, threat model, security self-review, development notes and website README.

### Checks & artifacts (beta 2)

- `flutter analyze`: **No issues found**; `flutter test`: **26 passed**. Rust unchanged since §1 (52 tests, fmt/clippy clean).
- Rebuilt release artifacts (staged in `..\pixlguard-release\v0.1.0-beta.2\`):

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.0-beta.2-windows-x64.zip` | 15,788,271 | `7e40936e09f38b24722afdc916db71b61f879f2f135b3ae2e6dd80daba10f2ab` |
| `PixlGuard-0.1.0-beta.2-android.apk` | 70,861,623 | `f524380a3f810c1b305eedb03b6fe1b661c1554e85a05e583e930644c96266e1` |
| `SHA256SUMS.txt` | 208 | `f083bac212e296b6dca41c5164dbd58c8168747e4a35ff7d0c2f6f6d50eb4c5f` |

- Windows EXE metadata: CompanyName=Infinitepixelworks, ProductName=PixlGuard, FileVersion=0.1.0+2; release launched (window title PixlGuard) and app data cleaned afterwards.
- Android APK: `aapt2` badging `versionCode='2'`, `versionName='0.1.0'`, package `com.infinitepixelworks.pixlguard`; `apksigner verify --print-certs`: **Verifies**, APK Signature Scheme v2 **true**, signer certificate SHA-256 `349303c4…8f21` (same permanent release key, so beta 2 installs in place over beta 1).
- GitHub prerelease **v0.1.0-beta.2** (“PixlGuard 0.1.0 beta 2 — QuillSeal naming”) published with the three assets; API digests match the local hashes; the beta.1 release remains available. `CHANGELOG.md` updated in the public repo.
- **Website:** `LTC_ADDRESS` set to `ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0` (the owner's own Litecoin address — no other wallet configured), `SALES_OPEN` remains `false`; deployed version **`1274dc18-84d5-4786-bde4-87ac37e4cfaf`**. `npm test` 15 passed (Worker code unchanged; config-only change).
- Live checks: `GET /api/status` → `200`, `sales_open:false`, `sales_flag_open:false`, `payment_configured:true`; `POST /api/orders` → `503 SALES_CLOSED`; `/license` still shows “Licenses are not on sale yet.”; beta.2 ZIP/APK/SHA256SUMS URLs return `200` with the expected sizes (15,788,271 / 70,861,623 / 208); live homepage contains the beta.2 links, both new hashes, 7 QuillSeal mentions and zero beta.1 references; `/security` has 5 QuillSeal mentions and the beta.2 stamp; headless Chrome on `/` reported no console errors and the download-section screenshot was reviewed.

### Remaining limitations

- Beta 2 carries the same pre-audit limitations as beta 1: no independent audit, unsigned Windows build, local-clock beta expiry, no emulator re-run after beta gating.
- Sales remain closed (`SALES_OPEN=false`); app-side license key entry/offline certificate verification is still not implemented; no real-money LTC payment has been tested yet.

## 12. Page-transition fix, in-app updater & beta 3 pass (2026-12-28, final pass)

### Page-transition fix (Android Settings opening animation)

- **Root cause:** Android's default route transition (`PredictiveBackPageTransitionsBuilder` → `FadeForwards`, 450 ms shared-axis: incoming page slides ~30% of screen height while fading) was stacked with a page-level `FadeSlideIn` (340 ms fade + 8 px rise) wrapping the whole Settings body. The page and its content therefore animated separately, which read as a janky double animation when Settings opened.
- **Fix:** `AppTheme` now sets `pageTransitionsTheme` with `PaperPageTransitionsBuilder` for Android, Windows, Linux and Fuchsia — one 280 ms fade + 14 px rise (220 ms reverse), skipped when reduce-motion is enabled (`lib/core/theme/app_theme.dart`). Page-level `FadeSlideIn` wrappers were removed from all pushed routes: Settings, Create vault (main + beta-ended panel), Unlock, Security & integrity (locked notice + content). `FadeSlideIn` stays on Welcome and Dashboard (home surfaces, not pushed routes).
- **Narrow-width Settings fixes found by the new tests:** the About header (brand lockup + version stamp) stacks below 360 dp instead of overflowing; the badges / Open-source-licenses row is now a `Wrap` so badges never clip on narrow phones.
- **Tests:** new `test/page_transition_test.dart` (theme uses `PaperPageTransitionsBuilder` on Android/Windows/Linux in both themes; route push completes one short transition without exceptions; `SettingsScreen` contains no `FadeSlideIn` at 390×844 with no overflow).

### In-app updates (Android, beta 3+)

- **Worker:** `GET /api/updates/android` (`handleAndroidUpdate`) serves a validated manifest from `wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST` (rejects untrusted `apk_url`, bad SHA-256, non-positive/oversized size, invalid `version_code` with `503 UPDATE_MANIFEST_UNAVAILABLE`).
- **App:** `lib/core/app_info.dart` (version 0.1.0, build 3, manifest URL); `lib/core/update/update_service.dart` (strict manifest parsing with trusted-host allowlist, HTTPS check, streaming download into `<cache>/updates/` with progress + size guards, MethodChannel calls); Settings → Updates card in `settings_screen.dart` (silent auto-check on opening Settings, manual check, update-available info, progress bar, Download & install, install-permission prompt with **Allow update installs** + **Install update** retry, checksum-mismatch/error handling and retry; no update UI or network call on Windows).
- **Native:** `MainActivity.kt` adds `canInstallUpdates`, `openUpdateInstallSettings`, `installUpdate` (canonical path must be directly inside `<cacheDir>/updates/`, regular `.apk`, exact size, streamed SHA-256 match, stale-download cleanup, FileProvider URI + `ACTION_VIEW` package-archive intent with read grant). `file_paths.xml` adds `<cache-path name="updates" path="updates/"/>`; `AndroidManifest.xml` adds `INTERNET` and `REQUEST_INSTALL_PACKAGES` with explanatory comments.
- **Tests:** 9 new tests in `test/update_test.dart` (manifest parsing + Settings card states with a fake service: up to date, available → download → install, permission prompt → settings → retry reusing the download, checksum mismatch → re-download, silent check failure quiet + manual error, download failure, narrow layout). `flutter analyze` clean; `flutter test`: **38 passed**. Worker `npm test`: **16 passed**; licensing e2e re-run: **177 checks passed**.
- **Build metadata:** `pubspec.yaml` `0.1.0+3`, `AppInfo.buildNumber = 3`, Android `versionCode` 3.

### Artifacts (beta 3) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.0-beta.3-windows-x64.zip` | 15,791,974 | `d20c8c9f650cfaf2777dfe7506188f5f52de54edb2c9b0f19b9e100e79a9e795` |
| `PixlGuard-0.1.0-beta.3-android.apk` | 71,861,875 | `29b0b0691c8cff1c7c3ef37d7afe599d28621f9b7d407b272829ace1c1e1bdbd` |
| `SHA256SUMS.txt` | 208 | `3e3b1d69499eb757c040d22429c9df5e4c423d7611cec7010ff30f1e0ec32136` |

- `apksigner verify --print-certs`: **Verifies**, APK Signature Scheme v2 **true**, signer certificate SHA-256 `349303c4…8f21` (same permanent release key); `aapt2` badging: `versionCode='3'`, `versionName='0.1.0'`, package `com.infinitepixelworks.pixlguard`; `aapt2 dump permissions`: `android.permission.INTERNET` and `android.permission.REQUEST_INSTALL_PACKAGES` present. Windows EXE `FileVersion=0.1.0+3`.
- GitHub prerelease **v0.1.0-beta.3** (“PixlGuard 0.1.0 beta 3 — in-app updates & smoother page transitions”) published with the three assets; API digests match local hashes. Beta 2 and beta 1 remain available.

### Website & manifest deployment

- **Copy:** `index.html` updated for beta 3 (download cards, sizes, hashes, links, platform footers, “Vaults 100% offline”, network spec row, audit box build 3 / 52 Rust / 38 Flutter / 16 worker tests, FAQ “How do I update PixlGuard?”, updated beta-cost answer, in-app-updates note on the Android card, download intro); `security.html` updated (stamp `v0.1.0-beta.3`, “Offline vault, minimal network surface” design rule, status section: 52 Rust / 38 Flutter / 16 worker tests, versionCode 3, update-check runtime note, outstanding list).
- **Config:** `LTC_ADDRESS=ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0` (owner's address), `SALES_OPEN=false`, `ANDROID_UPDATE_MANIFEST` set to the beta 3 manifest, `LICENSE_SIGNING_KEY` secret unchanged.
- **Deployed versions:** `eb3169ea-def7-4f16-b5f6-0e7ee636ad7d` (site + manifest). For emulator QA a temporary manifest advertised `version_code: 4` (`cbb36f95-2187-4c89-bffc-569de210a169`); the real manifest was then restored and redeployed as **`f05d413a-7e8c-4710-8eac-b8b0d50a2e9d`** (current active version).
- **Live checks:** `GET /api/updates/android` → `version_code: 3`, `build_label: "0.1.0 beta 3"`, `apk_url` = beta 3 APK release asset, `sha256: 29b0b069…bdbd`, `size_bytes: 71861875`; `GET /api/status` → `payment_configured: true`, `sales_open: false`; beta 3 ZIP/APK/SHA256SUMS URLs → `200` with sizes 15,791,974 / 71,861,875 / 208; homepage contains beta 3 links and both new hashes, zero beta.2 references, in-app updates copy; `/security` shows `v0.1.0-beta.3` and “38 Flutter tests”; headless Chrome on `/` reported no console errors.

### Android emulator QA (Android 15 / API 35 x86_64, debug build, live Worker)

- Fresh install → Welcome → Settings opened cleanly with the new transition (screenshot reviewed; no mojibake, no overflow). Settings shows Sections 01 Appearance, 02 Security, 03 Updates, 04 About; About header stacks (brand on top, version stamp below) and the badges / Open-source licenses wrap; About shows `0.1.0 beta (build 3)`, `QuillSeal · XChaCha20-Poly1305 · HKDF-SHA256`, `No telemetry · updates on request`.
- Updates card auto-checked the live manifest: “PixlGuard is up to date (build 3).” — proving the network permission, manifest fetch and parsing work in the real app.
- With a **temporary** build-4 manifest (same beta 3 APK as payload): **Check for updates** → “Update available: 0.1.0 beta 4 test · build 4 · 68.5 MB”; **Download & install** streamed the APK with a live progress bar (8% 5.5 MB → 51% 34.7 MB → complete); the card then showed the Android install-permission prompt; **Allow update installs** opened Android's “Install unknown apps → PixlGuard” screen (`com.android.settings/.spa.SpaActivity`); after enabling “Allow from this source” and pressing Back, **Install update** ran native size + SHA-256 verification and opened the system installer (`com.android.packageinstaller/.PackageInstallerActivity`) showing “PixlGuard — Do you want to update this app?” (screenshot reviewed).
- The final **UPDATE** tap was not made because the installed app was the debug-signed build while the downloaded APK is release-signed (Android would reject the signature mismatch); the actual in-place replacement will be exercised with the next release (beta 4). Temporary manifest reverted and verified; emulator app uninstalled, emulator shut down.

### Remaining limitations

- Full in-place install (confirming the system installer dialog) not yet exercised on a device; planned with beta 4.
- Windows has no in-app updater.
- Android now declares `INTERNET` and `REQUEST_INSTALL_PACKAGES`; website/security/README/user-guide/threat-model wording now says vaults are offline and network access is limited to explicit update checks/downloads (and future license activation).
- No independent audit yet; Windows beta build remains unsigned; sales remain closed (`SALES_OPEN=false`); app-side license key entry/offline certificate verification still not implemented; no real-money LTC payment tested yet.

## 13. Android biometric unlock & beta 4 pass (2026-12-28, later pass)

### Implemented

- **Native (Kotlin):** `MainActivity` now extends `FlutterFragmentActivity`; new MethodChannel `com.infinitepixelworks.pixlguard/biometric` with `status`, `isEnrolled`, `enable`, `unlock`, `disable`, `offerDismissed`, `dismissOffer`. Per-vault AES-256-GCM key in AndroidKeyStore (`pixlguard_bio_<vaultId>`, strong-biometric auth-per-use, `setInvalidatedByBiometricEnrollment(true)`, `setUnlockedDeviceRequired(true)` on API 28+); `BiometricPrompt` (androidx.biometric 1.1.0) with `CryptoObject`; encrypted password blobs (IV‖ciphertext, Base64) in SharedPreferences `pixlguard_biometric`; enrollment decisions stored per vault. Deletes key + ciphertext on disable/invalidation/password change/vault delete. `androidx.biometric:biometric:1.1.0` added to `android/app/build.gradle.kts`; manifest merges `USE_BIOMETRIC` (+ legacy `USE_FINGERPRINT`).
- **Dart:** `lib/core/security/biometric_service.dart` (status/isEnrolled/enable/unlock/disable/offer flags with typed `BiometricException`); `UnlockScreen` — auto-check on open, auto-prompt once when available + enrolled, **Unlock with biometrics** button + "OR USE PASSWORD" divider, cancel stays quiet, stale stored password (`INVALID_PASSWORD`) is deleted and explained, `INVALIDATED`/`NOT_ENROLLED` hides the button; after a successful password unlock, offers **Enable biometric unlock?** (one biometric scan encrypts the just-verified password; “Not now” remembered; never blocks unlocking); `VaultDetailsScreen` — **Biometric unlock** card (Android, section 03; backup renumbered 04, integrity 05) with status + **Disable biometric unlock**; change-password clears biometric unlock; delete vault removes it. `InkButton` label is now `Flexible` so long labels ellipsize rather than overflow on narrow screens/large text.
- **Build metadata:** `pubspec.yaml` `0.1.0+4`, `AppInfo.buildNumber = 4`, Android `versionCode` 4.
- **Tests:** new `test/biometric_test.dart` with 13 tests — 6 `BiometricService` channel tests (mocked MethodChannel: status/reason mapping + platform errors, isEnrolled/offer defaults + missing plugin, enable/unlock/disable arguments, CANCELLED/INVALIDATED mapping) and 7 `UnlockScreen` widgets tests (biometric button unlocks via returned password, auto-prompt on open, hidden when not enrolled/unavailable, cancel stays quiet, invalidated fallback, stale-password cleanup then password unlock, enrollment offered/enabled, declined/dismissed, cancelled enrollment). `test/biometric_test.dart` required small test hooks on `UnlockScreen` (`biometricService`, `autoPromptBiometrics`, `syncConflictScanner`); production behavior defaults unchanged (Windows never shows biometric UI). `flutter analyze` clean; `flutter test`: **51 passed**. Worker tests unchanged (16 unit + 177 e2e).

### Artifacts (beta 4) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.0-beta.4-windows-x64.zip` | 15,792,027 | `47b37d0eb96b640e0f2de585e1ced4a994c69c0161a91486fd8617ebdb830d78` |
| `PixlGuard-0.1.0-beta.4-android.apk` | 72,577,892 | `3aed141003867c4700432fde38dcb711f373b24d38e18b941be32d880418ae38` |
| `SHA256SUMS.txt` | 208 | `f9aa10b5c56a588ca668a88c4f0807e11fb086affe03a1b6487fcb94f7662c16` |

- `apksigner verify --print-certs`: **Verifies**, APK Signature Scheme v2 **true**, signer certificate SHA-256 `349303c4…8f21` (same permanent release key). `aapt2` badging: `versionCode='4'`, `versionName='0.1.0'`. Permissions: `INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`. Windows EXE `FileVersion=0.1.0+4`.
- GitHub prerelease **v0.1.0-beta.4** (“PixlGuard 0.1.0 beta 4 — biometric unlock (Android)”) published with the three assets; API digests match local hashes. Beta 3/2/1 remain available.

### In-app update manifest, website & docs

- `wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST` updated to `version_code: 4`, `build_label: "0.1.0 beta 4"`, `apk_url` = beta 4 APK, `sha256: 3aed1410…`, `size_bytes: 72577892`, release-notes URL beta 4. Beta 3 installations are offered beta 4 in **Settings → Updates**; beta 4 is the first release delivered through the in-app updater.
- Website deployed as version **`7306d870-95eb-4d3f-b340-4e1388878e66`**: `index.html` beta 4 download cards/sizes/hashes/links, platform footers, audit box (build 4, 52 Rust / 51 Flutter / 16 worker tests), Android platform bullet for optional fingerprint/face unlock, FAQ “Does PixlGuard support fingerprint or face unlock?”, updated “How do I update PixlGuard?”; `security.html` stamp `v0.1.0-beta.4`, Android-specifics biometric bullet (replacing “password only”), status section (51 Flutter tests, versionCode 4, USE_BIOMETRIC, outstanding list includes on-device biometric scan), “Not included” now lists Windows Hello instead of Android biometrics.
- Live checks: `GET /api/updates/android` → `version_code: 4`, `build_label: "0.1.0 beta 4"`, `sha256: 3aed1410…`, `size_bytes: 72577892`; `GET /api/status` unchanged (`payment_configured: true`, `sales_open: false`); beta 4 ZIP/APK/SHA256SUMS URLs → `200` with sizes 15,792,027 / 72,577,892 / 208; homepage contains beta 4 links + both new hashes, zero beta.3 references, biometric FAQ; `/security` shows `v0.1.0-beta.4`, “51 Flutter tests” and the biometric section; headless Chrome on `/` reported no console errors.
- Docs updated: README, `docs/user-guide.md` §12 Biometric unlock + Android notes, `docs/threat-model.md` §12 Biometric unlock + assets, `docs/security-review.md` F13 + open item 3, `docs/development.md` build/version + biometric notes, `docs/verification.md` this section; public repo README/CHANGELOG synced.

### Android emulator QA & limitations

- The debug APK built with the biometric dependency/Kotlin changes, installed on the Android 15 (API 35) emulator and launched under `FlutterFragmentActivity` successfully (Welcome screen rendered; screenshot reviewed).
- **Biometric scan not exercised on the emulator:** the test AVD was given `hw.fingerprint=yes`, a PIN was set with `locksettings set-pin 1234`, and `android.settings.FINGERPRINT_ENROLL` opened the PIN-confirmation screen, but the emulator then became unstable/crashed (black screen, lost from `adb`) before fingerprint enrollment could complete. The PIN was cleared and the emulator restarted successfully, but enrollment was not retried; the app was uninstalled and the emulator shut down.
- Consequently, the native Keystore key creation + `BiometricPrompt` encrypt/decrypt path is compiled and wired but has **not** been exercised with a real/biometric-emulated scan yet; the Dart flow, error handling and UI are covered by the 13 tests. On-device verification (enroll → enable → lock → biometric unlock → disable; password-change invalidation; biometric-enrollment invalidation) is the next QA step on a physical Android device, alongside the real in-place beta 3 → beta 4 in-app update.
- Windows has no biometric unlock; no independent audit yet; sales remain closed; app-side license entry still pending.

## 14. Pixel brand / 0.1.1 beta pass (2026-12-29)

### Brand assets

- **Source:** the supplied pixel-art PixlGuard logo reference. The auto-traced SVG supplied with it had rough, partly fused edges, so the logo was rebuilt as a crisp pixel-grid vector (301 × 56 cells, 3 px cells): black slab **“Pixl”** (`#16191D`) with a smooth keyhole cut into the P and a square i-dot, followed by navy italic **“Guard”** (`#1A3459`), transparent background, tight crop (`viewBox 0 0 915 180`). Reversed cut for dark ink surfaces: paper (`#F5EFE3`) + light blue (`#8FB4E8`). Monogram: the keyhole-P on an ink tile (`#16191D`) with a paper P.
- **Assets:** `apps/pixlguard_flutter/assets/brand/` — `pixlguard-wordmark.svg`, `pixlguard-wordmark-reversed.svg`, `pixlguard-p.svg`, `pixlguard-mark.svg`, `pixlguard-wordmark.png`, `pixlguard-wordmark-reversed.png`, `pixlguard-app-icon.png` (512 px). Android launcher mipmaps (`mipmap-mdpi`…`xxxhdpi/ic_launcher.png`) and `windows/runner/resources/app_icon.ico` (16–256 px) regenerated from the monogram. Website: `pixlguard-wordmark.svg`, `pixlguard-wordmark-reversed.svg`, `pixlguard-mark.svg`, `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `favicon-64.png`, `og.png` (regenerated 1200×630 social card).
- **App:** `lib/core/widgets/brand_mark.dart` — `BrandMark` renders the monogram PNG (ink tile + paper P) at the same sizes as before; `BrandLockup` renders the wordmark PNG (primary on paper themes, reversed on dark/ink surfaces) with the optional tagline. Used by Welcome, Home gate, Unlock, app bars, Explorer spine, Vault details, Dashboard hero and Settings → About. No Rust, vault-format, updater or network changes.
- **Website:** header/footer brand on `index.html`, `security.html`, `license.html` and `404.html` uses the wordmark SVG; the app mockup uses the reversed wordmark; the hero seal and inline icon marks use the new monogram `favicon.svg`; `og.png` regenerated.
- **Version scheme:** from 0.1.1 releases increment the display version (`0.1.1` → `0.1.2` …) while keeping the “beta” label during the public beta; the build number (`versionCode`) keeps counting independently (`0.1.1` = build 5). `pubspec.yaml` `0.1.1+5`, `AppInfo.versionName = '0.1.1'`, `AppInfo.buildNumber = 5`.

### Tests

- `flutter analyze` clean; `flutter test`: **51 passed** (same suites; brand widgets render the new assets).
- Worker: `npm test` → **16 passed** (manifest validation unchanged).

### Artifacts (0.1.1 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.1-android.apk` | 72,910,630 | `d732ac31fc42b8ba2ec30ce850d260bd16b4df9d91f67055e89e398554e041f0` |
| `PixlGuard-0.1.1-windows-x64.zip` | 15,811,144 | `5908697561b306fdd3278b2c7197bcc0be58b11eb8062d7fafa1e8ce44388b43` |
| `SHA256SUMS.txt` | 192 | `7f1ffbf47ec79d282ad37b8a28dbd5e75c486a2c40816cfbe61fc588ad2130b7` |

- `apksigner verify --print-certs`: **Verifies**, signer certificate SHA-256 `349303c4…8f21` (same permanent release key). `aapt2 dump badging`: `versionCode='5'`, `versionName='0.1.1'`, `minSdkVersion 26`, `targetSdkVersion 36`. Permissions unchanged: `INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`.
- Windows EXE `FileVersion = ProductVersion = 0.1.1+5`; portable folder zipped as `PixlGuard-0.1.1-windows-x64.zip` with the top-level `PixlGuard-0.1.1-windows-x64/` folder.
- GitHub prerelease **v0.1.1** — “PixlGuard 0.1.1 beta — new pixel logo” — published with the three assets; asset sizes match the local package.

### In-app update manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 5`, `version_name: "0.1.1"`, `build_label: "0.1.1 beta"`, `apk_url` = beta 0.1.1 APK, `sha256: d732ac31…`, `size_bytes: 72910630`, `released_at: "2026-12-29"`, `release_notes_url` = `…/releases/tag/v0.1.1`. Beta 4 (build 4) installations are offered “0.1.1 beta · build 5”.
- Website deployed as version **`dfe44817-030e-4dd0-95ef-521f6699e20f`**. `index.html`: 0.1.1 beta wording, download cards (`PixlGuard-0.1.1-…`, 15.8 MB / 72.9 MB, new SHA-256s), platform footers, audit box (build 5), release-notes/checksums links, update FAQ, footer; `security.html`: stamp `v0.1.1`, version paragraph, “Windows + Android 0.1.1 beta”, `versionCode` 5, new brand note, “Not included in 0.1.1 beta”, footer; `license.html` footer.
- Live checks: `GET /api/updates/android` → `version_code: 5`, `version_name: "0.1.1"`, `build_label: "0.1.1 beta"`, `sha256: d732ac31…`, `size_bytes: 72910630`; `GET /api/status` unchanged (`payment_configured: true`, `sales_open: false`); beta 0.1.1 APK/ZIP/SHA256SUMS URLs return `200` with sizes 72,910,630 / 15,811,144 / 192; homepage contains `/pixlguard-wordmark.svg`, `/pixlguard-wordmark-reversed.svg`, `v0.1.1`, both new hashes, no `beta.4` text and no placeholders; `/security` shows `v0.1.1`, `build 5`, `versionCode` 5 and the wordmark; `/license` uses the wordmark and 0.1.1 footer; static brand assets return `200`; headless Chrome on `/` and `/security` reported no console errors; desktop screenshots of the header and hero show the new wordmark and keyhole-P seal.
- Docs updated: `README.md`, `docs/development.md`, `docs/updates.md` (new 0.1.x release checklist + 0.1.1 verification record), `docs/verification.md` this section, `website/README.md`; public repo README, CHANGELOG, docs and website synced.

### Limitations

- No new emulator or physical-device pass was run for this brand-only build. The logo/icon/monogram were verified through rendered previews, the live website (headless Chrome screenshots), Flutter tests/analyze, the release builds and the signed APK manifest.
- Pending on a physical Android device, as recorded in §13: an on-device biometric scan and a real in-place beta 3/4 → 0.1.1 update.
- No independent audit yet; sales remain closed (`SALES_OPEN=false`); Windows build remains unsigned; app-side license entry still not implemented.

## 15. 0.1.2 beta pass — QuillSeal naming & mobile vault-deletion shortcuts (2026-12-29)

### Changes

- **QuillSeal naming:** the encryption-suite display name is now simply **QuillSeal** everywhere (the former numeric suffix was dropped): `apps/pixlguard_flutter/lib/core/brand/quillseal.dart` (`QuillSeal.name = 'QuillSeal'` and doc comment), every app screen using the constants (Dashboard, Explorer status bar, Create vault, Security & integrity, Settings → About), website `index.html` / `security.html`, README, `docs/*.md`, `website/README.md`, and the public repository README, CHANGELOG and docs. Checked: no suffixed variants remain in app, website or doc sources. No cryptographic, format (`pixlguard-vault` v1), suite-ID, file-extension or Rust change — `QuillSeal` is the same Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction.
- **Vault-deletion discoverability (Android and small windows):**
  - `lib/features/explorer/explorer_widgets.dart` — `_ExplorerTopBar` gained `onDetails`; the dense top bar (width < 860 px, which covers phones and small windows where the sidebar is hidden) now shows a **shield** icon button (tooltip **Security & integrity**) next to the lock button. The 860–1020 px layout without the sidebar also shows it after Refresh. Wide windows keep the existing **02 Security & integrity** sidebar item.
  - `lib/features/dashboard/dashboard_screen.dart` — the vault card ⋯ menu now lists **Rename vault**, **Security & integrity** (renamed from “Details & security”) and a danger-styled **Delete vault…** item. **Delete vault…** pushes `/vault/:id/details?delete=1`.
  - `lib/app/router.dart` — passes `openDeleteOnOpen` (`?delete=1`) to `VaultDetailsScreen` and `UnlockScreen`.
  - `lib/features/vaults/vault_details_screen.dart` — when `openDeleteOnOpen` is set, the typed delete confirmation is opened once after the vault is unlocked and the details screen builds (`_deleteRequestHandled` guard, post-frame callback); the locked notice forwards `&delete=1` to the Unlock screen.
  - `lib/features/vaults/unlock_screen.dart` — after unlocking with `next=details`, `?delete=1` is preserved in the redirect so the confirmation opens on arrival. `openDeleteOnOpen` defaults to `false`, so existing flows and tests are unchanged.
  - The delete dialog itself is unchanged (type the vault alias to enable **Delete vault forever**); deletion still locks the vault, deletes the encrypted folder and library entry, removes the biometric enrollment, and is disabled in the post-beta read-only mode.
- **Version:** `pubspec.yaml` `0.1.2+6`, `AppInfo.versionName = '0.1.2'`, `AppInfo.buildNumber = 6`, Android `versionCode` 6.

### Tests

- `flutter analyze`: **No issues found**.
- `flutter test`: **51 passed** (the existing suites cover UnlockScreen and app screens; no new automated tests target the new menu items specifically).
- Worker: `npm test` → **16 passed**.

### Artifacts (0.1.2 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.2-android.apk` | 72,910,630 | `9ddcb54d570ba37cf02ce07fe21683b58a13435f3704fe31f8265de21b8d3949` |
| `PixlGuard-0.1.2-windows-x64.zip` | 15,812,530 | `246d771142763100bd846de36ed2562020d152299eb3a266332971eeb0cbc557` |
| `SHA256SUMS.txt` | 192 | `eab7d29b05694fa3b961797ca0a5a2576fefb362cdaf8edc084ef37a48b131d9` |

- `aapt2 dump badging`: `versionCode='6'`, `versionName='0.1.2'`, `minSdkVersion 26`, `targetSdkVersion 36`; `apksigner verify --print-certs`: verifies with the permanent release certificate SHA-256 `349303c4…8f21`; permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`).
- Windows EXE `FileVersion = ProductVersion = 0.1.2+6`; portable folder zipped as `PixlGuard-0.1.2-windows-x64.zip` with the top-level `PixlGuard-0.1.2-windows-x64/` folder.
- GitHub prerelease **v0.1.2** — “PixlGuard 0.1.2 beta — QuillSeal naming and easier vault deletion” — published with the three assets; asset sizes match the local package.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 6`, `version_name: "0.1.2"`, `build_label: "0.1.2 beta"`, `apk_url` = 0.1.2 APK, `sha256: 9ddcb54d…`, `size_bytes: 72910630`, `released_at: "2026-12-29"`, `release_notes_url` = `…/releases/tag/v0.1.2`.
- Website deployed as version **`30cf38e8-7242-4f85-ae3a-1ab169a35531`**. `index.html`: 0.1.2 beta wording, download cards (`PixlGuard-0.1.2-…`, 15.8 MB / 72.9 MB, new SHA-256s), platform footers, audit box (build 6), release-notes/checksums links, update FAQ, footer, new bullet for 0.1.2 in the Android download note; `security.html`: stamp `v0.1.2`, version paragraph (build 6), “Windows + Android 0.1.2 beta”, `versionCode` 6, QuillSeal naming and deletion-shortcut note, “Not included in 0.1.2 beta”, footer; `license.html` footer.
- Live checks: `GET /api/updates/android` → `version_code: 6`, `version_name: "0.1.2"`, `build_label: "0.1.2 beta"`, `sha256: 9ddcb54d…`, `size_bytes: 72910630`; `/api/status` unchanged (`payment_configured: true`, `sales_open: false`); 0.1.2 APK/ZIP/SHA256SUMS URLs return `200` with sizes 72,910,630 / 15,812,530 / 192; homepage and `/security` contain `0.1.2 beta`, the new hashes and `QuillSeal`, with no suffixed suite name, no `v0.1.1` and no placeholders; `/license` footer shows 0.1.2.
- Docs updated: `README.md` (0.1.2 feature bullet, QuillSeal note, current prerelease), `docs/quillseal.md` (name spelled **QuillSeal**, no numeric suffix; 0.1.2 history note), `docs/user-guide.md` (new ways to open Security & integrity and the vault-card Delete vault… shortcut), `docs/development.md` (0.1.2+6), `docs/updates.md` (this record), `docs/verification.md` this section; public repo README, CHANGELOG, docs and website synced.

### Limitations

- No emulator or physical-device click-through was run for the new menu shortcuts in this pass; they are covered by `flutter analyze`, the 51-test suite (existing UnlockScreen/app tests) and code inspection. The real in-place 0.1.1 → 0.1.2 update and the on-device biometric scan remain pending on a physical Android device as recorded in §13.
- No independent audit yet; sales remain closed (`SALES_OPEN=false`); Windows build remains unsigned; app-side license entry still not implemented.

## 16. Built-in cloud accounts / 0.1.3 beta pass (2026-12-29)

### Implemented

- **Providers:** Dropbox (app folder `Apps/PixlGuard`), Google Drive (`My Drive/PixlGuard`, `drive.file` scope) and OneDrive (`Apps/PixlGuard`, `Files.ReadWrite.AppFolder`) in `lib/core/cloud/providers/` over a small `dart:io` HTTP wrapper. Only encrypted vault files are uploaded (whitelist: `vault.pxl`, `state/root.pxr`, `nodes/<32 hex>.pxd`, `objects/<32 hex>.pxf`).
- **OAuth:** Authorization Code + PKCE (S256, random state) with system browser and loopback redirect `http://localhost:53682/oauth/callback`; loopback `HttpServer` bound to `127.0.0.1`/`::1`, callback path only, 5-minute timeout, closed in `finally`. Token exchange/refresh via form POST; no client secret. Client IDs are entered in **Settings → Cloud accounts** (stored in SQLite settings) or compiled via `--dart-define=PIXLGUARD_*_CLIENT_ID`.
- **Accounts state:** `lib/core/cloud/cloud_accounts.dart` — connected-account metadata in SQLite settings (`cloud_accounts`), token JSON in the platform secure store; `withAccount` refreshes proactively and once on 401/403, marks `Reauth needed` on failure; disconnect deletes tokens, unlinks vaults for that provider and leaves remote files.
- **Token storage:** Android — AES-256-GCM under non-biometric Android Keystore key `pixlguard_cloud_v1`, ciphertext in app-private SharedPreferences `pixlguard_cloud_secrets`, via native channel `com.infinitepixelworks.pixlguard/cloud` (`storeSecret`/`loadSecret`/`deleteSecret`/`openUrl`) added to `MainActivity.kt`. Windows — DPAPI (`CryptProtectData`/`CryptUnprotectData`) through `dart:ffi`, files under `<app support>/cloud_secrets/*.dpapi`. New direct dependencies: `crypto` 3.0.8 (PKCE) and `ffi` 2.2.0.
- **Vault linking & sync:** DB v3 adds `cloud_provider`, `cloud_account_id`, `cloud_remote_folder`; `VaultRecord` / repository / notifier manage the link. `lib/features/vaults/cloud_account_sync.dart`: link (creates `<alias>.pixlguard` and uploads), upload (locks vault, creates subfolders, uploads nodes/objects/`vault.pxl`, commits `state/root.pxr` last, removes obsolete whitelisted remote files; skips immutable files with matching size), restore (locks, lists, whitelists, streams to staging, Rust `inspectVault` + vault-ID match, swap with rollback), unlink. Uses the existing progress/cancel transfer dialog.
- **UI:** new `CloudAccountsScreen` at `/settings/cloud` (provider cards with status, client-ID field, setup hints, copyable redirect URI, Connect/Reconnect, Disconnect, Link this vault; vault panel with Upload/Restore/Unlink). Settings gets a **Cloud accounts** section (index 03; Updates 04, About 05 when present). Security & integrity gets a **Cloud sync** card on both platforms (index 05 on Android, 04 on Windows; Integrity renumbered to 06/05).
- **Docs:** new `docs/cloud-accounts.md` covering provider setup, redirect URI, scopes, flow, storage, limits and the code map.

### Tests

- `flutter analyze`: **No issues found**.
- `flutter test`: **60 passed** (51 prior + 9 new in `test/cloud_test.dart`): PKCE S256 derivation; authorize URLs/scopes for Dropbox/Google/OneDrive; token response parsing, refresh-token fallback and error handling; loopback callback server returning code/state; safe account folder names; remote-path traversal rejection; encrypted-file whitelist; account JSON/client-ID lookup; and a Windows DPAPI write/read/delete round-trip (ciphertext file does not contain the token).
- Worker: `npm test` → **16 passed** (unchanged).
- **Not tested against live providers:** no OAuth client IDs/accounts were configured, so real browser sign-in, token refresh, provider API calls, upload, download and restore were not exercised. Provider HTTP logic was only compiled/analyzed; treat it as the first thing to verify with throwaway vaults and test accounts.

### Artifacts (0.1.3 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.3-android.apk` | 73,648,574 | `8ca95cb4edf37bc0770d5eb581674b642ae82d2edb5a624da0c5c9ba096117ab` |
| `PixlGuard-0.1.3-windows-x64.zip` | 16,043,259 | `e2b9824a4200de018f0081bd9b4ef72dcf69f27cffed6caaa4d6f83e7f08e489` |
| `SHA256SUMS.txt` | 192 | `a5abbc12adec62bde2dee4088ceea11a897ed4e920b4eaf2bad27eacbf3a9c32` |

- Android: `flutter build apk --release` succeeded (70.2 MB reported by Flutter; 73,648,574 bytes); `aapt2`: `versionCode='7'`, `versionName='0.1.3'`, `minSdkVersion 26`, `targetSdkVersion 36`; `apksigner` verifies with permanent certificate SHA-256 `349303c4…8f21`; permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`). The `INTERNET` manifest comment now documents optional cloud accounts.
- Windows: `flutter build windows --release` succeeded; `pixlguard.exe` `FileVersion = ProductVersion = 0.1.3+7`; portable folder zipped as `PixlGuard-0.1.3-windows-x64.zip` with top-level `PixlGuard-0.1.3-windows-x64/`.
- GitHub prerelease **v0.1.3** — “PixlGuard 0.1.3 beta — built-in cloud accounts (Dropbox, Google Drive, OneDrive)” — published with the three assets; asset sizes match the local package.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 7`, `version_name: "0.1.3"`, `build_label: "0.1.3 beta"`, `apk_url` = 0.1.3 APK, `sha256: 8ca95cb4…`, `size_bytes: 73648574`, `released_at: "2026-12-29"`, `release_notes_url` = `…/releases/tag/v0.1.3`. (The first deploy of the pass served the previous build 6 manifest for a short period; a second deploy fixed it.)
- Website deployed as version **`9cd1b7a7-104b-42b9-bfb8-56ffc63c8d0c`**. `index.html`: 0.1.3 beta wording across audit box/footers/download cards, download cards for `PixlGuard-0.1.3-…` (16.0 MB / 73.6 MB, new SHA-256s), platform footers, release-notes/checksums links, update FAQ, Android bullet for built-in Cloud accounts, cloud wording on hero/meta/“no cloud” copy, download note (0.1.3 cloud accounts), FAQ “Can I use PixlGuard with Dropbox / Google Drive / OneDrive?” rewritten for built-in accounts + SAF + `.pxbackup`, footer. `security.html`: stamp `v0.1.3`, version paragraph (build 7), “Windows + Android 0.1.3 beta”, `versionCode` 7, tests 60 Flutter, network-surface and cloud-mirror bullets updated, cloud OAuth/DPAPI test notes, “Not included in 0.1.3 beta” adds pCloud/WebDAV/S3, background auto-sync/multi-account and live provider verification; `license.html` footer.
- Live checks (after second deploy): `GET /api/updates/android` → `version_code: 7`, `version_name: "0.1.3"`, `build_label: "0.1.3 beta"`, `sha256: 8ca95cb4…`, `size_bytes: 73648574`; 0.1.3 APK/ZIP/SHA256SUMS return `200` with sizes 73,648,574 / 16,043,259 / 192; homepage contains `0.1.3 beta`, both new hashes, built-in cloud-account copy and no placeholders; `/security` shows `0.1.3 beta`, `build 7`, `versionCode` 7 and `60 Flutter tests`; `/license` footer shows 0.1.3.
- Docs updated: `README.md` (cloud-accounts feature bullet, limits, current prerelease), `docs/development.md` (0.1.3+7, cloud code map), `docs/user-guide.md` (post-expiry list + “Built-in cloud accounts” subsection), `docs/threat-model.md` (§2 assets + new §13), `docs/security-review.md` (F14 + open item 4, subsequent renumbered), `docs/cloud-accounts.md` (new), `docs/updates.md` (this record), `docs/verification.md` this section; public repo README, CHANGELOG, docs and website synced.

### Limitations

- **Live OAuth/transfers unverified:** no Dropbox/Google/OneDrive developer apps were created for this pass. Browser PKCE sign-in, token refresh, provider list/upload/download/delete calls and end-to-end link/upload/restore need a real-account test on Windows and Android before being relied on. Unit tests cover PKCE/URLs/token parsing/loopback callback/paths/whitelist/DPAPI but not provider HTTP requests.
- **Manual, single-writer sync:** no background/automatic upload, no merge; restore replaces the local vault with the remote mirror after validation.
- **Not implemented:** pCloud, WebDAV, S3; multiple accounts per provider; custom remote folder selection (each provider uses its PixlGuard app folder / `My Drive/PixlGuard`).
- No emulator or physical-device click-through was run for the new Settings/Cloud sync screens in this pass; layouts compile and `flutter analyze`/tests pass, and the narrow Settings update test still passes with the added Cloud accounts section.
- No independent audit yet; sales remain closed (`SALES_OPEN=false`); Windows build remains unsigned; app-side license entry still not implemented.

## 17. Cloud account setup guide / 0.1.4 beta pass (2026-12-29)

### Changes

- **In-app setup guide (Cloud accounts screen, `lib/features/cloud/cloud_accounts_screen.dart`):**
  - New **“How to connect — 3 steps”** card at the top of Settings → Cloud accounts (create a free provider developer app, paste its public client ID and add the redirect URI, sign in through the browser; client ID is not a password and no client secret is needed). Notes that older versions reach the same place via Security & integrity → Cloud sync → Choose cloud account….
  - Per-provider **Setup steps** (`_SetupStepsPanel`): numbered steps from `CloudProviderMeta.setupSteps` with the real redirect URI substituted, a copyable redirect URI box, and **Open console** buttons (`CloudProviderMeta.consoleLabel/consoleUrl`, opened via the existing `openCloudBrowser` platform helper). Steps are shown by default on any provider card that has no client ID/account yet; otherwise a “Setup steps for <provider>” button expands them. The “Hide setup steps” button appears once a client ID or account exists.
  - Client ID helper text reworded; compact hint replaced by the setup panel. No changes to OAuth scopes, token storage, provider HTTP clients, upload/restore logic or Rust.
  - Vault **Cloud sync** card (`vault_details_screen.dart`) points to the next screen's 3-step setup guide when no account is linked.
- **Website (`website/public/index.html`, `styles.css`):** new **How to connect your cloud** section (`#cloud-setup`) between Platforms and Download: three-step overview, copyable redirect URI (`http://localhost:53682/oauth/callback`), three provider cards with numbered steps/permissions/console links, where files go, the live-verification caveat and a link to `docs/cloud-accounts.md`. Linked from the header nav (**Cloud**), footer (**Cloud setup**) and the cloud FAQ answer, which now spells out the one-time client ID + points to the guide. `.cloud-guide`/`.cloud-step*` styles added with a single-column mobile layout.
- **Docs:** `docs/cloud-accounts.md` gains a **Quick start (0.1.4+)** section; `docs/user-guide.md` Security & integrity list mentions Cloud sync and points to the guide; `docs/development.md` version metadata `0.1.4+8` and setup-guide code map; README updated.
- **Version:** `pubspec.yaml` `0.1.4+8`, `AppInfo.versionName = '0.1.4'`, `AppInfo.buildNumber = 8`, Android `versionCode` 8.

### Tests

- `flutter analyze`: **No issues found**.
- `flutter test`: **60 passed** (same suites; no new tests in this pass — UI copy/guide changes only).
- Worker: `npm test` → **16 passed** (unchanged).

### Artifacts (0.1.4 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.4-android.apk` | 73,665,210 | `dedef6dd6560b4fd0f03a320090c5f485fd0a3969f35441dc7d4c7f287ff36e5` |
| `PixlGuard-0.1.4-windows-x64.zip` | 16,051,181 | `a504fa1697273913b21dd4af91039a1086abebc65a32a7e148c6df555a1f3d58` |
| `SHA256SUMS.txt` | 192 | `289039a1381029b0ec0a1b22b5058a7bf5bd75f3f0b28b96a0287c07882062b3` |

- Android: `aapt2` `versionCode='8'`, `versionName='0.1.4'`; `apksigner` verifies with permanent certificate SHA-256 `349303c4…8f21`; permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`).
- Windows: `pixlguard.exe` `FileVersion = ProductVersion = 0.1.4+8`; portable folder zipped as `PixlGuard-0.1.4-windows-x64.zip`.
- GitHub prerelease **v0.1.4** — “PixlGuard 0.1.4 beta — easy-to-find cloud account instructions” — published with the three assets.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 8`, `version_name: "0.1.4"`, `build_label: "0.1.4 beta"`, `apk_url` = 0.1.4 APK, `sha256: dedef6dd…`, `size_bytes: 73665210`.
- Website deployed as version **`5633edd1-942e-40ed-9a91-25d0eb32aba1`**; 0.1.4 wording/download cards/hashes/links, new Cloud setup nav/footer links and `#cloud-setup` section with provider cards and copy button; security dossier updated to v0.1.4 / build 8 / versionCode 8 with a pointer to the in-app setup guide; license footer 0.1.4.
- Live checks: manifest → `version_code: 8`, `build_label: "0.1.4 beta"`, `sha256: dedef6dd…`, `size_bytes: 73665210`; 0.1.4 APK/ZIP/SHA256SUMS URLs → `200` with matching sizes; homepage contains `0.1.4 beta`, both new hashes, `id="cloud-setup"`, the redirect URI and provider setup steps, and no placeholders; `/security` shows `0.1.4 beta`, `build 8`, `versionCode` 8 and the setup-guide note; headless Chrome rendered the new section without console errors (screenshot reviewed).
- Docs updated: README (0.1.4 notes), `docs/cloud-accounts.md` Quick start, `docs/user-guide.md`, `docs/development.md`, `docs/updates.md` (0.1.4 record), `docs/verification.md` this section; public repo README, CHANGELOG, docs and website synced.

### Limitations

- Cloud setup still requires your own OAuth developer app client ID per provider in this beta; the built-in one-tap client IDs are not included. **Live** OAuth sign-in/transfers against real Dropbox, Google Drive and OneDrive accounts remain unverified (see §16).
- No emulator or physical-device click-through was run for the new setup-guide UI in this pass; `flutter analyze` and the 60-test suite pass, including the narrow Android Settings render test, and the website section was checked in headless Chrome.
- No independent audit yet; sales remain closed; Windows build remains unsigned.

## 18. Android Security & integrity cleanup / 0.1.5 beta pass (2026-12-29)

### Changes

- **Removed the duplicate Android Cloud sync card (old section 05).** `vault_details_screen.dart` no longer renders `_CloudAccountSyncCard` in the Android branch. Built-in cloud accounts now live inside **Cloud & backup (section 04)** via a new `_CloudAccountSyncContent` block at the top of `_BackupCard`, followed by the existing **Android folder link (SAF)** block (`Link cloud folder…`, Upload/Restore/Unlink) and the **single-file encrypted backup (.pxbackup)** block. Android section numbering is now 01 Information, 02 Password, 03 Biometric unlock, 04 Cloud & backup, 05 Integrity (Integrity index back from 06 to 05).
- **Clearer account buttons:** inside the built-in-accounts block the actions are labelled **Upload to account** / **Restore from account** to distinguish them from the folder-link **Upload encrypted copy** / **Restore from cloud** buttons in the same card. Unlink and Cloud accounts remain; the linked-account panel and mismatch warning are unchanged in content.
- **Windows unchanged:** `_CloudAccountSyncCard` still wraps `_CloudAccountSyncContent` as section 04 **Cloud sync** (Windows has no Android folder-link block); `_IntegrityCard` index is 05 on both platforms.
- Copy updates: `_BackupCard` description and read-only banner now mention cloud accounts and folder links together; setup guidance from 0.1.4 is unchanged. No OAuth, token, sync engine, Rust or vault-format changes.
- **Tests:** `test/update_test.dart` fake “next build” bumped from 9 to 10 (version_code, label and expected text) so update-card tests still represent an offered update after `AppInfo.buildNumber` became 9. Version `0.1.5+9`, Android `versionCode` 9.

### Tests

- `flutter analyze`: **No issues found**.
- `flutter test`: **60 passed**.
- Worker: `npm test` → **16 passed** (unchanged).

### Artifacts (0.1.5 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.5-android.apk` | 73,665,046 | `3eee6001fa86f372ae23e62aa4802a31a1461131d200cb4d6e40cadac665ff47` |
| `PixlGuard-0.1.5-windows-x64.zip` | 16,052,334 | `a4ac816e9cca0597aff478ecc68cac197a7de0d4e98aa843238c94eaee55f5cc` |
| `SHA256SUMS.txt` | 192 | `2f2249a2ca3ff0663ad284f0a208675b2566142f63477676c87a760a2a51c909` |

- Android: `versionCode='9'`, `versionName='0.1.5'`; `apksigner` verifies with the permanent certificate `349303c4…8f21`; permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`).
- Windows: `pixlguard.exe` `FileVersion = ProductVersion = 0.1.5+9`.
- GitHub prerelease **v0.1.5** — “PixlGuard 0.1.5 beta — Android Security & integrity cleanup” — published with the three assets.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 9`, `version_name: "0.1.5"`, `build_label: "0.1.5 beta"`, `apk_url` = 0.1.5 APK, `sha256: 3eee6001fa86f372ae23e62aa4802a31a1461131d200cb4d6e40cadac665ff47`, `size_bytes: 73,665,046`.
- Website deployed as version **`25a67a7b-1aaf-40af-a6d6-292e722ea10b`**: 0.1.5 wording/download cards/hashes/links, download-note entry for 0.1.5 (Android Cloud sync merged into Cloud & backup, section 05 removed, Integrity back to 05), security dossier updated to v0.1.5 / build 9 / versionCode 9 with the merge note, Cloud setup section and FAQ now name **Cloud & backup (Android) / Cloud sync (Windows)**, license footer 0.1.5.
- Live checks: manifest → `version_code: 9`, `build_label: "0.1.5 beta"`, `sha256: 3eee6001fa86f372ae23e62aa4802a31a1461131d200cb4d6e40cadac665ff47`, `size_bytes: 73,665,046`; 0.1.5 APK/ZIP/SHA256SUMS URLs → `200` with matching sizes; homepage contains `0.1.5 beta`, both new hashes, no placeholders; `/security` shows `0.1.5 beta`, `build 9`, `versionCode` 9; `/license` footer shows 0.1.5.
- Docs updated: README, `docs/user-guide.md` (section 5 bullet + section 8 routes per platform), `docs/cloud-accounts.md` (Quick start routes + code-map note), `docs/development.md` (0.1.5+9 and shared-widget note), `docs/updates.md` (0.1.5 record), `docs/verification.md` this section; public repo README, CHANGELOG, docs and website synced.

### Limitations

- No emulator or physical-device click-through of the reworked Android Cloud & backup card was run in this pass; `flutter analyze` and the 60-test suite pass (including narrow Android Settings render test), and the code paths are shared with the previously tested account/folder sync functions.
- Live OAuth/transfers against real Dropbox/Google Drive/OneDrive accounts remain unverified (§16); no independent audit yet; sales closed; Windows build unsigned.

## 19. Dropbox sync fix / 0.1.6 beta pass (2026-12-29)

### Problem reported

Same-device Android flow: add a file to a vault → **Upload to account** to Dropbox → **Restore from account** → the new file was missing from the vault although an encrypted file existed in the Dropbox folder.

### Root cause and fixes

- **Missing Dropbox OAuth scope:** `/2/files/list_folder` and `/2/files/get_metadata` require **`files.metadata.read`** (Dropbox API docs). `cloud_oauth.dart` requested only `account_info.read`, `files.content.read` and `files.content.write`, so Dropbox could create folders (scope `files.content.write`) but listing the mirror failed or could not see the latest state. The OAuth request now includes `files.metadata.read`. Existing Dropbox connections carry old tokens and must **enable `files.metadata.read` in the Dropbox App Console and tap Reconnect**. The in-app setup steps/hints (`cloud_models.dart`), website Cloud setup card, `docs/cloud-accounts.md` and `docs/security-review.md` F14 now list all four permissions.
- **Clearer permission errors:** `throwCloudHttpError` detects `missing_scope` on 403 and returns a message naming the Dropbox permissions and telling the user to reconnect in Settings → Cloud accounts (403 already sets `needsReauth`, so the account shows **Reconnect needed**).
- **Post-upload verification (all providers):** after uploading nodes/objects/`vault.pxl` and committing `state/root.pxr` last (and deleting obsolete files), `uploadVaultToCloudAccount` now re-lists the vault folder and checks:
  1. every local encrypted file exists remotely with the expected size;
  2. no obsolete whitelisted remote files remain; and
  3. a freshly downloaded remote `state/root.pxr` is byte-for-byte identical (size + SHA-256) to the local committed root.
  It retries the verification once after 800 ms for briefly inconsistent providers. If verification still fails, the upload is reported as failed (`UPLOAD_VERIFY_FAILED`) and the local vault is unchanged — a stale/partial mirror can no longer be presented as a successful upload.
- No changes to the restore swap logic, vault format, Rust core, token storage or Google Drive/OneDrive code.
- **Clarification:** a normal file copied directly into the PixlGuard folder in Dropbox (via the Dropbox app/website) is not a supported input; the mirror accepts only encrypted vault files, and restore ignores non-vault files by design.

### Verification

- `flutter analyze`: **No issues found**; `flutter test`: **60 passed** (cloud unit test now also asserts the Dropbox authorize URL requests `files.metadata.read`). Temp probe tests were removed after use.
- **Local end-to-end probe (real Rust engine + simulated remote):** created a vault, imported `hello.txt`, uploaded the collected encrypted files, unlocked → imported `second.txt` → locked, uploaded the delta, restored the first snapshot (listed only `hello.txt`), then restored the second snapshot (listed `hello.txt, second.txt`); `inspectVault` returned the matching vault id and the physical node/object swap worked. This confirms the upload/restore algorithm and Rust validation, isolating the reported failure to the Dropbox permission/listing layer.
- **Not verified live after the fix:** real Dropbox upload/restore with an account that has `files.metadata.read` enabled and a reconnected token; Google Drive/OneDrive live flows remain unverified too.

### Artifacts (0.1.6 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.6-android.apk` | 73,681,426 | `f88014fbe6730ec7d8358ea47d48be7a812c67c22ea6e6a2506febd4ad177c14` |
| `PixlGuard-0.1.6-windows-x64.zip` | 16,057,339 | `77b5158948080a89ddeec7b8292d65374a449da47a5ec9fb573a5ea8710c38da` |
| `SHA256SUMS.txt` | 192 | `2f3086a1822a4f56e608db73b6433b737111d0773993aaeb806771282b3ca108` |

- Android: `versionCode='10'`, `versionName='0.1.6'`; `apksigner` verifies with permanent certificate `349303c4…8f21`; permissions unchanged. Windows: `FileVersion = ProductVersion = 0.1.6+10`.
- GitHub prerelease **v0.1.6** — “PixlGuard 0.1.6 beta — Dropbox sync fix (missing permission + upload verification)” — published; downloaded ZIP hash re-checked against the release asset.
- Test fake “next build” in `test/update_test.dart` bumped to 11 so update-card tests still represent an offered update while `AppInfo.buildNumber` is 10.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 10`, `version_name: "0.1.6"`, `build_label: "0.1.6 beta"`, `apk_url` = 0.1.6 APK, `sha256: f88014fb…`, `size_bytes: 73681426`.
- Website deployed as version **`d597d5a9-a86e-4f0c-b1db-4d3b81ea6b95`**: 0.1.6 wording/download cards/hashes/links, Dropbox permission list includes `files.metadata.read` with an “Already connected on 0.1.5 or earlier? Enable … and Reconnect” note, download note describes the 0.1.6 fix, security dossier updated to v0.1.6 / build 10 / versionCode 10 with the fix note, license footer 0.1.6.
- Live checks: manifest → `version_code: 10`, `build_label: "0.1.6 beta"`, `sha256: f88014fb…`, `size_bytes: 73681426`; `/security` shows 0.1.6 / build 10 / versionCode 10 and the Dropbox-fix note.
- Docs updated: `README.md`, `docs/cloud-accounts.md` (Dropbox permission, upload verification, troubleshooting), `docs/security-review.md` F14, `docs/development.md` (0.1.6+10), `docs/updates.md` (0.1.6 record), `docs/verification.md` this section; public repo README, CHANGELOG, docs and website synced.

### Limitations

- The fix has not been exercised against a live Dropbox account after enabling `files.metadata.read` and reconnecting; that is the next check for the reporter (throwaway vault).
- Google Drive / OneDrive live flows remain unverified; sync is manual/single-writer; no independent audit yet; sales remain closed.

## 20. Final logo / 0.1.7 beta pass (2026-12-29)

### Source and assets

- **Supplied final vector:** `PixlGuard logo_final.svg` (viewBox `0 0 212.81 39.18`) — black pixel-slab “Pixl” (default `#000000`) with a white keyhole overlay (`#FFFFFF`) and teal-blue italic “Guard” (`#005B7F`). Letterforms used as-is (no redraw); style classes were converted to explicit fills and the dimension-less root SVG was given width/height and `role="img" aria-label="PixlGuard"`.
- **Reversed cut** for dark ink surfaces (`pixlguard-wordmark-reversed.svg`): paper `#F5EFE3` for “Pixl”, ink `#16191D` for the keyhole (reads as a cutout), light teal `#7CC8E8` for “Guard”.
- **Monogram/icon:** P path + keyhole path extracted from the supplied SVG; `pixlguard-p.svg` (black P, transparent keyhole); `pixlguard-mark.svg` is a 96 × 96 teal (`#005B7F`) rounded tile with a subtle paper rim, paper P and teal keyhole (app icon PNG 512 px, Android mipmaps mdpi–xxxhdpi, Windows `app_icon.ico` 16–256 px).
- **Website:** `pixlguard-wordmark.svg`, `pixlguard-wordmark-reversed.svg`, `pixlguard-mark.svg`, `favicon.svg` (= mark tile), `favicon.ico`, `favicon-64.png`, `apple-touch-icon.png`, regenerated `og.png` (1200×630, new wordmark + teal accent bar + “QUILLSEAL · BY INFINITEPIXELWORKS”). Site header/footer/hero seal pick up the new files by filename.
- **App:** brand assets in `assets/brand/` replaced (wordmark SVG/PNG primary + reversed, P, mark, app icon PNG); `BrandLockup._aspect` updated to `212.81 / 39.18` so the wider wordmark (≈5.43:1 vs ≈5.02:1) scales correctly in all lockups. `brand_mark.dart` doc comment updated. No Rust/vault/cloud/updater changes.

### Verification

- Rendered previews (resvg) of the primary wordmark on paper, the reversed cut on ink, the icon tile at 180/96/64/40/32/24 px and the OG card were reviewed; the primary render matches the supplied SVG.
- `flutter analyze`: **No issues found**; `flutter test`: **60 passed**.
- Headless Chrome on the live homepage after deploy: no console errors; screenshot shows the new wordmark in the header, the teal keyhole-P icon in the hero seal and the updated palette accent; served `/pixlguard-wordmark.svg` contains `#005B7F` and viewBox `212.81 39.18`, `/favicon.svg` is the teal tile. Website deploy **`4dfcc340-0585-4504-802c-6215ff273c54`**.

### Artifacts (0.1.7 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.7-android.apk` | 73,716,614 | `21b84cd3f1cbb821a7016989c72b4522d51dd575f1ef2357796f59f98e7d7616` |
| `PixlGuard-0.1.7-windows-x64.zip` | 16,095,496 | `7120ad024bb33f964c80d7d2d58f9c4820236453fdc936daa4770c2c5ebdf390` |
| `SHA256SUMS.txt` | 192 | `727436f87deb741a28db4ac0b224396b87826bfd63854d155efc2c9e58049d26` |

- Android: `versionCode='11'`, `versionName='0.1.7'`; `apksigner` verifies with permanent certificate `349303c4…8f21`; permissions unchanged. Windows: `FileVersion = ProductVersion = 0.1.7+11`.
- GitHub prerelease **v0.1.7** — “PixlGuard 0.1.7 beta — new final logo” — published; remote Windows ZIP re-downloaded and hashed to confirm `7120ad02…`.
- Test fake next build in `test/update_test.dart` bumped to 12 so update-card tests still represent an offered update while `AppInfo.buildNumber` is 11.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 11`, `version_name: "0.1.7"`, `build_label: "0.1.7 beta"`, `apk_url` = 0.1.7 APK, `sha256: 21b84cd3…`, `size_bytes: 73716614`.
- Live checks: manifest → build 11 / 0.1.7 beta; homepage contains `0.1.7 beta`, new hashes, 0.1.7 logo note; `/security` shows v0.1.7 / build 11 / versionCode 11 and the logo note; served wordmark/fav icon are the new teal artwork; OG image replaced.
- Docs updated: README (0.1.7 final logo bullet + prerelease line), `docs/development.md` (0.1.7+11, brand asset description), `docs/verification.md` this section, `docs/updates.md` 0.1.7 record; public repo README/CHANGELOG/docs/website synced.

### Limitations

- No emulator/device click-through of the rebranded app was run this pass; rendered asset previews, tests, builds and the live website screenshot were checked.
- Cloud sync caveats unchanged: live Dropbox/Google Drive/OneDrive verification pending, manual/single-writer sync, no pCloud/WebDAV/S3, no independent audit, sales closed, Windows build unsigned.

## 21. Dropbox live folder sync / 0.1.8 beta pass (2026-12-29)

### Goal and scope (Phase 1 of the virtual-drive plan)

User request: live sync between a Dropbox folder and a folder in a PixlGuard vault, with Cryptomator-style virtual-drive end state, sync while PixlGuard is open + Sync now, any Dropbox folder via full Dropbox access, conflict copies keeping both versions, and delete propagation. Agreed phasing: **Phase 1** (this release) = full-Dropbox folder browser + live two-way folder-pair sync inside the app; Phase 2 = Android DocumentsProvider virtual folder; Phase 3 = Windows virtual drive (WinFsp/Dokany or Cloud Files API). 0.1.8 ships Phase 1 only; there is no OS virtual drive yet.

### What was implemented

- **Dropbox folder browsing:** `DropboxProvider.listTree` (recursive or direct children, folder entries included, `contentHash`/`id` carried on `RemoteEntry`), using the existing PKCE OAuth connection and existing four scopes. Dropbox developer apps created as **App folder** only see `Apps › PixlGuard`; **Full Dropbox** apps see the whole account. Dropbox cannot change an app's access type after creation, so setup guidance (in-app `cloud_models.dart` steps/hints, Cloud accounts banner, live-sync screen and pixel folder-picker note, website `#cloud-setup`, `docs/cloud-accounts.md`) now says to create a **Full Dropbox** app for live sync (App folder still works for encrypted mirrors). With a Full Dropbox app the encrypted vault mirror `<alias>.pixlguard` is created at the Dropbox root (not `Apps › PixlGuard`); documented in the location table.
- **Live sync storage (DB v4):** `live_sync_pairs` table + `LiveSyncRepository` + `LiveSyncPair`/`LiveSyncRecord` model. Stores pair id, vault id, provider, account id, Dropbox folder path, vault folder id/path, enabled flag, last synced time, last error and `state_json` per path (Dropbox `content_hash`, vault entry id, size, mtime). `deleteVault` also deletes that vault's pairs.
- **Sync engine:** `lib/core/live_sync/live_sync_engine.dart` + `live_sync_remote.dart`.
  - `LiveSyncEngine.syncAllEnabled()` iterates enabled pairs whose vault is unlocked; `syncPair` validates beta expiry, unlocked session, Dropbox account match/reauth, and runs `LiveSyncPairRunner` via `cloudAccountsProvider.withAccount` (token refresh/retry) with a single-flight `_busy` guard, temp directory `<supportDir>/live_sync_tmp/<pairId>` cleared before and after each pass, state persisted only after a complete pass, errors stored on the pair and returned to UI.
  - `LiveSyncPairRunner.run` snapshots the Dropbox folder recursively and the vault folder tree, rejects file-vs-folder name collisions before modifying anything (`TYPE_CONFLICT`), syncs files then directories. Dropbox `content_hash` is computed locally for uploads (`dropboxContentHash`: SHA-256 of concatenated 4 MiB block SHA-256s, empty file = SHA-256 of empty string, verified against Dropbox docs) and stored so idle passes do no transfers.
  - Local change detection = vault entry id/size/mtime vs stored record; remote change detection = Dropbox `content_hash` vs stored hash (fallback size only, since stored mtime belongs to the vault entry). New on one side → upload/download; changed on one side → overwrite other; new on both with identical bytes → adopt silently; changed on both (or differing first-seen) → keep both: local version saved as `<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>` in vault and uploaded to Dropbox, Dropbox version replaces original path in vault; deleted on one side unchanged on other → delete propagates (files, then folders recursively once no changed/new descendants remain); deleted on one side but changed on the other → changed version wins; unvisited state entries are dropped.
  - Vault imports/exports use the existing Rust engine (`importFile` with overwrite, `exportFile`, `createFolder`, `deleteEntry` recursive for folders, `listDir`). Temp files are one-at-a-time under per-file temp subfolders named exactly like the target entry because vault imports keep the source basename (this was a real bug caught by the probe).
  - Foreground triggers in `lib/app/pixlguard_app.dart`: 15 s periodic timer while resumed, app-resume kick, vault-unlock kick (`ref.listen(unlockedSessionsProvider)`), no kick when no vault is unlocked or app closing/backgrounded.
- **UI:** `/vault/:vaultId/live-sync` (`LiveSyncScreen`): account panel, active pair cards (status Active/Paused/Locked/Error, last synced, error banner, Sync now, Pause/Resume, Remove), add-pair panel with Dropbox folder browser dialog (navigate, Up, New folder, Use this folder; lists folders only) and vault folder picker dialog (`listFolders`), Unlock vault button returning to live sync, explicit plaintext/conflict/delete confirmation before start. Entry buttons inside the existing Cloud & backup (Android 04) / Cloud sync (Windows 04) card: **Live folder sync with Dropbox…**. Removal deletes only the pair. Beta expiry disables creating pairs, Sync now, Pause/Resume and Remove, and blocks passes.
- **Android SAF clarity:** card title **Android encrypted backup folder (SAF)**, button **Choose encrypted backup folder…**, **Restore from backup folder**, link banner **ENCRYPTED BACKUP FOLDER**, and copy stating explicitly it is an encrypted backup mirror, not an import; `android_cloud_sync.dart` messages/titles updated to “backup folder”. Cloud accounts How-to-connect step 3 mentions Live folder sync; info banner distinguishes encrypted mirror from plaintext live sync.

### Bugs found during verification (fixed before release)

1. **Vault entry names used temp basenames:** `importFile` names the new entry after the source file, so downloads/conflict copies initially imported as `down_<random>` and overwrites never matched. Fixed by creating a fresh temp subdirectory per download/conflict file and writing the file under the exact target basename before import; probe then showed correct names and overwrite replacement.
2. **Spurious re-downloads on every pass when remote hashes were absent:** fallback compared stored vault-entry mtime with remote server mtime. Fixed to compare `content_hash` when available and size only as fallback; the probe stand-in now supplies Dropbox content hashes like the real API.
3. **Analysis follow-ups:** removed an unnecessary type check, added ignored private-type annotations on the test-visible runner maps, and kept `syncPair` error persistence from throwing.

### Verification

- `flutter analyze`: **No issues found**.
- `flutter test`: **64 passed** (60 prior + 4 new in `test/live_sync_test.dart`: Dropbox content hash for small/empty files and 4 MiB+ multi-block files; pair map round-trip with state and `copyWith`; root-path display).
- **Local end-to-end probe (temporary, removed afterwards):** real Rust vault via `EngineService.createVault`/`unlockVault` + in-memory `LiveSyncRemote` storing bytes/dirs and throwing if an upload's parent folder is missing, with Dropbox content hashes. **14 scenario groups passed:** initial pull of nested remote files, idle pass (0/0/0/0), local add upload, local modify upload, remote modify download, both-sides conflict (original path in vault and Dropbox = remote version; one `(PixlGuard conflict …)` copy with local version on both sides), local delete → remote delete, remote delete → vault delete, new empty remote folder → vault, new local folder → Dropbox, remote folder delete with unchanged content deletes local folder/file, remote folder delete with locally modified file recreates folder remotely and keeps modified file, local folder delete propagates recursively, identical first-seen files adopted with no conflict. Ran with the release DLL directory on `PATH`; probe file deleted before the normal suite.
- `npm test` in `website/`: **16 passed** (worker unchanged).
- **Not executed in this pass:** live Dropbox API calls (folder listing with Full Dropbox, upload/download/delete, satisfying upload verification with real `content_hash`), live folder sync against a real Dropbox account, live Google Drive/OneDrive flows, mobile browser-loopback OAuth, physical Android device click-through of the new Live folder sync screen. Windows build was compiled and FileVersion checked; no Windows runtime click-through was run.

### Artifacts (0.1.8 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.8-android.apk` | 74,191,962 | `ee47ac00b97adba1c79fc01cba66bf09af6e445ac7458a0ebc0bc1170cde7c45` |
| `PixlGuard-0.1.8-windows-x64.zip` | 16,155,232 | `28a060cad5f9f0c016e69201d7a89cbf7b73258a46f896ae3dea5313bc432b36` |
| `SHA256SUMS.txt` | 192 | `dae87cff6af8fb13df05953fa30cf3fe27f38f797d73358f4994a951a673f36b` |

- Android: `versionCode='12'`, `versionName='0.1.8'`; `apksigner` verifies with permanent certificate `349303c4…8f21`; permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`). Windows: `FileVersion = ProductVersion = 0.1.8+12`.
- GitHub prerelease **v0.1.8** — “PixlGuard 0.1.8 beta — Dropbox live folder sync” — published; three assets uploaded separately (one asset per `gh release upload`), release API digests match the local hashes above.
- Test fake “next build” in `test/update_test.dart` bumped to 13 (manifest uniform 13 / `0.1.0 beta 13`) so update-card tests still represent an offered update while `AppInfo.buildNumber` is 12.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 12`, `version_name: "0.1.8"`, `build_label: "0.1.8 beta"`, `apk_url` = 0.1.8 APK, `sha256: ee47ac00…`, `size_bytes: 74191962`.
- Worker deployed; the manifest env var again needed a **second deploy**: first `aadf93ab-a031-4637-8f6d-6e26cde70001` (site updated, manifest still served build 11), second `ea35d6b1-21d4-44cc-ab3e-133add3797fb`. Live checks after the second deploy: `/api/updates/android` → `version_code: 12`, `version_name: "0.1.8"`, `build_label: "0.1.8 beta"`, `sha256: ee47ac00…`, `size_bytes: 74191962`, `apk_url` = v0.1.8 asset; homepage contains 0.1.8, new ZIP/APK names and hashes, live-sync copy, Full Dropbox setup steps, no old 0.1.7 ZIP/hash; `/security` shows v0.1.8 / build 12 / versionCode 12 / 64 Flutter tests / live-sync details; `/license` footer 0.1.8; `/api/status` `sales_open: false`.
- Docs updated: `README.md`, `docs/cloud-accounts.md` (live sync section, Full Dropbox, conflict/delete table, code map, testing record), `docs/user-guide.md`, `docs/cloud-sync.md` (SAF relabel + live sync pointer), `docs/development.md` (0.1.8+12, live sync architecture), `docs/security-review.md` (F15 + open item 4), `docs/updates.md` (0.1.8 record), `docs/verification.md` this section; public repo README/CHANGELOG/docs/website synced.

### Limitations

- Live folder sync is foreground-only (runs while PixlGuard is open and the vault is unlocked), Dropbox-only, and one account per pair; it is **not** an OS virtual drive (Phase 2 Android DocumentsProvider and Phase 3 Windows WinFsp/Dokany/Cloud Files API remain).
- The paired Dropbox folder is **plaintext**; Dropbox and anyone with access to that folder can read the synced files. Encrypted vault mirroring remains separate and manual/single-writer.
- No live Dropbox account verification yet; Full Dropbox developer apps are required to browse the whole Dropbox; Dropbox access type cannot be changed after app creation.
- Encrypted vault snapshots are still not merged across devices; Windows beta build unsigned; no independent audit; sales closed; beta ends 5 February 2027 23:59:59 UTC (then read/export-only).

## 22. Transparent logo keyhole / 0.1.9 beta pass (2026-12-29)

### Problem reported

Website header showed the keyhole (“lock”) in the PixlGuard wordmark as **white** on the paper background. In the 0.1.7 artwork the supplied vector overlaid an opaque `#FFFFFF` keyhole path on the P (and the reversed cut used `#16191D`, the icon tile `#005B7F`).

### Fix

- The P outline in the supplied vector already has the keyhole as an open subpath (winding hole), so the separate overlay `<path>` elements were removed from `pixlguard-wordmark.svg` (white overlay), `pixlguard-wordmark-reversed.svg` (ink overlay) and `pixlguard-mark.svg` (teal overlay). `pixlguard-p.svg` was already a single open-subpath P. The keyhole in every asset is now truly transparent and reveals whatever background it sits on (paper on the website header/OG card, ink on dark surfaces, teal tile in the app icon/favicons).
- Regenerated all derived assets from the updated SVGs with `resvg_py` + Pillow: app `pixlguard-wordmark.png` and `pixlguard-wordmark-reversed.png` (1830×336, same aspect), `pixlguard-app-icon.png` (512), Android launcher `mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png`, Windows `app_icon.ico`, website `pixlguard-wordmark.svg`, `pixlguard-wordmark-reversed.svg`, `pixlguard-mark.svg`, `favicon.svg`, `favicon.ico`, `favicon-64.png`, `apple-touch-icon.png` and 1200×630 `og.png` (same layout as 0.1.7; keyhole now shows the paper card background). Comments in `lib/core/widgets/brand_mark.dart` updated. No code/crypto/cloud/vault changes; no new dependencies.

### Verification

- SVG checks: primary wordmark has no `#FFFFFF`; reversed has no `#16191D`; mark has no `#005B7F` path (tile rect still teal). Rendered PNG alpha probe at keyhole centre = `[0,0,0,0]`; preview renders reviewed on paper (`#F5EFE3`), white and ink (`#16191D`) backgrounds and icons at 24/32/40/64/96/180 px. The rebuilt OG card matched the 0.1.7 template pixel-for-pixel before the change (zero diff), so the only OG change is the transparent keyhole.
- `flutter analyze`: **No issues found**; `flutter test`: **64 passed** (fake next build in `test/update_test.dart` bumped to 14). `npm test` in `website/`: **16 passed**. Rust tests unchanged (52).
- Live check: headless Chrome screenshot of `https://pixlguard.infinitepixelworks.workers.dev/` after deploy; zoomed header shows the keyhole in the paper background colour (no white); served `pixlguard-wordmark.svg` contains no `#FFFFFF`, served `pixlguard-wordmark-reversed.svg` no `#16191D`, served `pixlguard-mark.svg` no teal keyhole path.
- **Not executed:** fresh emulator/physical-device click-through of the app with regenerated assets (assets verified by rendering + app build/tests + live website screenshot). Live Dropbox live-folder-sync/OAuth verification still pending from §21.

### Windows EXE installer (added to the same v0.1.9 release; app binaries unchanged)

- Requested follow-up: a Windows `.exe` installer and code signing. Inno Setup 6.7.3 was installed per user (`winget install JRSoftware.InnoSetup --scope user`); the script lives at `apps/pixlguard_flutter/windows/installer/pixlguard.iss` (`WizardStyle=modern`, LZMA2/solid, `PrivilegesRequired=lowest`, per-user install into `%LOCALAPPDATA%\Programs\PixlGuard`, Start Menu shortcut + Uninstall shortcut, optional Desktop shortcut task checked once, `CloseApplications=yes`, Launch PixlGuard post-install checkbox, SetupIconFile from `app_icon.ico`, VersionInfo `0.1.9.13` / `0.1.9 beta`).
- **Signing:** no trusted Windows code-signing certificate exists in this workspace (`Cert:\CurrentUser\My` / `LocalMachine\My` have no CodeSigning cert; `pixlguard-keys` holds only the Android JKS and license-signing key; no `signtool.exe` installed). The installer is therefore **unsigned**; `Get-AuthenticodeSignature` returns `NotSigned`. A real signature requires a certificate issued to the publisher (OV/EV CA or Azure Trusted Signing) — documented in `docs/development.md` with the `signtool` command; self-signing would not remove SmartScreen warnings. No certificate or password was created or stored.
- **Build:** compiling straight into the release folder hit `EndUpdateResource failed (110)` (antivirus/resource lock); compiling to `%TEMP%\pxg-installer-out` and copying the EXE into the release folder succeeded. Result: 13,522,303 bytes (LZMA2 compresses the 16 MB Release folder).
- **Install/uninstall test (silent):** run 1 with `/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /NOICONS /DIR=<temp>`: exit 0, all Release files + `unins000.exe` present, installed `pixlguard.exe` FileVersion `0.1.9+13`; `unins000.exe /VERYSILENT` exit 0, folder removed. Run 2 without `/NOICONS`: exit 0, Start Menu `PixlGuard.lnk` and Desktop `PixlGuard.lnk` created; uninstall exit 0, folder and both shortcuts removed. Vaults/settings/tokens are never touched by the script.
- **GitHub release update:** uploaded `PixlGuard-0.1.9-windows-x64-setup.exe` and replaced `SHA256SUMS.txt` (now 3 entries, 296 bytes) on `v0.1.9`; release notes edited to include the installer and unsigned warning. GitHub asset digests match local hashes.
- **Website update:** Windows download card now offers **Download installer (.exe)** (primary) and **Portable ZIP (.zip)**, shows both hashes in a `.download-hashes` stack (`website/public/styles.css`), and warns both are unsigned; download-sub/platform-foot/feature bullet mention installer; Android note mentions the installer. `/security` builds bullet and "not included" list now mention the unsigned EXE installer and missing code-signing certificate. Worker deploys `780a459a-d3c2-41bb-9557-96f928a65078` (download card/CSS) and `0415c983-4cf1-461c-bf37-c90ce7d879d0` (security page); live checks: page contains setup.exe link/hash, both button labels, `.download-hashes` CSS; all four v0.1.9 asset URLs return 200; Playwright screenshot of the live download grid reviewed (both Windows buttons and hash boxes render cleanly).
- **Not done:** no trusted code signature; no MSIX/AAB; Windows still has no in-app updater; installer not run through a GUI click-through on a physical machine (silent install/uninstall tested).

### Artifacts (0.1.9 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.9-android.apk` | 74,188,974 | `88027fb709da7e7cc677e8c818940a070cab837fe3d11755d7cabae19ea29723` |
| `PixlGuard-0.1.9-windows-x64-setup.exe` | 13,522,303 | `8305be76ea7cb5a3ff244abdad8d8b4d0e12d616d7a33f606fc75eda18eaabd9` |
| `PixlGuard-0.1.9-windows-x64.zip` | 16,152,915 | `611443d6bc96b1133cdde9582dac98bf8c093743af402e255a0e0a1aaa4a8a6e` |
| `SHA256SUMS.txt` | 296 | `853822f5478330fe1f57275616e928cf112399f95955f162c90e1f517cad2d29` |

- Android: `versionCode='13'`, `versionName='0.1.9'`; `apksigner` verifies with permanent certificate `349303c4…8f21`; permissions unchanged. Windows: `FileVersion = ProductVersion = 0.1.9+13`; setup EXE `FileVersion 0.1.9.13` / `0.1.9 beta`, unsigned.
- GitHub prerelease **v0.1.9** — “PixlGuard 0.1.9 beta — transparent logo keyhole” — published; release notes updated with the installer; release API digests match the local hashes.
- Test fake next build bumped to 14 (`0.1.0 beta 14`) while `AppInfo.buildNumber` is 13.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST`: `version_code: 13`, `version_name: "0.1.9"`, `build_label: "0.1.9 beta"`, `apk_url` = 0.1.9 APK, `sha256: 88027fb7…`, `size_bytes: 74188974`.
- Worker deployed twice for the logo (`b0a1a4d2-d7d3-4194-97e0-60d2e4bf7f05` then `b5cb1ff6-0042-4ebf-8416-5ac9375a1813`) and once for the installer card/CSS (`780a459a-d3c2-41bb-9557-96f928a65078`; manifest unchanged at build 13). Live checks: manifest serves build 13 / 0.1.9 beta / `88027fb7…` / 74188974; homepage has 0.1.9, new setup.exe/ZIP/APK names/hashes and the transparent-keyhole + installer notes, with no 0.1.8 download links/hashes; `/security` and `/license` show 0.1.9; served SVGs/favicons/`og.png` are the transparent-keyhole versions.
- Docs updated: `README.md`, `docs/development.md` (0.1.9+13, brand assets, Inno Setup + signing steps), `docs/user-guide.md`, `docs/security-review.md` (F16/F17), `docs/updates.md` (0.1.9 record), `docs/verification.md` this section; public repo README/CHANGELOG/docs/website synced.

### Limitations

- Visual-only app release plus a new unsigned per-user Windows EXE installer; no trusted code signature yet, so SmartScreen warns for both installer and ZIP. 0.1.8 live folder sync remains foreground-only, Dropbox-only and not live-verified against a real Dropbox account; no OS virtual drive yet; no independent audit; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 23. Windows in-app updates / 0.1.10 beta pass (2026-12-29)

### Goal

User request: "Also automatic updates on Android for Windows" — clarified as "I meant like Android for Windows": bring Android's in-app updater (Settings → Updates) to the Windows app.

### What was implemented

- **App (`update_service.dart`):** new `UpdatePlatform { android, windows }`; `UpdateService` is now platform-aware (`manifestUrl` defaults to `/api/updates/android` or `/api/updates/windows`, `platform` defaults from `Platform.isWindows` but is injectable for tests). `UpdateInfo.fromJson` / `parseUpdateManifest(body, platform)` validate per platform: Android keeps the existing `apk_url` trusted-host rules; Windows requires `installer_url` to be an HTTPS `.exe` under `https://github.com/bucks340/pixlguard/releases/download/` (Worker/other hosts rejected), plus lowercase 64-hex SHA-256, `size_bytes` 1..300 MB, positive `version_code`, and optional GitHub-tag release notes. `downloadApk` renamed `downloadUpdate`; saves `pixlguard-<versionCode>.apk` or `.exe` in `<temp>/updates/` with `.part` rename, size/Content-Length limits, progress and stale cleanup. New `installWindowsUpdate`: verifies file length and streamed SHA-256 in Dart; on mismatch deletes the file and throws `CHECKSUM_MISMATCH`; on success launches the setup EXE detached with `/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS /FORCECLOSEAPPLICATIONS /AUTOUPDATE=1`; launch failures throw `LAUNCH_FAILED`. Android methods (`canInstallUpdates`, `openInstallSettings`, `installApk`) unchanged.
- **Settings UI (`settings_screen.dart`):** the real `UpdateService` is now created on `Platform.isAndroid || Platform.isWindows`; the same **Settings → Updates** card (section 04, About becomes 05) checks silently on open and on **Check for updates**. Windows shows Windows-specific copy (“The Windows installer (EXE) … verified against the published SHA-256, and run silently as a per-user install. PixlGuard closes, installs the new build and reopens on it.”), skips the Android permission flow, shows “The update installer is running — PixlGuard will close, install the new build and reopen automatically.”, keeps checksum-mismatch discard + **Try again**, and uses the restart icon for ready-to-install on Windows. Android UI/behavior unchanged (copy/strings preserved).
- **Installer (`windows/installer/pixlguard.iss`):** version/build bumped to 0.1.10/14 and default paths to `v0.1.10`; added `[Code] IsAutoUpdate` checking `{param:AUTOUPDATE|0} = '1'` and a `[Run]` entry `pixlguard.exe` with `nowait runasoriginaluser; Check: IsAutoUpdate` so silent auto-updates relaunch the new build, while the existing postinstall checkbox stays for manual installs.
- **Worker (`website/src/api.js`, `worker.js`, `wrangler.jsonc`):** new `handleWindowsUpdate(env)` + `GET /api/updates/windows`, configured by `WINDOWS_UPDATE_MANIFEST`; validates `installer_url` on GitHub releases ending `.exe`, SHA-256, size, version; returns `platform: 'windows'`, `installer_url`, `min_supported_version_code`, `beta_ends_at`. `ANDROID_UPDATE_MANIFEST` updated to build 14. `AppInfo` gained `windowsUpdateManifestUrl`.

### Verification

- `flutter analyze`: **No issues found**; `flutter test`: **70 passed** (15 in `test/update_test.dart`: Android manifest/card suite updated to fake next build 15, Android still requests permission/opens installer, Windows manifest parse + strict invalid cases (`http`, evil host, other repo, `.zip`, Worker host, APK-only, bad hash/size), Windows card flow without permission step, Windows checksum retry, `installWindowsUpdate` wrong-checksum deletion and Android-service `UNSUPPORTED` guard). Rust tests 52 unchanged.
- `npm test` in `website/`: **17 passed** (new `handleWindowsUpdate` test: valid + defaults + 13 invalid cases + missing/bad JSON + untrusted notes dropped).
- **Installer auto-update relaunch:** ran `PixlGuard-0.1.10-windows-x64-setup.exe /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS /FORCECLOSEAPPLICATIONS /AUTOUPDATE=1 /DIR=<temp>` → exit 0; installed `pixlguard.exe` FileVersion `0.1.10+14`; a `pixlguard.exe` process was observed running from the install directory after Setup finished (screenshot-free process/path check); stopped it, ran silent uninstall → exit 0, directory removed. Setup EXE is unsigned (`Get-AuthenticodeSignature` = `NotSigned`).
- **Builds:** Android APK `versionCode='14'`, `versionName='0.1.10'` (aapt2 badging), signed by permanent certificate `349303c4…8f21` (apksigner); Windows app FileVersion `0.1.10+14`; setup EXE FileVersion `0.1.10.14` / `0.1.10 beta`.
- **Live endpoints:** `/api/updates/windows` → `platform: windows`, `version_code: 14`, `version_name: "0.1.10"`, `build_label: "0.1.10 beta"`, `installer_url` = v0.1.10 setup EXE, `sha256: 30895db8…`, `size_bytes: 13538833`, `beta_ends_at: 2027-02-05T23:59:59Z`. `/api/updates/android` returned cached build 13 right after deploy; with a cache-busting query and then on the plain URL it served build 14 / `0.1.10 beta` / `e61b190a…` / 74189094.
- **Website:** download cards updated to 0.1.10 with new setup/ZIP/APK sizes and hashes; 0.1.10 notes (Windows in-app updates, bootstrap manual update from older Windows builds); FAQ update answer covers Windows Settings → Updates; audit box/security/license updated to 0.1.10, 70 Flutter tests, 17 worker tests; `/security` describes unsigned Windows updater trust caveat. Worker deploys `9a707c36-dd5e-4d4d-bc24-acd8ed40888f` and `3ad96cdf-2490-49fb-96b7-3b3376dd4352`. All four v0.1.10 asset URLs return 200.
- **Not executed:** live Windows in-app update against the deployed manifest on a physical machine (the updater first ships in 0.1.10, so the first end-to-end live update will be 0.1.10 → next release); live Android update to 0.1.10; GUI click-through of the Windows Settings card. Installer auto-launch was verified via silent install + process observation. Windows installer/app remain unsigned; see `docs/security-review.md` F18 and `docs/updates.md` for the unsigned trust-boundary discussion.

### Artifacts (0.1.10 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.10-android.apk` | 74,189,094 | `e61b190af9cc80eb58ae58e2b4fdfa52074a36c128678d9350b6add71d60f92d` |
| `PixlGuard-0.1.10-windows-x64-setup.exe` | 13,538,833 | `30895db814c9a1bc867dcefddfb7da5687c9379011f8b9db04272c6e7a3324d0` |
| `PixlGuard-0.1.10-windows-x64.zip` | 16,172,957 | `f71e981eff24f949ea2ef000d839a9f9e6153598f89f342e17e91498d24d57bc` |
| `SHA256SUMS.txt` | 299 | `1d548f472df79d2bc981579bab57aad3657fab93633b5961de293ee8bc9e64a3` |

- GitHub prerelease **v0.1.10** — “PixlGuard 0.1.10 beta — Windows in-app updates” — published; release API digests match the local hashes.
- Test fake next build bumped to 15 (`0.1.0 beta 15`) while `AppInfo.buildNumber` is 14.

### Manifest, website & docs

- `website/wrangler.jsonc` → `ANDROID_UPDATE_MANIFEST` (build 14, `0.1.10`, APK `e61b190a…`, 74189094) and `WINDOWS_UPDATE_MANIFEST` (build 14, `0.1.10`, setup EXE `30895db8…`, 13538833).
- Docs updated: `README.md`, `docs/updates.md` (Android + Windows sections, release checklist, security notes, 0.1.10 record), `docs/user-guide.md` (Settings + Updating PixlGuard Windows section), `docs/development.md` (0.1.10+14, updater architecture), `docs/security-review.md` (F18), `docs/verification.md` this section; public repo README/CHANGELOG/docs/website synced.

### Limitations

- Windows in-app update **integrity relies on HTTPS + manifest SHA-256** because the installer and app are unsigned; a trusted code-signing certificate remains outstanding (F17/F18). No Authenticode verification is performed before launching the setup EXE yet.
- No background auto-update: checks happen when Settings opens (silent) or **Check for updates** is tapped; downloads/installs require **Download & install**.
- The setup EXE remains in `%TEMP%\updates` until the next update/stale cleanup; running from a portable ZIP migrates to the per-user installed copy; no delta updates.
- Live Dropbox live-folder-sync verification, Android live provider flows, health of physical-device install/update cycles, OS virtual drive phases, independent audit, and paid launch all remain pending as before; Windows build unsigned; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 24. Seamless Windows title bar / 0.1.11 beta pass (2026-12-29)

### Requests

1. "I want the top bar in the Windows app, where you close and minimize the app, to be seamless, not a different color." — hide the native system title bar so the app's own paper/ink backdrop reaches the top edge.
2. "Make the clothes [close], minimize and that buttons to be more unique. And also it's kinda weird where the settings button is." — replace stock caption glyphs with PixlGuard pixel-style controls and move the Dashboard/Welcome Settings gear away from the top-right corner beneath the window controls.

### Implementation

- **Native caption hidden:** `main.dart` calls `windowManager.setTitleBarStyle(TitleBarStyle.hidden, windowButtonVisibility: false)` before showing the window; `setPreventClose(true)` moved after successful DB open; `_StartupErrorApp` wrapped in `WindowsTitleBarOverlay` so it stays closeable.
- **Transparent overlay (`lib/core/widgets/windows_title_bar.dart`):** `WindowsTitleBarOverlay` wraps the routed app in `MaterialApp.builder` with a `MediaQuery` whose top `padding`/`viewPadding` increase by 32 px (`kPixlTitleBarHeight`), and a `Stack` whose top 32 px strip contains only `Row[Expanded(DragToMoveArea), minimize, MaximizeButtonArea(maximize/restore), close]` over the app's full-screen backdrop (no background colour; paper gradient/fibres/grid show through). The close button calls the existing `_lockAndClose` handler; Alt+F4/native close still passes through `preventClose` + `WindowListener`.
- **Custom pixel caption controls:** `_PixelCaptionButton` (46×32 hit target, Tooltip + Semantics label) uses `_PixelCaptionPainter` pixel-grid glyphs (2 px cells on a 7×7 grid) for minimize (bar), maximize (hollow square), restore (overlapping pixel windows) and close (chunky pixel X), matching the slab-pixel logo. Normal icon colour `textSecondary`; hover/pressed ink/paper tile (`surfaceHover`/`surfaceStrong`) + `textPrimary`; close hovers vermilion `danger` with a paper/dark contrasting glyph. Max state comes from `WindowListener` (`onWindowMaximize`/`onWindowUnmaximize`/`onWindowRestore`) + initial `isMaximized`.
- **Layout fixes:** `MediaQuery` padding bug in `pixlguard_app.dart` (an inner `MediaQuery(data: clamped)` overwrote the overlay's reserved top inset, leaving content/Settings inside the caption strip) fixed by reading `MediaQuery` inside the overlay via a `Builder` and only overriding `textScaler`. `CropMarks` shifts top corner marks below `MediaQuery.paddingOf(context).top`. `AppPage` gained optional `brandTrailing`; Dashboard and Welcome place the Settings gear next to `BrandLockup` on Windows (`Platform.isWindows`) instead of in top-right `actions`; Android/other layouts unchanged.
- **Version/packaging:** `0.1.11+15`; installer script updated to 0.1.11/build 15; `test/update_test.dart` fake next build bumped to 16.

### Verification

- `flutter analyze`: **No issues found**; `flutter test`: **72 passed** (new `test/windows_title_bar_test.dart`: overlay reserves 32 px top padding, provides `DragToMoveArea` + Minimize/Maximize/Close tooltips in dark and light themes, disabled overlay leaves content/padding untouched). Rust tests 52 unchanged; worker tests 17 unchanged.
- **Windows visual capture:** built release launched and captured with `PrintWindow(PW_RENDERFULLCONTENT)`. Capture #1 showed the padding bug (content and Settings overlapped the 32 px caption zone); after the MediaQuery fix + custom controls + Settings move, capture #2/#3 show the backdrop reaching the top edge seamlessly (no colour band), pixel caption glyphs at top-right, all page content below the strip, and the Settings gear beside the wordmark. (Screenshots in temp; app process stopped after capture.)
- **Live Windows updater probe (temporary test file removed):** `UpdateService(platform: UpdatePlatform.windows)` against live `https://pixlguard.infinitepixelworks.workers.dev/api/updates/windows` and the real GitHub v0.1.11 setup EXE: fetched `0.1.11` (build 15), downloaded 13,547,712 bytes to temp with progress, verified exact length + SHA-256, launched the EXE detached with `/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS /FORCECLOSEAPPLICATIONS /AUTOUPDATE=1`; Setup installed `%LOCALAPPDATA%\Programs\PixlGuard\pixlguard.exe` FileVersion `0.1.11+15` and relaunched `pixlguard.exe` (process observed via `Get-Process`); silent uninstall (`unins000.exe /VERYSILENT`) exit 0 removed the folder. This confirms the Windows update service path end-to-end against live infrastructure.
- **Artifacts/builds:** APK 74,189,094 bytes `215abf28320a0c3095e3f58a7005b76f7b731c8b06aec4135f1aa6ad93e9c46a` (versionCode 15/versionName 0.1.11, apksigner cert `349303c4…8f21`); setup EXE 13,547,712 bytes `c4c7c30a01e72b0022d3efd7c6ebb8f56c2f27bbc1d72f8dd8eec9373297dd33`; ZIP 16,189,216 bytes `24753315452766b7769e1ab9534b7ccc3fa124338146f3bb5f0603abf3cc5b7b`; SHA256SUMS 299 bytes `e4f3072d8186e0d6ad08b316c1eb44ec29c391efdacc30ac13ed7cb781b5a305`. GitHub prerelease `v0.1.11`; live manifests both serve build 15 / 0.1.11; site and docs updated.
- **Not executed:** hover/pressed animation, drag, double-click maximize, right-click system menu and Snap Layouts click-through on a physical desktop; light-theme desktop screenshot (widget test covers both brightnesses); clicking the Settings → Updates UI card through a live update (service probe covers download/verify/install/relaunch).

### Artifacts (0.1.11 beta) & release

| Asset | Size (bytes) | SHA-256 |
|---|---|---|
| `PixlGuard-0.1.11-android.apk` | 74,189,094 | `215abf28320a0c3095e3f58a7005b76f7b731c8b06aec4135f1aa6ad93e9c46a` |
| `PixlGuard-0.1.11-windows-x64-setup.exe` | 13,547,712 | `c4c7c30a01e72b0022d3efd7c6ebb8f56c2f27bbc1d72f8dd8eec9373297dd33` |
| `PixlGuard-0.1.11-windows-x64.zip` | 16,189,216 | `24753315452766b7769e1ab9534b7ccc3fa124338146f3bb5f0603abf3cc5b7b` |
| `SHA256SUMS.txt` | 299 | `e4f3072d8186e0d6ad08b316c1eb44ec29c391efdacc30ac13ed7cb781b5a305` |

- GitHub prerelease **v0.1.11** — “PixlGuard 0.1.11 beta — seamless Windows title bar” — published; release API digests match.
- Test fake next build bumped to 16 (`0.1.0 beta 16`) while `AppInfo.buildNumber` is 15.

### Manifest, website & docs

- `website/wrangler.jsonc` → Android & Windows manifests build 15 / `0.1.11` (`215abf28…`/74189094 and `c4c7c30a…`/13547712).
- Worker deployed `02410716-e443-42bc-8e89-5c13f330bebc`, then `43fba1e3-a810-4f9a-a859-0eae0a8b805f`, then `ea63d6c9-d2de-48ea-aecc-0f031b65531a` (security-page runtime note); live checks: Windows manifest build 15 immediately, Android manifest served cached build 14 briefly then build 15; homepage/security/license 0.1.11 with new hashes and 72 Flutter tests; all v0.1.11 asset URLs 200.
- Docs updated: `README.md`, `docs/updates.md` (0.1.11 record), `docs/development.md` (0.1.11+15, Windows title-bar architecture), `docs/security-review.md` (F19), `docs/verification.md` this section; public repo README/CHANGELOG/docs/website synced.

### Limitations

- Visual/chrome change only (plus live verification of the existing Windows updater path); Windows installer/app remain unsigned during beta; live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; Windows build unsigned; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 25. Maximized/full-screen backdrop fix / 0.1.12 beta pass (2026-12-29)

### Problem reported

"When the Windows app is full screen, it looks kinda weird, like... The proportions are not right and there is no texture. At the bottom of the screen if you can see."

### Diagnosis

- Reproduced with `ShowWindow(SW_MAXIMIZE)` on the 1920×1080 display and captured the real window: the textured backdrop stopped at y≈774 px and everything below was flat `#0E1319` (`AppColors.dark.background` = Scaffold colour), with bottom crop marks at y≈760 instead of the window bottom. The same flat band existed at the normal 1280×820 size (content height ~774) and on the previous v0.1.10 build, so it was not introduced by the 0.1.11 title bar.
- Temporary runtime instrumentation confirmed Flutter's MediaQuery and `WelcomeScreen` render object were 1920×1080, but `PaperBackdrop` rendered only 1264×774 at normal size (and stayed ~774 px tall after maximize), matching the short Welcome content height; `WelcomeScreen` itself was 1264×812 / 1920×1080. Root cause: `Scaffold` hands its body **loose** constraints; `Stack` defaults to `StackFit.loose` and sizes itself to its non-positioned child (`SafeArea` + `SingleChildScrollView` content ≈ 774 px), so `Positioned.fill(PaperBackdrop)` and `CropMarks` filled only that shrink-wrapped Stack, while the Scaffold background painted the remaining viewport flat. The same latent pattern existed in `AppPage` (saved in practice by its `Expanded` scroll area but still fixed defensively) and Explorer scaffolds.

### Fix

- Added `fit: StackFit.expand` to the body `Stack`s in `WelcomeScreen`, `AppPage`, `ExplorerScreen` and `_ExplorerMessageScaffold` (`explorer_widgets.dart`), so backdrop/crop marks always fill the viewport regardless of content height.
- Temporary diagnosis instrumentation (`pxg_dbg.log` writes in `PixlGuardApp`/`WelcomeScreen`/`PaperBackdrop`, `layout_probe_test.dart`) was removed; `paper.dart` no longer imports `dart:io`.
- Added regression test `test/backdrop_layout_test.dart`: pumps `WelcomeScreen` and `AppPage` at 1264×1080 with short content and asserts `PaperBackdrop`/`CropMarks` height = 1080.

### Verification

- `flutter analyze`: **No issues found**; `flutter test`: **74 passed** (2 new backdrop tests + update_test fake next build 17 while `AppInfo.buildNumber` is 16). Rust 52 / worker 17 unchanged.
- **Runtime visual check:** rebuilt Windows release, launched, maximized (window 1936×1096, client 1920×1080), captured with `PrintWindow`; pixel scan reports **no fully flat background row** from y=774 onward and bottom rows show gradient/fibre variation (`#0D1218`/`#0E1319`/`#0A0E13` across width); viewed image confirms paper grid/fibres/ledger rule reach the bottom edge, bottom crop marks sit in the real corners, content proportions normal. Maximize/restore caption glyph also switched to the restore icon when maximized.
- **Builds/assets:** APK `versionCode 16` / `0.1.12` — 74,189,090 bytes, SHA-256 `418ef8f982aebe84a9fbe97be6c372581a4becd642e5569f8b090d64741a4c81`; setup EXE — 13,547,307 bytes, `a8d2c724e33c491268583c0e3f05330b41353367a8f3fe366d08e19540d5cd3e`; ZIP — 16,189,223 bytes, `c5d11033a4e4c488df4cd10c77f27bbfa460c54c8d27f9229181435dc491ee27`; SHA256SUMS (299 bytes) `91a2db1ee7b4b58b94790c89ca7b6a11f6c7a6875b5393da26f146faf2104c01`. Windows app `FileVersion 0.1.12+16`; setup EXE `0.1.12.16` / `0.1.12 beta`; Android cert `349303c4…8f21`.
- **Live:** both update manifests serve build 16 / `0.1.12` (deploys `732ee8df-5581-4cb2-b19b-9c8c1a239cc5`, then `adbe7783-5941-4299-9ebc-590dcec02beb`); homepage/security/license updated; all v0.1.12 assets return 200.
- **Not executed:** light-theme maximized capture (fix theme-independent), clicking through an in-app update to 0.1.12 on a physical device (service path verified live in §24). Diagnostics removed before release.

### Limitations

- Visual layout fix only; Windows installer/app remain unsigned; live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; Windows build unsigned; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 26. macOS beta port / 0.1.13 beta pass (2026-12-29)

### Request

Add macOS support, create a private GitHub repository for the app source, build/test macOS through GitHub Actions (no Mac owned), and ship the macOS beta alongside the existing Windows/Android artifacts.

### Implementation

- **Private source repo:** `https://github.com/bucks340/pixlguard-app` (private, `main`), initial snapshot of Rust core + Flutter app + website + docs; public repo `bucks340/pixlguard` continues to hold docs/website/release notes.
- **macOS runner (`apps/pixlguard_flutter/macos/`):** generated Flutter Xcode project customized: `Runner/Configs/AppInfo.xcconfig` (`PRODUCT_NAME = PixlGuard`, `PRODUCT_MODULE_NAME = Runner`, bundle `com.infinitepixelworks.pixlguard`, copyright), `Info.plist` (display name, utilities category, high-resolution capable), `MainMenu.xib` titled PixlGuard, AppIcon set rendered from `assets/brand/pixlguard-mark.svg` (16–1024 px), `DebugProfile.entitlements` / `Release.entitlements` with **App Sandbox off**, `network.client` on (debug adds `allow-jit` + `network.server`).
- **macOS Keychain channel:** `Runner/MainFlutterWindow.swift` registers `FlutterMethodChannel("com.infinitepixelworks.pixlguard/cloud")` handling `storeSecret`, `loadSecret`, `deleteSecret` with Security-framework generic passwords (service `com.infinitepixelworks.pixlguard.cloud`). Dart `MacOsKeychainStore` (`lib/core/cloud/cloud_security.dart`) reads `null` on `PlatformException`/missing plugin (treated as disconnected), and surfaces `CloudSecretException` on failed writes/deletes; `createCloudSecureStore()` selects it on macOS; `openCloudBrowser()` uses `open`.
- **Dart portability:** sqflite FFI initialisation on Windows/macOS/Linux (`app_database.dart`); `window_manager` init (title, 1280×820, minimum 900×620, centre, show) and `setPreventClose(true)` after DB open on Windows + macOS, `WindowListener` add/remove and close/minimise lock on Windows + macOS, native title bar kept on macOS while Windows hides it for `WindowsTitleBarOverlay`; desktop sync-conflict scanning and drag-and-drop/import hints on macOS; `TargetPlatform.macOS: PaperPageTransitionsBuilder()`; “this Mac” welcome wording; Settings About lists Windows/Android/macOS and Ctrl+L/⌘L wording; cloud token storage copy mentions macOS Keychain. Explorer shortcuts now use the platform primary modifier (`_primaryShortcut`: Cmd/⌘ on macOS, Ctrl elsewhere) for search, new folder, import files/folder and lock, with platform-aware tooltips.
- **Rust build on macOS:** `rust_builder/macos/rust_lib_pixlguard.podspec` computes `pod_dir = File.realpath(__dir__)` (CocoaPods loads plugins through `macos/Flutter/ephemeral/.symlinks/plugins/...`), then `rust/crates/bridge` four levels up; `cargokit/build_pod.sh` accepts an absolute manifest path; `rust_builder/pubspec.yaml` adds `macos: ffiPlugin: true`. Cargokit builds `librust_lib_pixlguard.a` for Xcode `ARCHS`; the pod target force-loads it into `rust_lib_pixlguard.framework`, which `flutter_rust_bridge` opens from the app bundle (`rust_lib_pixlguard.framework/rust_lib_pixlguard`). An attempt to add `-force_load` to the Runner target via `s.user_target_xcconfig` failed Xcode planning (“Build input file cannot be found: …/Release/librust_lib_pixlguard.a”) because the pod script phase does not produce that file for Runner; reverted in favour of the framework load (upstream FRB pattern). `analysis_options.yaml` excludes `rust_builder/**` so the nested Cargokit builder package (without its own `.dart_tool` in a fresh CI checkout) is not analyzed.
- **Rust `.tmp` fix:** the golden `format_fixture` test failed on the fresh macOS CI checkout at `import_file` with `NotFound` because the empty `tests/fixtures/v1-basic-vault/.tmp` directory is not tracked by Git; `encrypt_path_to_object` (`fs_ops.rs`) and stream-import (`streaming.rs`) now call `fs::create_dir_all(&paths.tmp_dir)` before creating temp files. Local Windows tests reproduced and passed with the fixture `.tmp` removed.
- **CI workflow (`.github/workflows/macos.yml`):** `macos-15` runner; Rust stable with `aarch64-apple-darwin` + `x86_64-apple-darwin`; `cargo test --workspace`; `flutter config --no-enable-swift-package-manager` + `flutter pub get`; `flutter analyze`; `flutter test`; `flutter build macos --release`; `lipo -info` + `codesign -dv` inspection; `ditto` ZIP + SHA-256; upload artifact `PixlGuard-macos-unsigned` (`PixlGuard-macos-0.1.13-universal-unsigned.zip`). Triggers on pushes to app/build paths (docs/website/README changes ignored) and `workflow_dispatch`.
- **Version/packaging:** `0.1.13+17`; `AppInfo.versionName = '0.1.13'`, `buildNumber = 17`; `test/update_test.dart` fake next build bumped to 18 (`0.1.0 beta 18`); `windows/installer/pixlguard.iss` updated to 0.1.13/build 17 and v0.1.13 default paths; public macOS artifact named `PixlGuard-0.1.13-macos-universal-unsigned.zip`.

### Verification

- **Local (Windows):** `flutter analyze` clean; `flutter test` **76 passed** (new macOS Keychain round-trip + error-path tests; page-transition test covers macOS; fake next build 18); `cargo test --workspace` **52 passed** with the fixture `.tmp` removed; `cargo fmt --all -- --check` clean; worker tests 17 unchanged.
- **GitHub Actions macOS run `52513689386`** (initial 0.1.12+16 test build): `cargo test --workspace`, `flutter analyze`, `flutter test`, `flutter build macos --release`, packaging and artifact upload all succeeded. `lipo -info` reported `x86_64 arm64` (universal); `codesign -dv`: `Identifier=com.infinitepixelworks.pixlguard`, `Format=app bundle with Mach-O universal (x86_64 arm64)`, `Signature=adhoc`, `flags=0x2(adhoc)`, `TeamIdentifier=not set`; zip listed `PixlGuard.app/Contents/Frameworks/rust_lib_pixlguard.framework/rust_lib_pixlguard`.
- **GitHub Actions macOS run `52515164485`** (0.1.13+17, before native ⌘ shortcuts): succeeded; artifact `PixlGuard-macos-0.1.13-universal-unsigned.zip` 27,258,210 bytes, SHA-256 `d1662bda10d6618d154a523225d90802215c84f0c3c27473f031c6fe6b14659f`.
- **Final GitHub Actions macOS run `52516415008`** (0.1.13+17 with native ⌘ shortcuts + final docs): succeeded; final artifact `PixlGuard-macos-0.1.13-universal-unsigned.zip` 27,259,059 bytes, SHA-256 `afd008f8b568c14b35a2d89b77d38db3337db88c415de3bc8b355fc1324319f1`.
- **Builds/assets:** Android APK `versionCode 17` / `versionName 0.1.13` — 74,189,094 bytes, SHA-256 `bc2cfd9b3371cc1958dd0b7818534d649704fee6c7e13ea64a867d160d572217` (apksigner cert `349303c4…8f21`; aapt2 minSdk 26, targetSdk 36); Windows app `FileVersion 0.1.13+17`; setup EXE 13,548,001 bytes, SHA-256 `fbd150a51668c8c2cbfb9c69d19920a5b515f8e2672f4a443c9ad796b9ca1b26` (`FileVersion 0.1.13 beta`, `ProductVersion 0.1.13.17`); portable ZIP 16,189,093 bytes, SHA-256 `b6f5983d63c4f9bc201613c08b83dac77e08ea6cbe468231fbefe093f500417c`; macOS ZIP as above; `SHA256SUMS.txt` (4 entries) 411 bytes, SHA-256 `61b1552387921a86e4c7ab53d3c2161031feea37b3116d9c114142758904f677`. GitHub prerelease `v0.1.13`; release API digests match.
- **Live:** Worker deploy `8ef9c437-1aed-44ee-a26c-cc17f5bab312`, then `4253473b-e061-4f7d-9dca-448241655de1`; `GET /api/updates/android` and `/api/updates/windows` serve `version_code: 17`, `0.1.13`, hashes `bc2cfd9b…` / `fbd150a5…` and sizes 74189094 / 13548001; homepage/security/license updated to 0.1.13 with macOS card, 76 Flutter tests and macOS CI notes; all five v0.1.13 release asset URLs return 200. Public repo commit `3648017`.
- **Not executed:** launching or interacting with `PixlGuard.app` on a physical Mac (no Mac owned); live macOS Keychain prompts, Gatekeeper click-through, file-picker/TCC dialogs and cloud OAuth in a Mac browser; in-app update from 0.1.12 to 0.1.13 on physical Windows/Android (updater code unchanged; Windows service path verified in §24); App Store sandbox / Developer ID signing / notarization remain future work.

### Limitations

- macOS beta is unsigned/ad-hoc signed only (Gatekeeper warnings; right-click → Open or `xattr -cr` once), has no in-app updater and no Touch ID; App Sandbox is off for direct-download folder access; runtime UI on a physical Mac is unverified by the maintainer; Apple Developer Program certificate/notarization deferred. Windows installer/app remain unsigned; live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 27. Touch ID, Windows Hello & macOS in-app updates / 0.1.14 beta pass (2026-12-29)

### Request

"I want Touch ID ... Also Windows Hello. I want Touch ID and in app updater. Also Windows Hello."

### Implementation

- **Shared biometric contract (`lib/core/security/biometric_service.dart`):** `BiometricKind { androidBiometric, touchId, windowsHello }` + platform labels (display name, unlock action, waiting label, enable title/action, disable action, snack/stale-password messages). `BiometricService` keeps the existing `com.infinitepixelworks.pixlguard/biometric` MethodChannel contract (`status`, `isEnrolled`, `enable`, `unlock`, `disable`, `offerDismissed`, `dismissOffer`). `UnlockScreen` and `VaultDetailsScreen` now create the service on Android, macOS and Windows; the enable dialog and unlock button are platform-labelled, and Touch ID (Keychain `biometryCurrentSet`) / Windows Hello (Hello prompt + DPAPI blob) explanations replace the Android Keystore text on those platforms. Android's existing flow is unchanged.
- **Touch ID (macOS, `macos/Runner/MainFlutterWindow.swift`):** `LocalAuthentication` (`LAContext.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics)` + `evaluatePolicy` for enrollment) and Security framework generic-password items (service `com.infinitepixelworks.pixlguard.biometric`, account `vault_<vaultId>`) protected by `SecAccessControlCreateWithFlags(.biometryCurrentSet, kSecAttrAccessibleWhenUnlockedThisDeviceOnly)`. `isEnrolled` queries attributes with `kSecUseAuthenticationUIFail` (no prompt); `unlock` queries data with an `LAContext` whose `localizedReason` is set and `kSecUseAuthenticationContext` (one Touch ID prompt); cancel → `CANCELLED`, missing/invalidated item → `INVALIDATED` + delete, auth failed/lockout → `FAILED`, unavailable/none enrolled → typed errors. Offer-dismissed flags live in `UserDefaults`. No vault key material is stored; the returned password goes to the same Rust Argon2id unlock.
- **Windows Hello (Windows, `windows/runner/biometric_channel.{h,cpp}`, `flutter_window.{h,cpp}`, `CMakeLists.txt`):** new native runner channel for the same biometric contract. `UserConsentVerifier.CheckAvailabilityAsync` / `RequestVerificationAsync` (C++/WinRT, on a worker thread with MTA init) prompt for Windows Hello (face, fingerprint or PIN). On success the password is encrypted with current-user DPAPI (`CryptProtectData`, `CRYPTPROTECT_UI_FORBIDDEN`, description “PixlGuard Windows Hello”) and stored as `<vaultId>.dpapi` in `%LOCALAPPDATA%\Infinitepixelworks\PixlGuard\hello`; unlock prompts Hello, then decrypts with `CryptUnprotectData`. Offer-dismissed markers are `<vaultId>.dismissed`. Worker completions are marshalled to the platform thread via a private `WM_APP` message and a pending-completion map; the channel is created in `FlutterWindow::OnCreate` and drained in `MessageHandler`. CMake links `windowsapp.lib`, `crypt32.lib`, `shell32.lib`, `ole32.lib` and defines `_SILENCE_EXPERIMENTAL_COROUTINE_DEPRECATION_WARNINGS` for the SDK's C++/WinRT headers.
- **macOS in-app updater:** `UpdatePlatform.macos`, `AppInfo.macosUpdateManifestUrl` (`/api/updates/macos`), `UpdateInfo` accepts `zip_url` only on `https://github.com/bucks340/pixlguard/releases/download/…zip`, `parseMacosUpdateManifest`, `.zip` downloads, and `installMacOsUpdate` (Dart size + SHA-256 verification, then native `com.infinitepixelworks.pixlguard/update` `installMacOsUpdate`). `MainFlutterWindow.swift` re-verifies size + lowercase SHA-256 with `CryptoKit`, requires the ZIP inside `NSTemporaryDirectory()` and the running `.app` in a writable, non-`AppTranslocation` directory, extracts with `/usr/bin/ditto -x -k` into `.pixlguard-update-<uuid>` next to the app, validates `Contents/MacOS/PixlGuard` executable + `CFBundleIdentifier == com.infinitepixelworks.pixlguard` + `CFBundleVersion == expectedBuild`, then launches a detached `/bin/sh` helper that waits for the app PID to exit (TERM/KILL after ~15 s), moves the old bundle into the work directory, moves the new bundle into place, clears `com.apple.quarantine`, removes the work directory and opens the new app (restoring/reopening the old app if the swap fails). `SettingsScreen` shows the Updates card on macOS, describes the ZIP flow, shows a ready banner, waits ~0.9 s, then locks all vaults and calls `windowManager.destroy()` + `exit(0)` (test hook `quitAfterUpdate`); `CHECKSUM_MISMATCH` discards the ZIP, permission/location errors keep it for a retry and show the guidance message.
- **Desktop vault details renumbering:** on Windows/macOS Password 02 → Touch ID/Windows Hello 03 → synced-folder check 04 → Cloud sync 05 → Integrity 06; Android remains Biometric 03 → Cloud & backup 04 → Integrity 05. `_BiometricCard` now takes the service, available state, platform description and dynamic labels.
- **Worker/API:** `handleMacosUpdate` validates `MACOS_UPDATE_MANIFEST` (`version_code`, `version_name`, `zip_url` HTTPS GitHub release downloads ending `.zip`, lowercase SHA-256, `size_bytes` ≤ 300 MB; defaults for label/channel/notes/min version/beta end) and returns `platform: "macos"`, `zip_url`; route `GET /api/updates/macos`; `website/test/unit.test.mjs` adds valid/defaults/14 invalid cases + missing notes. `wrangler.jsonc` publishes build 18 / 0.1.14 for Android, Windows and macOS.
- **Version/packaging:** `0.1.14+18`; `AppInfo.versionName = '0.1.14'`, `buildNumber = 18`; `test/update_test.dart` fake next build bumped to 19; installer script 0.1.14/build 18 and v0.1.14 default paths.

### Verification

- **Local Windows:** `flutter analyze` clean; `flutter test` **89 passed** (new Touch ID/Windows Hello label/unlock/enroll tests, macOS manifest parsing, `installMacOsUpdate` checksum/channel/error-mapping tests, Settings macOS update-card quit/retry/checksum widget tests); `cargo test --workspace` 52; website `npm test` **18 passed**. `flutter build windows --release` compiled `biometric_channel.cpp` and produced `pixlguard.exe` `FileVersion 0.1.14+18`. Setup EXE `FileVersion 0.1.14 beta` / `ProductVersion 0.1.14.18` installed silently and uninstalled silently (exit 0, directory removed).
- **GitHub Actions macOS run `52520646812`** (commit `669602b`, final app code): `cargo test --workspace`, `flutter analyze`, 89 Flutter tests, `flutter build macos --release`, `lipo`/`codesign` inspection and ZIP upload all succeeded. `PixlGuard.app` is Mach-O universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, `Signature=adhoc`, `TeamIdentifier=not set`; artifact `PixlGuard-macos-0.1.14-universal-unsigned.zip` 27,405,618 bytes, SHA-256 `c76f02284c45f82b443b076d88f1851dee5313c2dd2f403b1cd622c670ea6128`.
- **Builds/assets:** Android APK `versionCode 18` / `versionName 0.1.14` — 74,205,474 bytes, SHA-256 `879e14f2b6e4e5042590898f7c1dbd7968142ad67bffe10243bd421656f42ec3` (apksigner cert `349303c4…8f21`; aapt2 versionCode 18/versionName 0.1.14); setup EXE 13,595,143 bytes, SHA-256 `555157e62cfdc39e806a3538f09e85d4c1825d2e14dce70e4fde8e5bc61f02f4`; portable ZIP 16,255,374 bytes, SHA-256 `1a3aba9ae10a3673ba9df991f8feea500e9495688a31b72cf8fbfcb389023db7`; macOS ZIP `PixlGuard-0.1.14-macos-universal-unsigned.zip` (renamed from workflow artifact) 27,405,618 bytes, SHA-256 `c76f02284c45f82b443b076d88f1851dee5313c2dd2f403b1cd622c670ea6128`; `SHA256SUMS.txt` (4 entries) 411 bytes, SHA-256 `ee8caf3cf36e437a599f488ea3b3863b035471c6e37d24497c10241b3121db22`. GitHub prerelease `v0.1.14`; release API digests match.
- **Live:** Worker deploy `e3ec4c96-4f53-4b82-8d06-4acae689b17c`, then `1fd4cb93-ce61-436a-8b95-2ce775f69935`, plus content deploy `4451cc42-720f-4479-8ead-95748787d92b` (security quick-unlock copy); `/api/updates/android`, `/api/updates/windows` and `/api/updates/macos` serve `version_code: 18`, `0.1.14` with hashes `879e14f2…`, `555157e6…`, `c76f0228…` and sizes 74205474, 13595143, 27405618; homepage/security/license updated to 0.1.14 with Touch ID/Windows Hello/macOS updater copy, 89 Flutter tests and 18 worker tests; all six release asset/tag URLs return 200. Public repo commit `323483b`.
- **Not executed:** Touch ID prompt, Keychain ACL behavior or the macOS update swap/relaunch on a physical Mac (no Mac owned); Windows Hello prompt on a physical Windows device configured with PIN/biometrics; live macOS cloud sign-in/Keychain prompts; live macOS Gatekeeper click-through.

### Limitations

- macOS remains ad-hoc signed only (Gatekeeper warnings; Keychain/Touch ID items may prompt or need re-enabling after an ad-hoc app replacement until Developer ID signing/notarization exists); App Sandbox is off; the macOS updater requires a writable non-translocated app folder; runtime UI/Touch ID/updater behavior on physical Macs is unverified by the maintainer. Windows Hello gates a DPAPI-encrypted password blob through the Hello prompt rather than a Hello-bound hardware key. Windows installer/app remain unsigned; live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 28. Styled macOS installer DMG / 0.1.15 beta pass (2026-12-29)

### Request

"Also a seamless macOS installer like .dmg"

### Implementation

- **DMG assets (`apps/pixlguard_flutter/macos/dmg/`):** `background.png` (660×420) and `background@2x.png` (1320×840) — paper/ink artwork with the reversed PixlGuard wordmark, kicker "PRIVACY. PROTECTED.", crop marks, pixel grid/fibres, two bracket drop zones at `(170,200)` and `(490,200)`, a pixel arrow between them, "DRAG PIXLGUARD INTO APPLICATIONS", helper line and "macOS 12+ · Universal · Apple silicon + Intel" footer. Generated locally with Pillow from the existing brand wordmark PNG and app fonts (no version text baked in, so the artwork is reusable across releases).
- **`build_dmg.sh`:** builds a volume icon from `Runner/Assets.xcassets/AppIcon.appiconset` with `iconutil` (best effort). Preferred path uses `dmgbuild` with `dmgbuild_settings.py`: UDZO/HFS+, volume `PixlGuard`, `files = [PixlGuard.app]`, `symlinks = {"Applications": "/Applications"}`, `icon_locations = {PixlGuard.app: (170, 200), Applications: (490, 200)}`, window `((100,100),(660,420))`, `background = background.png`, `icon = VolumeIcon.icns`, `icon-view`, `icon_size = 104`, `text_size = 12`, hidden toolbar/status/path/sidebar, `size = 220m`. `dmgbuild` writes `.DS_Store` directly via `ds_store`/`mac_alias` (no Finder AppleScript) and combines `background.png` + `background@2x.png` with `tiffutil` into `.background.tiff`. If `dmgbuild` is unavailable, the script falls back to `hdiutil create/attach` staging with app + Applications symlink, hidden `.background` artwork, volume icon and best-effort Finder AppleScript layout, then detach/convert/verify. Both paths finish with `hdiutil verify`.
- **Workflow (`.github/workflows/macos.yml`):** new "Install dmgbuild for styled DMG layout" step creates a temp venv and pip-installs `dmgbuild` (`continue-on-error: true` so the hdiutil fallback still works). Package step builds ZIP (`ditto`) and DMG (`bash macos/dmg/build_dmg.sh "$APP" "$DMG"`), writes SHA-256 files, mounts the DMG read-only and asserts `PixlGuard.app`, `Applications` symlink and background artwork (`.background.*` or `.background/background.png`), reports `.DS_Store` (`FINDER_LAYOUT`) and `.VolumeIcon.icns` state, lists the DMG root, detaches, writes a summary with both sizes/hashes/architecture/DMG contents, and uploads both artifacts plus `.sha256` files.
- **Version/packaging:** `0.1.15+19`; `AppInfo.versionName = '0.1.15'`, `buildNumber = 19`; `test/update_test.dart` fake next build bumped to 20; installer script 0.1.15/build 19 and v0.1.15 default paths. No application feature or Rust changes; no change to `MACOS_UPDATE_MANIFEST` semantics — the macOS in-app updater still points at the ZIP (`zip_url`), while the DMG is a manual installer asset.
- **First CI attempt (run `52525296923`):** dmgbuild successfully built the styled DMG (`.background.tiff` from HiDPI background), but the workflow's DMG content check only looked for `.background.png`/`.background/background.png` and failed; fixed the check to accept `.background.*` (run `52526782697`). The earlier plain-hdiutil run (`52523880958`) showed Finder AppleScript is unavailable on the headless runner, which motivated switching to `dmgbuild`.

### Verification

- **Local Windows:** `flutter analyze` clean; `flutter test` **89 passed** (fake next build 20); Rust 52; website `npm test` 18 passed. `flutter build windows --release` `FileVersion 0.1.15+19`; Android release APK `versionCode 19` / `versionName 0.1.15` (cert `349303c4…8f21`); setup EXE `FileVersion 0.1.15 beta`, `ProductVersion 0.1.15.19`, installed/uninstalled silently with exit 0.
- **GitHub Actions macOS run `52526782697`** (commit `f6455dc`) succeeded: Rust tests, `flutter analyze`, 89 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, DMG content checks and artifact upload. `PixlGuard.app`: universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`Signature=adhoc`, `TeamIdentifier=not set`). DMG contents from the read-only mount: `PixlGuard.app/`, `Applications -> /Applications`, `.background.tiff` (371,386 bytes), `.DS_Store` (16,388 bytes; Finder layout configured), `.VolumeIcon.icns` (146,364 bytes). Artifacts: DMG 28,120,064 bytes, SHA-256 `e179d7be261279b9532fc5c09f1505459113aa2bc2c17aa2fb3dceeadf6337be`; ZIP 27,405,576 bytes, SHA-256 `a1d198c0da124b6769f3808c5505b23e579cc43b84b0ea448db9300d5be6e085`.
- **Builds/assets:** Android APK `versionCode 19` / `versionName 0.1.15` — 74,205,478 bytes, SHA-256 `23b8223f94e00a094344afbfbca31611cef3d612a67df50106c0c3d6f80b8a6b`; setup EXE 13,595,411 bytes, SHA-256 `aaecebad9e178d96aa1db50db35be26b6dda53618aa16c16c9829a54746f042e`; portable ZIP 16,255,285 bytes, SHA-256 `f96fd00bb7c5b5d41df8e9b9e732dbda7cd1034499353fd7fc48d7efb2e17830`; macOS DMG `PixlGuard-0.1.15-macos-universal.dmg` 28,120,064 bytes, SHA-256 `e179d7be261279b9532fc5c09f1505459113aa2bc2c17aa2fb3dceeadf6337be`; macOS ZIP `PixlGuard-0.1.15-macos-universal-unsigned.zip` 27,405,576 bytes, SHA-256 `a1d198c0da124b6769f3808c5505b23e579cc43b84b0ea448db9300d5be6e085`; `SHA256SUMS.txt` (5 entries) 514 bytes, SHA-256 `ba40ca331722341ecb11d361e21e2856ce6c200ab67bbcfb7e7f31bc6f227543`. GitHub prerelease `v0.1.15`; release API digests match.
- **Live:** Worker deploy `c6214064-90b9-468f-8694-96de53105747`; `/api/updates/android`, `/api/updates/windows` and `/api/updates/macos` serve `version_code: 19`, `0.1.15` with hashes `23b8223f…`, `aaecebad…`, `a1d198c0…` and sizes 74205478, 13595411, 27405576; homepage/security/license updated to 0.1.15 with DMG installer buttons/hash, ZIP alternative/updater hash, DMG notes, 89 Flutter/18 worker tests; all six release asset/tag URLs return 200. Public repo commit `c7e92c2`.
- **Not executed:** opening the DMG in Finder on a physical Mac (no Mac owned; CI verified image integrity via `hdiutil verify`, read-only mount contents and presence of `.DS_Store`, `.background.tiff`, `.VolumeIcon.icns`), Gatekeeper click-through, Touch ID/Windows Hello prompts, macOS in-app update swap/relaunch on physical hardware.

### Limitations

- macOS remains ad-hoc signed only (DMG/ZIP app and DMG itself are not Developer ID signed/notarized; Gatekeeper warns, Keychain/Touch ID items may prompt or need re-enabling after an ad-hoc replacement until Developer ID signing exists); App Sandbox is off; the DMG is a manual installer and the in-app updater still requires a writable non-translocated app folder and uses the ZIP manifest; Finder presentation of the DMG is unverified on physical hardware by the maintainer. Windows Hello gates a DPAPI-encrypted password blob through the Hello prompt rather than a Hello-bound hardware key. Windows installer/app remain unsigned; live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 29. Clean Windows updates & desktop corner-mark removal / 0.1.16 beta pass (2026-12-29)

### Requests

1. "Old Windows builds are still installed on my computer. Can you find a way when installing an update to delete like the old one?"
2. "also remove on windows and mac app those corner things"
3. "the dmg installer looks good this tho so keep it" — the 0.1.15 styled DMG remains in 0.1.16.

### Implementation

- **Windows installer cleanup (`apps/pixlguard_flutter/windows/installer/pixlguard.iss`):**
  - `[InstallDelete]` removes `{app}\pixlguard.exe`, `{app}\*.dll` and `{app}\data\` (files and directories) before copying new files, so an update never mixes old/new payloads or leaves stale Flutter assets/plugins. `[UninstallDelete]` removes `{app}\data\`, `*.dll` and `pixlguard.exe` on uninstall.
  - New Pascal helpers: `NormalizeDir`, `UninstallerPathFromString`, `UninstallOtherPixlGuardCopies`, `CleanupUpdateCache`, plus `PrepareToInstall` and `CurStepChanged(ssPostInstall)`.
  - `PrepareToInstall` calls `UninstallOtherPixlGuardCopies({app})`: enumerates HKCU, HKCU32, HKCU64, HKLM, HKLM32, HKLM64 uninstall keys; requires `DisplayName` to contain `pixlguard` and `Publisher` to contain `infinitepixelworks`; skips entries whose install folder or uninstaller folder matches the target `{app}`; deduplicates uninstaller paths; runs old uninstallers with `/VERYSILENT /SUPPRESSMSGBOXES /NORESTART` (hidden, wait) so side-by-side old copies and their shortcuts/uninstall entry are removed before the new install.
  - `CleanupUpdateCache` runs after files are installed: deletes every file in `%TEMP%\updates` except the running Setup; if `{srcexe}` is in `%TEMP%\updates`, launches hidden `cmd.exe /c ping -n 4 127.0.0.1 >nul & del /f /q "<setup path>"` so the downloaded update installer deletes itself after Setup exits. Manual installers in Downloads are untouched; `%APPDATA%`/vaults/tokens are never touched.
- **Corner crop marks removed on Windows/macOS app UI:** `lib/core/widgets/app_page.dart` adds `dart:io show Platform` and only renders `CropMarks` when `cropMarks && !compact && !Platform.isWindows && !Platform.isMacOS`; `lib/features/welcome/welcome_screen.dart` only renders `CropMarks` when `width >= 700 && !isWindows && !isMacOS`. The full-bleed `PaperBackdrop` (gradient/fibres/grid/ledger rule) and all other layout remain; Android keeps crop marks on wide layouts. `test/backdrop_layout_test.dart` imports `dart:io`, keeps the 1264×1080 `PaperBackdrop` assertions for Welcome/AppPage, asserts `CropMarks` absent on Windows/macOS hosts and keeps the crop-mark-height assertion for other platforms.
- **Version/packaging:** `0.1.16+20`; `AppInfo.versionName = '0.1.16'`, `buildNumber = 20`; `test/update_test.dart` fake next build bumped to 21; installer script 0.1.16/build 20 and v0.1.16 default paths. The 0.1.15 styled DMG assets/settings/workflow remain unchanged; 0.1.16 produces a new DMG with the same layout and updated app/version.
- **First Windows test setup:** compiled with the cleanup code at 0.1.15 into a temp output for local upgrade tests, then the final 0.1.16 installer was compiled after the version bump. The cleanup test temporarily changed the real uninstall registry key/shortcuts; these were backed up beforehand (`.reg` export + `.lnk` copies) and restored after the temp-path tests.

### Verification

- **Local Windows installer tests:**
  - Same-folder upgrade: installed 0.1.14 to a temp target, planted `old_plugin.dll`, `data\old_stale.txt` and `data\flutter_assets\old\old.txt`, then installed the cleanup build to the same target. Result: exit 0, all three stale files removed, `pixlguard.exe` updated, single uninstall entry updated, `%TEMP%\updates\pixlguard-18.exe` removed by `CleanupUpdateCache` (confirmed in Setup log).
  - Side-by-side old copy: installed 0.1.14 into temp folder A, then the cleanup build into temp folder B. Result: exit 0, folder A removed by its silent old uninstaller before B was installed, only B’s uninstall entry remained, B uninstalled cleanly.
  - Real machine upgrade: the final 0.1.16 setup EXE was installed silently over the real installed `0.1.14+18` in `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0). Installed payload is 34 files (25 data files) and, apart from `unins000.exe/.dat`, exactly matches the 0.1.16 portable folder by name and size; `pixlguard.exe` `FileVersion 0.1.16+20`; registry shows one `PixlGuard 0.1.16 beta` entry at the real path; Start Menu and Desktop shortcuts target the real `pixlguard.exe`.
- **App tests:** `flutter analyze` clean; `flutter test` **89 passed** (fake next build 21 while `AppInfo.buildNumber` is 20; backdrop tests updated for desktop crop-mark removal); Rust workspace **52 passed**; worker **18 passed**.
- **macOS CI run `52530589613`** (commit `e3bad5f`) on `macos-15`: Rust tests, `flutter analyze`, 89 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG content checks and artifact upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed; DMG contents: `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store`, `.VolumeIcon.icns`. Artifacts: DMG 28,118,016 bytes, SHA-256 `b0f86aa0e22f5ddadbb479307a46cdefd43842214a4f0aba229c7d9886f95716`; ZIP 27,404,033 bytes, SHA-256 `f96d9382d3bfa575e6f3f96e570ca7f2b962c9f7bdecc7f50c3ebe8b355cb987`.
- **Builds/assets:** Android APK `versionCode 20` / `versionName 0.1.16` — 74,205,474 bytes, SHA-256 `84db00b000bc1f7adf9ea195c7f6952d10a4c4cf450aaba27afe7734f1b88a2e` (cert `349303c4…8f21`; aapt2 versionCode 20/versionName 0.1.16); setup EXE 13,597,083 bytes, SHA-256 `8a240d586859507024c0472b3ec42c91f88cdb9cd6d99c8f3d36807676e1eb3e` (`FileVersion 0.1.16 beta`, `ProductVersion 0.1.16.20`); portable ZIP 16,254,814 bytes, SHA-256 `6f9e6265f9efaa2ceecdd19581a99c77572aa3cf11bd1f4371d9c0f94a6a36cf`; Windows app `FileVersion 0.1.16+20`; macOS DMG `PixlGuard-0.1.16-macos-universal.dmg` 28,118,016 bytes, SHA-256 `b0f86aa0e22f5ddadbb479307a46cdefd43842214a4f0aba229c7d9886f95716`; macOS ZIP `PixlGuard-0.1.16-macos-universal-unsigned.zip` 27,404,033 bytes, SHA-256 `f96d9382d3bfa575e6f3f96e570ca7f2b962c9f7bdecc7f50c3ebe8b355cb987`; `SHA256SUMS.txt` (5 entries) 514 bytes, SHA-256 `c193f9cbd330c2a477dc256bd0c713fa2622e83150526b7ccdb19f8bd6187973`. GitHub prerelease `v0.1.16`; release API digests match.
- **Live:** Worker deploy `e624f8af-6e49-44ed-8adf-11308921dfb6`, then `e37b4b25-3ca8-401b-8790-f26ed1611ff4` (static assets); `/api/updates/android`, `/api/updates/windows` and `/api/updates/macos` serve `version_code: 20`, `0.1.16` with hashes `84db00b0…`, `8a240d58…`, `f96d9382…` and sizes 74205474, 13597083, 27404033; homepage/security/license updated to 0.1.16 with new hashes, Windows cleanup/corner-mark removal copy, DMG kept and 89 Flutter/18 worker tests; all six release asset/tag URLs return 200. Public repo commit `de0ee06`.
- **Not executed:** physical macOS Finder/UI check that corner marks are gone on a real Mac (covered by widget tests on Windows and macOS CI; macOS CI ran the updated backdrop test on a macOS host and passed), Finder DMG/Touch ID/updater swap on physical Macs, Windows Hello prompt on physical Windows hardware, SmartScreen click-through, physical Android device update.

### Limitations

- Windows installer/app remain unsigned; cleanup removes registered old PixlGuard copies (DisplayName/Publisher match) and the `%TEMP%\updates` cache, not arbitrary manually extracted portable folders or manual installers in Downloads. macOS remains ad-hoc signed only (DMG/ZIP/app without Developer ID/notarization; Gatekeeper warns and Keychain/Touch ID items may prompt after ad-hoc updates); the styled DMG is kept and is a manual installer while the in-app updater uses the ZIP manifest. Live Dropbox live-folder-sync verification, Android live provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 30. Android dialog keyboard layout fix / 0.1.17 beta pass (2026-12-29)

### Request

"also fix on android the page where you delete a vault and the keyboard comes uo is very weird"

### Root cause and implementation

- **Cause:** `AppDialog` pinned its header and action row and left only a `Flexible` body scroll viewport between them. On phones the delete-vault typed-confirmation dialog has a large header (serif title + subtitle), warning banner, prompt and autofocus text field. When the keyboard opened on Android, `Dialog` reduced the available height and the body scroll viewport collapsed to a thin strip (e.g. at 360×640 with a 280 dp keyboard the `TextField` sat entirely below the scroll viewport and behind the action row); large text scale and landscape also hid/clipped the field. Because the body was the only scroll region, Flutter's caret reveal could not expose the full decorated input either.
- **Fix (`apps/pixlguard_flutter/lib/core/widgets/app_dialog.dart`):**
  - `AppDialog` converted from `StatelessWidget` to `StatefulWidget` (public constructor/fields unchanged).
  - On compact viewports (`MediaQuery.sizeOf(context).shortestSide < 600`, covering Android phones in portrait and landscape) the dialog uses tighter insets/header/body/action padding, smaller icon/close button, `titleLarge` title and `bodySmall` subtitle; desktop spacing/typography is unchanged.
  - The header, divider and body now share one `SingleChildScrollView` under the `Flexible`, with the action row pinned below. When content fits, the scroll view shrink-wraps to the content (same visual result); when height is tight, the header scrolls with the body while actions remain reachable.
  - Focus/viewInsets handling: `_AppDialogState` listens to `FocusManager.instance` and `MediaQuery.viewInsets.bottom` in `didChangeDependencies`. When the keyboard is open and focus changes, it schedules a post-frame `Scrollable.ensureVisible(focus.context, alignment: 0.5)` (only if the focused node is owned by the dialog, checked by walking ancestors to the AppDialog element) and re-runs it after the 180 ms dialog inset animation using a cancellable `Timer` (disposed with the state). This centers the focused field so the whole input, not just the caret, stays clear of the action row and keyboard.
  - No changes to dialog actions/gating, delete-vault alias matching, Rust/core, vault format, crypto, network, permissions or updater.
- **Version/packaging:** `0.1.17+21`; `AppInfo.versionName = '0.1.17'`, `buildNumber = 21`; `test/update_test.dart` fake next build bumped to 22 (`0.1.0 beta 22`); Windows installer script 0.1.17/build 21 and v0.1.17 default paths. No new dependencies.
- **New regression tests (`test/dialog_keyboard_test.dart`):** builds the delete-vault typed-confirmation dialog (warning banner, prompt, autofocus `TextField`, Cancel / Delete vault forever actions) with the real Manrope/Fraunces/JetBrains Mono fonts and a simulated Android IME inset. Asserts no layout exceptions, that the full `TextField` stays inside the dialog scroll viewport above the pinned Cancel/Delete action row, and that both actions stay above the keyboard for: 390×844 + 320 keyboard; 360×640 + 280 keyboard; 390×844 at 1.4× text scale + 320 keyboard; 844×390 landscape + 180 keyboard.
- **First failing layouts observed before the fix:** 360×640 + 280 keyboard left the field at y=301–355 while the scroll viewport ended at y=272 (completely hidden/clipped); 390×844 at 1.4× text scale left the field at y=425–489 below the viewport ending at y=377; landscape 844×390 + 180 keyboard left the field at y=218–272 below the keyboard top at y=210. After the fix the focused field is scrolled fully into view in each case (e.g. 360×640: field y=212–266 inside viewport ending 272; 1.4×: field y=307–371 inside viewport ending 377; landscape: field y=62–116 above actions at y=147–165 and keyboard top 210).

### Verification

- **App/worker/Rust tests:** `flutter analyze` clean; `flutter test` **93 passed** (4 new dialog keyboard tests; fake next build 22 while `AppInfo.buildNumber` is 21); Rust workspace **52 passed**; website worker tests **18 passed**.
- **Android 15 emulator QA (release APK, 1080×2400 at 420 dpi):** installed `PixlGuard-0.1.17-android.apk` (signed by permanent cert `349303c4…8f21`), created `TestVault`, unlocked it, opened vault menu → **Delete vault…**, and the typed-confirmation dialog opened with the keyboard visible (`mInputShown=true`, IME frame top y=1499 px). UI hierarchy bounds: title y=334–460, subtitle y=468–602, warning banner y=702–844, “Type TestVault to confirm.” y=915–970, full `EditText` y=991–1132, **Cancel** y=1174–1300 and **Delete vault forever** y=1174–1300 — all visible above the keyboard with no clipping/overlap. Typing `TestVault` enabled **Delete vault forever**; tapping it deleted the vault and returned to the empty library. App uninstalled and emulator shut down afterwards.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.1.17+21`; setup EXE compiled with Inno Setup (`FileVersion 0.1.17 beta`, `ProductVersion 0.1.17.21`). The final setup was installed silently over the maintainer machine's real installed 0.1.16 at `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0); installed payload (32 files; 34 with `unins000.exe/.dat`) exactly matches the portable ZIP by name/size; `FileVersion 0.1.17+21`; single uninstall entry `PixlGuard 0.1.17 beta`; Start Menu and Desktop shortcuts point to the real install. Windows remains unsigned.
- **macOS CI run `52537404944`** (commit `a1c2d7b`) on `macos-15`: Rust tests (52), `flutter analyze`, 93 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG content checks and artifact upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG contents `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store`, `.VolumeIcon.icns`. Artifacts: DMG 28,125,696 bytes, SHA-256 `40c4bb76eec597de6fe04882da97e76c614163e283c695cf8f6c2959bcd63bad`; ZIP 27,408,938 bytes, SHA-256 `feb2053e41f0c1be025837550d123b3469aef75c932ac529e267717656bc7668`.
- **Builds/assets:** Android APK `versionCode 21` / `versionName 0.1.17` — 74,287,398 bytes, SHA-256 `5d1407ccfef47f9a65e88010d3fed6a67c4e3c72a1cc7753ae7301f50bf45140` (permanent cert `349303c4…8f21`); setup EXE 13,599,596 bytes, SHA-256 `d380d769d64e3d0a668000706852b7e901319a302bd94d649808b44c32523f6e`; portable ZIP 16,255,784 bytes, SHA-256 `6ce161299cd3315be51bde0a262c91668f410a3e193c8e4c50a167b3f37e7d68`; macOS DMG `PixlGuard-0.1.17-macos-universal.dmg` 28,125,696 bytes, SHA-256 `40c4bb76eec597de6fe04882da97e76c614163e283c695cf8f6c2959bcd63bad`; macOS ZIP `PixlGuard-0.1.17-macos-universal-unsigned.zip` 27,408,938 bytes, SHA-256 `feb2053e41f0c1be025837550d123b3469aef75c932ac529e267717656bc7668`; `SHA256SUMS.txt` (5 entries, LF) 514 bytes, SHA-256 `324c219d6aadcc3dc22ee207a6191dee4a8016a8272f6276094c60a4cca978c0`. GitHub prerelease `v0.1.17` published with all six assets; release API sizes/digests match.
- **Live/site:** manifests → `version_code: 21`, `0.1.17` for Android (`5d1407cc…`/74287398), Windows (`d380d769…`/13599596) and macOS (`feb2053e…`/27408938, `zip_url` ZIP; DMG kept as manual installer). Worker deployed `17dfd91c-228c-4e5f-b5ef-f4ffa1f4715c`; `/api/updates/{android,windows,macos}` serve build 21; homepage/security/license updated to 0.1.17 with new hashes, dialog keyboard fix and 93 Flutter/18 worker tests; all six release asset URLs and the tag URL return 200. Public repo commit `47e9c2c`.
- **Not executed:** physical Android device / third-party IME / foldable / split-screen checks; physical macOS Finder/UI, Touch ID and updater swap; Windows Hello physical prompt; Windows SmartScreen click-through. Widget tests cover the phone/landscape/large-text layouts and the Android emulator covered the stock Android 15 keyboard.

### Limitations

- UI-only change; no new security surface. The compact spacing applies to every shared `AppDialog` on phone-sized viewports (rename, change password, delete/unlock prompts), and on extremely short windows the header now scrolls with the body while actions stay pinned. Desktop spacing is unchanged. Android phones were exercised on the emulator only, not across every OEM keyboard/IME or physical device; Windows/macOS artifacts remain unsigned/ad-hoc signed as before. Live Dropbox/cloud-provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 31. Android landscape fixes & corner marks removed everywhere / 0.1.18 beta pass (2026-12-29)

### Request

"Also fix Android Horizontal And remove the corner things also from Android."

### Implementation

- **Corner crop marks removed everywhere:** deleted `CropMarks` and `_CropMarkPainter` from `lib/core/widgets/paper.dart`; removed `AppPage.cropMarks` flag/field and its `WelcomeScreen`/`AppPage` paint branches; removed `cropMarks: false` from `UnlockScreen`. `WelcomeScreen` and `AppPage` now paint only the full-bleed `PaperBackdrop` on every platform (no decorative corner marks anywhere; Android wide layouts no longer show them). `test/backdrop_layout_test.dart` asserts the full 1264×1080 `PaperBackdrop` on Welcome/AppPage with no `CropMarks` widget/import.
- **Android landscape (horizontal) fixes:**
  - **Welcome copy (`welcome_screen.dart`):** the non-compact (width ≥ 680) two-column card branch previously hardcoded desktop copy even on Android (`Choose where the encrypted vault folder lives…`, `stored on this PC`). It now uses the Android private-app-storage / device-storage copy in both compact and wide/landscape layouts.
  - **Explorer hints (`explorer_widgets.dart`):** desktop-only keyboard hints were appearing on Android in landscape/wide layouts: the visible `Ctrl F` key hint appeared when width ≥ 900, and tooltips included `(Ctrl+L)`, `(Ctrl+Shift+N)` and `(F5)`. Added `_showsKeyboardShortcuts` (`Platform.isWindows || Platform.isMacOS || Platform.isLinux`); Android shows plain `Lock vault` / `New folder` / `Refresh` tooltips and hides the search key hint. Hardware shortcuts remain active.
  - **Create vault autofocus (`create_vault_screen.dart`):** on Android with viewport height < 500 dp (phone landscape) the name field no longer autofocuses, so entering the screen does not immediately pop the keyboard over the form; tapping the field opens it normally. Portrait/tablet/desktop keep autofocus.
  - **Tight-keyboard dialog layout (`app_dialog.dart`):** when `compact && viewInsets.bottom > 0 && height - viewInsets.bottom < 360` dp, the dialog uses 6 dp vertical insets and a pinned slim single-line header (18 px title, 1-line ellipsis, leading icon, compact close button) above the single scrollable body; actions stay pinned with tighter padding. This keeps the delete-vault dialog title, full focused field and Cancel/Delete actions visible above the keyboard in phone landscape instead of scrolling the title away. `test/dialog_keyboard_test.dart` landscape case now asserts the title is visible above the field and actions.
- **Version/packaging:** `0.1.18+22`; `AppInfo.versionName = '0.1.18'`, `buildNumber = 22`; `test/update_test.dart` fake next build bumped to 23 (`0.1.0 beta 23`); installer script 0.1.18/build 22 and v0.1.18 default paths. No Rust/core, vault-format, crypto, network, permission, storage or updater changes.

### Verification

- **App/worker/Rust tests:** `flutter analyze` clean; `flutter test` **93 passed** (landscape dialog case checks title + input + actions; backdrop test checks full-height backdrop without corner marks; fake next build 23 while `AppInfo.buildNumber` is 22); Rust workspace **52 passed**; website worker tests **18 passed**.
- **Android 15 emulator QA (final release APK, 1080×2400 at 420 dpi, landscape locked via `cmd window user-rotation lock 1`):** installed final `PixlGuard-0.1.18-android.apk` (SHA-256 `2774a3f7965c7ecc43a9cd7f3c1363aba8a2146d695644eda1a99df470c998e5`, permanent cert `349303c4…8f21`):
  - Welcome landscape cards showed `Name the vault…private app storage` and `Add an exported .pixlguard backup folder from device storage` (Android copy, not desktop).
  - Tapping Create vault opened the form with `mInputShown=false` (no auto keyboard); created `HorizVault` and unlocked it (portrait/landscape) for the delete test.
  - Explorer landscape showed `Lock vault`, `New folder`, `Refresh` tooltips and no `Ctrl F` key hint; no Flutter errors in logcat.
  - Vault menu → **Delete vault…** in landscape: typed dialog opened with keyboard visible (`mInputShown=true`, IME frame top y=496 px); `Permanently delete this vault?` title + Close pinned at top, full `EditText` y=228–318 px, **Cancel** / **Delete vault forever** y=333–459 px — all above the keyboard with no clipping/overlap. App uninstalled and emulator shut down afterwards.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.1.18+22`; setup EXE compiled with Inno Setup (`FileVersion 0.1.18 beta`, `ProductVersion 0.1.18.22`). Final setup installed silently over the real installed 0.1.17 at `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0); installed payload (32 files; 34 with `unins000.exe/.dat`) exactly matches the portable ZIP by name/size; single uninstall entry `PixlGuard 0.1.18 beta`; shortcuts point to the real install. Windows remains unsigned.
- **macOS CI run `52542088429`** (commit `0202cf3`) on `macos-15`: Rust tests (52), `flutter analyze`, 93 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG content checks and upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG contains `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store`, `.VolumeIcon.icns`. Artifacts: DMG 28,128,256 bytes, SHA-256 `6aa340e8cb90c7938bcf4a620e425dade503eac8e56cd0347a8a755c3cc2c0a2`; ZIP 27,411,124 bytes, SHA-256 `1029b2c4e60771329fce475c74cea4cf71b3cba3d7e7ee483345ccd1193c1b8a`.
- **Builds/assets:** Android APK `versionCode 22` / `versionName 0.1.18` — 74,287,394 bytes, SHA-256 `2774a3f7965c7ecc43a9cd7f3c1363aba8a2146d695644eda1a99df470c998e5` (permanent cert `349303c4…8f21`); setup EXE 13,599,669 bytes, SHA-256 `82142368e92b7fa7ab691e083c155694e3f3cb4a74f059c5e4d23859e980ca23`; portable ZIP 16,254,678 bytes, SHA-256 `7dfcd27287eb3cdd118aa7f0f7bf8b5ef6a44db87d44c0b881525e85caf9d483`; macOS DMG `PixlGuard-0.1.18-macos-universal.dmg` 28,128,256 bytes, SHA-256 `6aa340e8cb90c7938bcf4a620e425dade503eac8e56cd0347a8a755c3cc2c0a2`; macOS ZIP `PixlGuard-0.1.18-macos-universal-unsigned.zip` 27,411,124 bytes, SHA-256 `1029b2c4e60771329fce475c74cea4cf71b3cba3d7e7ee483345ccd1193c1b8a`; `SHA256SUMS.txt` (5 entries, LF) 514 bytes, SHA-256 `4c27114861db1616990d16e2c0e1257daf37c6651298ced47ab5c78176e9a4fb`. GitHub prerelease `v0.1.18` published with all six assets; release API sizes/digests match.
- **Live/site:** manifests → `version_code: 22`, `0.1.18` for Android (`2774a3f7…`/74287394), Windows (`82142368…`/13599669) and macOS (`1029b2c4…`/27411124, `zip_url` ZIP; DMG kept as manual installer). Worker deployed `97351670-45f2-41d7-a91a-8664d0b89bf6`, then `2268285b-7d4f-4526-b72b-c2eea3222eb9`; `/api/updates/{android,windows,macos}` serve build 22; homepage/security/license updated to 0.1.18 with new hashes, Android landscape fixes, Android corner-mark removal and 93 Flutter/18 worker tests; all six release asset URLs and the tag URL return 200. Public repo commit `68476fd`.
- **Not executed:** physical Android device / third-party IME / foldable / split-screen landscape checks; physical macOS Finder/UI, Touch ID and updater swap; Windows Hello physical prompt; Windows SmartScreen click-through.

### Limitations

- UI-only change; no new security surface. The corner-mark removal applies to every platform and deletes the widget; the Android landscape changes are Android-only except the shared tight-keyboard dialog header, which applies to any compact viewport with the keyboard open and < 360 dp available height. Desktop layout is unchanged. The Create-vault autofocus change uses viewport height < 500 dp on Android only. Android landscape QA used the stock emulator keyboard/IME, not every OEM keyboard or split-screen mode. Windows/macOS artifacts remain unsigned/ad-hoc signed as before; live cloud-provider flows, OS virtual drive phases, independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.

## 32. Live folder sync for Google Drive & OneDrive / 0.1.19 beta pass (2026-12-29)

### Request

"I want the live scene with Drive and Do and Drive." (interpreted as: Live folder sync with Google Drive and OneDrive in addition to Dropbox.)

### Implementation

- **Provider-agnostic live-sync API (`lib/core/live_sync/live_sync_remote.dart`):** added `LiveSyncRoot` (account-relative `path` for display/Dropbox + optional stable provider folder `id`) and renamed live operations to `ensureLiveFolder`, `listLiveTree`, `listLiveFolders`, `createLiveFolder`, `uploadLiveFile`, `downloadLiveFile`, `deleteLivePath`; implemented by Dropbox, Google Drive and OneDrive providers. Upload now returns `RemoteEntry` metadata/fingerprint instead of `void`.
- **OAuth scopes and validation:** Google Drive scope changed from `drive.file` to `https://www.googleapis.com/auth/drive`; OneDrive from `Files.ReadWrite.AppFolder` to `Files.ReadWrite` (`cloud_oauth.dart`, setup hints/steps in `cloud_models.dart`). `CloudTokens.hasScope` checks exact scope tokens; `withAccount(..., requireLiveSyncScope: true)` rejects older Google/OneDrive tokens with a reconnect message and marks `needsReauth`, and token refresh preserves granted scope. Dropbox requires no scope check (Full Dropbox vs App folder is an app-level setting).
- **Database/model:** DB version 4→5 adds nullable `live_sync_pairs.remote_folder_id` (migration only for oldVersion==4; v<4 create-table already includes it). `LiveSyncPair` carries `remoteFolderId`; existing Dropbox rows/pairs stay path-based and valid.
- **Google Drive provider (`google_drive_provider.dart`):** live methods resolve the selected root folder by id (or `My Drive` path fallback), verify folder existence/type, list folders/tree with `md5Checksum`,size,modifiedTime, upload via resumable sessions with metadata fields (fallback GET if md5 missing), download/delete under folder ids, and mark Google Docs/Sheets/Slides/shortcuts (`application/vnd.google-apps.*` except folder) with `unsupportedReason` so they are skipped/counted instead of failing or being treated as deletions. Mirror methods remain under `My Drive/PixlGuard`.
- **OneDrive provider (`onedrive_provider.dart`):** live methods use the signed-in user's drive root/selected folder id (`/me/drive/items/{id}` + item-id path addressing for upload/session), verify root/folder types, list folders/tree with `quickXorHash`→`sha256Hash`→`sha1Hash`→`eTag`/`cTag` fingerprint, upload ≤100 MiB via `PUT /me/drive/items/{parentId}:/{name}:/content` and larger files via 10 MiB resumable sessions, fetch final item metadata, download/delete by item id, and mark packages/shortcuts unsupported. Mirror methods remain under `special/approot`.
- **Dropbox provider:** existing mirror/live path API retained; live methods wrap account-root paths and `uploadLiveFile` parses Dropbox FileMetadata `content_hash`/size/mtime/id from simple or chunked upload responses.
- **Engine/runner (`live_sync_engine.dart`):** removed Dropbox-only guard; resolves `cloudProviderFromId(pair.provider)` and its account, checks account id/needsReauth, gets the provider client as `LiveSyncRemote`, and calls `withAccount(provider, runner.run, requireLiveSyncScope: true)`. Runner uses `LiveSyncRoot(path: pair.remoteFolder, id: pair.remoteFolderId)`; uploads return provider fingerprints; conflict/delete/type-conflict logic unchanged with provider-labelled errors; unsupported native paths are skipped/counted and do not trigger local deletion while they occupy a previously synced path.
- **UI (`live_sync_screen.dart`, `vault_details_screen.dart`, `cloud_accounts_screen.dart`):** provider selector chips (Dropbox/Google Drive/OneDrive with connected status), per-provider account panel, generic remote folder picker (`listLiveFolders`/`createLiveFolder` via `withAccount(requireLiveSyncScope: true)`, navigation stack preserves folder ids), provider-labelled pair cards, confirmations, plaintext warnings and provider notes (reconnect/scope/native-skip guidance); “Live folder sync…” entry label in vault details; 0.1.18 results count shows `N unsupported skipped`.
- **Version/packaging:** `0.1.19+23`; `AppInfo.versionName = '0.1.19'`, `buildNumber = 23`; test fake next build 24 (`0.1.0 beta 24`); installer script 0.1.19/build 23 and v0.1.19 paths. No Rust/vault/crypto/updater changes.

### Verification

- **App/worker/Rust tests:** `flutter analyze` clean; `flutter test` **98 passed** (93 prior + provider folder-id/root tests in `live_sync_test.dart` + 3 `live_sync_provider_test.dart` tests against a fake `CloudHttp` transport: Google Drive live tree/folders/native-doc skip + upload md5 fingerprint; OneDrive live tree/folders/upload quickXorHash/eTag fallback; `cloud_test.dart` updated for new scopes and `CloudTokens.hasScope`); Rust workspace **52 passed**; website worker **18 passed**.
- **Android emulator smoke (final release APK `PixlGuard-0.1.19-android.apk`, SHA-256 `aa4ad55df4b906c517cc29ef45a2d9e7cfe84bbd24cdefd3025594fb572c756b`, 1080×2400 at 420 dpi):** installed, created/unlocked `CloudVault`, opened Security & integrity → **Live folder sync…**; provider chips for Dropbox, Google Drive and OneDrive (all “not connected”) and provider-specific account panel rendered; selecting Google Drive updated the account panel/connect prompt; no Flutter errors in logcat. No real OAuth client IDs/accounts were configured, so no live Drive/OneDrive transfer was exercised. App uninstalled and emulator shut down.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.1.19+23`; setup EXE compiled with Inno Setup (`FileVersion 0.1.19 beta`, `ProductVersion 0.1.19.23`). Final setup installed silently over the real installed 0.1.18 at `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0); installed payload (32 files; 34 with uninstaller) matches portable ZIP; one `PixlGuard 0.1.19 beta` uninstall entry; shortcuts updated. Windows remains unsigned.
- **macOS CI run `52550693268`** (commit `97be32c`) on `macos-15`: Rust tests (52), `flutter analyze`, 98 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG checks and upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG contains `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store`, `.VolumeIcon.icns`. Artifacts: DMG 28,196,352 bytes, SHA-256 `fa7ac8c7fe7feeb53c2170c79e477216ff94ff313809f56e67595771285b2f8f`; ZIP 27,493,692 bytes, SHA-256 `4230f9b3f0106b3191a62f9f3c9753165a2b26f9ecddb88c79b9551f558281c5`.
- **Builds/assets:** Android APK `versionCode 23` / `versionName 0.1.19` — 74,664,278 bytes, SHA-256 `aa4ad55df4b906c517cc29ef45a2d9e7cfe84bbd24cdefd3025594fb572c756b` (permanent cert `349303c4…8f21`); setup EXE 13,628,178 bytes, SHA-256 `b906b9f3501b2ab4b8387bd3cb952ed52a8e10427d7482835afdbab8dff5c737`; portable ZIP 16,292,746 bytes, SHA-256 `69c5298897c5a3bb0e7e15503bff2cbcf270cfe5ec8774cc786cec37e909d72a`; macOS DMG `PixlGuard-0.1.19-macos-universal.dmg` 28,196,352 bytes, SHA-256 `fa7ac8c7fe7feeb53c2170c79e477216ff94ff313809f56e67595771285b2f8f`; macOS ZIP `PixlGuard-0.1.19-macos-universal-unsigned.zip` 27,493,692 bytes, SHA-256 `4230f9b3f0106b3191a62f9f3c9753165a2b26f9ecddb88c79b9551f558281c5`; `SHA256SUMS.txt` (5 entries, LF) 514 bytes, SHA-256 `d5b2eaa6170feb82274403863c043ede7e6353019f0e873088c43127389c0a14`. GitHub prerelease `v0.1.19` published with all six assets; release API sizes/digests match.
- **Live/site:** manifests → `version_code: 23`, `0.1.19` for Android (`aa4ad55d…`/74664278), Windows (`b906b9f3…`/13628178) and macOS (`4230f9b3…`/27493692, `zip_url` ZIP; DMG kept as manual installer). Worker deployed `5ccabd4c-7822-471d-947e-dd525553eea9`, then `e125f7a9-42a7-4b85-840e-a3d248d09ca8`; `/api/updates/{android,windows,macos}` serve build 23; homepage/security/license updated to 0.1.19 with new hashes, live-sync provider/scope copy and 98 Flutter/18 worker tests; all six release asset URLs and the tag URL return 200. Public repo commit `e1e695e`.
- **Not executed:** live OAuth sign-in and transfer tests against real Google Drive/OneDrive/Dropbox accounts; Google OAuth app verification for a custom client ID using the restricted `drive` scope; physical Android devices/IME/foldables; physical macOS UI/DMG/Touch ID/updater swap; Windows Hello physical prompt; Windows SmartScreen click-through.

### Limitations

- Live folder sync remains foreground-only, single connected account per provider per pair, and **plaintext in the selected cloud folder**. Broad Google Drive `drive` / OneDrive `Files.ReadWrite` scopes let a connected token access files beyond the PixlGuard mirror folder while connected (documented in-app/docs; disconnect/revoke available). Existing Google Drive/OneDrive accounts must reconnect once; old Dropbox pairs keep working via nullable DB migration. Google Docs/Sheets/Slides/shortcuts and OneDrive packages/shortcuts are skipped, not converted; shared drives, duplicate Drive folder names and OneDrive name/quota restrictions remain limitations. Provider request/response logic is covered by fake-HTTP unit tests only, not real-account live verification; Windows/macOS artifacts remain unsigned/ad-hoc signed; independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.
## 33. Live-sync safety, deletion review, activity log and retries / 0.1.20 beta pass (2026-12-29)

### Request

"Add most important for now" / "Continue" — implement the highest-priority next feature: live-sync safety, activity log and retries.

### Implementation

- **Plan-then-apply runner (`lib/core/live_sync/live_sync_engine.dart`):** `LiveSyncPairRunner.buildPlan` snapshots both sides and computes `_SyncOp` lists (upload/download/conflict file ops, local/remote file deletes, remote/vault dir ensure, local/remote dir deletes) plus counts and a capped deletion preview without changing vault/cloud files; `applyPlan` executes the plan and builds the new per-path state. Existing type-conflict and unsupported-native-item rules remain. `LiveSyncPlan` exposes counts, `deletePreview` (max 30 labels) and `requiresConfirmation` (`deletions > 10 || hasFolderTreeDelete`). `run(token, confirmDeletions: false)` returns a pending-review result before applying destructive plans; `confirmDeletions: true` applies after a fresh plan (the engine always creates a new runner per manual/confirmed pass).
- **Engine/guard/activity/backoff (`live_sync_engine.dart`):** `LiveSyncEngine.syncAllEnabled` skips disabled/locked pairs, pairs with pending deletions and pairs whose `next_retry_at_ms` is in the future. `syncPair(pair, confirmDeletions, manual)` persists pending-review fields and logs `confirmation_required` events without changing files; on success clears pending/error/backoff, stores `last_synced_ms` and logs a `synced` event (zero-change passes included); pre-flight/operation errors store `last_error`/backoff and log an `error` event. `LiveSyncBackoff` retries only `CloudException` status 429 or 5xx (or `HTTP_429`/`HTTP_5xx`/network/timeout codes) and socket/timeout/HTTP/TLS/OS errors, with delays 30 s → 1 min → 5 min (capped) and `consecutive_failures` carried on the pair; 4xx/auth/reconnect errors are non-retryable. `liveSyncEventsProvider` exposes events to the UI.
- **Database/model (DB v5→v6):** `AppDatabase.open()` now delegates to `openAtPath` (test seam). Migration adds `live_sync_pairs.pending_deletions`, `pending_delete_paths` (JSON preview, default `[]`), `pending_has_folder_tree`, `consecutive_failures`, `next_retry_ms`; creates `live_sync_events` (id autoincrement, pair_id, vault_id, created_at_ms, result_type, uploaded/downloaded/conflicts/deletions/unsupported, confirmation_required, message) with pair/time and vault indexes. Fresh installs include the columns/table. Events are pruned to the newest 50 per pair on insert (`LiveSyncRepository.addEvent`) and explicitly removed with pair/vault deletion (plus FK cascade). `LiveSyncPair` carries the new fields with safe defaults; new `LiveSyncEvent`/`LiveSyncEventType` model with content-free `summary`.
- **UI (`live_sync_screen.dart`):** pair cards show `Review` / `Retrying` / `Error` status, “N deletions pending — automatic sync is paused until you review them” banner and a “N deletions pending — Review” button, retry banner with live countdown (`Retry in N s/min`, 1-second ticker while scheduled) and **Retry now**, error banner with retry note, and an **Activity** expander listing the newest 50 events (type, time, counts, short message). The deletion review dialog shows the threshold/folder-tree warning, bounded path preview, “and N more”, Cancel and destructive **Review & sync**; confirming re-plans and applies, Cancel leaves the pair paused. Manual **Sync now** uses the same dialog when a plan is destructive. Provider chips/folder picker/labels remain unchanged.
- **Version/packaging:** `0.1.20+24`; `AppInfo.versionName = '0.1.20'`, `buildNumber = 24`; test fake next build 25 (`0.1.0 beta 25`); installer script 0.1.20/build 24 and v0.1.20 defaults. No Rust/vault/crypto/OAuth-scope/updater changes.

### Verification

- **App/worker/Rust tests:** `flutter analyze` clean; `flutter test` **106 passed** (98 prior + 8 new in `test/live_sync_test.dart` using fake engine/remote: 11-deletion plan leaves both sides untouched and applies only with confirmation; folder-tree delete pauses at 2 deletions; native item skipped/retained; conflict plan non-destructive then applies keeping both copies on both sides; retry delays/timing; transient classification; DB v6 pair safety fields, 55→50 event pruning and delete cascade; v5→v6 migration defaults/events table). Rust workspace **52 passed**; website worker **18 passed**.
- **Android emulator limitation (final release APK `PixlGuard-0.1.20-android.apk`, SHA-256 `dc2e6ec91961a2a4e4adb08a7c1f9ce5a8750dd470fbbae5304cfe63dacaba1c`, 1080×2400 at 420 dpi):** installed and launched; the app window rendered a solid black surface with both host-GPU and `swiftshader_indirect` emulator modes while the launcher screenshot rendered normally. Reinstalling the 0.1.19 APK produced the same black app surface, so this is an emulator/host rendering limitation in this pass rather than a 0.1.20 regression. Logcat showed Impeller OpenGLES initialisation and no Flutter errors; pair-card/activity/review interactions were therefore not clicked through on the emulator and are covered by the runner/model/DB tests.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.1.20+24`; setup EXE compiled with Inno Setup (`FileVersion 0.1.20 beta`, `ProductVersion 0.1.20.24`). Final setup installed silently over the real installed 0.1.19 at `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0); installed payload (32 files; 34 with uninstaller) matches the portable ZIP; one `PixlGuard 0.1.20 beta` uninstall entry; Start Menu shortcut exists/updated. Windows remains unsigned.
- **macOS CI run `52558370124`** (commit `f93ba93`) on `macos-15`: Rust tests (52), `flutter analyze`, 106 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG checks and upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG contains `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff` (371,386 bytes), `.DS_Store` (16,388 bytes), `.VolumeIcon.icns` (146,364 bytes). Artifacts: DMG 28,258,304 bytes, SHA-256 `3178a73c3628d10549209e750c8d67afdbe77f004b103b4e2d60bd4e239f2a7c`; ZIP 27,541,835 bytes, SHA-256 `3cd6c4fb7a2cbdf1bfed46d90a2e261543fd428543911184458478dcc3ffdc1a`.
- **Builds/assets:** Android APK `versionCode 24` / `versionName 0.1.20` — 74,861,042 bytes, SHA-256 `dc2e6ec91961a2a4e4adb08a7c1f9ce5a8750dd470fbbae5304cfe63dacaba1c` (permanent cert `349303c4…8f21`); setup EXE 13,642,812 bytes, SHA-256 `86e6d5cc5d95ecea172d4c315a7282b067e136cc1697aa10be8e684f82095427`; portable ZIP 16,315,488 bytes, SHA-256 `f2cd908df76431e7d0d847c07d35c03fdb7b05ede75d6dd18dfba7cd598bc5c1`; macOS DMG `PixlGuard-0.1.20-macos-universal.dmg` 28,258,304 bytes, SHA-256 `3178a73c3628d10549209e750c8d67afdbe77f004b103b4e2d60bd4e239f2a7c`; macOS ZIP `PixlGuard-0.1.20-macos-universal-unsigned.zip` 27,541,835 bytes, SHA-256 `3cd6c4fb7a2cbdf1bfed46d90a2e261543fd428543911184458478dcc3ffdc1a`; `SHA256SUMS.txt` (5 entries, LF) 514 bytes, SHA-256 `5b7974dec4fad3a09d313e1a0b5e2a0b72434161f725fe318aac242f7ace7ea8`. GitHub prerelease `v0.1.20` published with all six assets; release API sizes/digests match.
- **Live/site:** manifests → `version_code: 24`, `0.1.20` for Android (`dc2e6ec9…`/74861042), Windows (`86e6d5cc…`/13642812) and macOS (`3cd6c4fb…`/27541835, `zip_url` ZIP; DMG kept as manual installer). Worker deployed `894b87d8-c290-43f4-afa6-d37bd9c728b4`, then `abdc5caf-688c-47f5-908e-093e44456a17`, then `0ae07fc7-387f-45ea-acb7-e32fc1308643` (Android manifest updated on the third deploy); `/api/updates/{android,windows,macos}` serve build 24; homepage/security/license updated to 0.1.20 with new hashes, deletion-review/Activity/retry copy and 106 Flutter/18 worker tests; `/api/status` still `sales_open: false`; all six release asset URLs and the tag URL return 200. Public repo commit `5e2ea5f`.
- **Not executed:** live OAuth sign-in and transfer tests against real Google Drive/OneDrive/Dropbox accounts; Google OAuth app verification for a custom client ID using the restricted `drive` scope; physical Android devices/IME/foldables; visual 0.1.20 emulator click-through of pair cards/activity (black app surface in this local emulator, reproduced on 0.1.19); physical macOS UI/DMG/Touch ID/updater swap; Windows Hello physical prompt; Windows SmartScreen click-through.

### Limitations

- Live folder sync remains foreground-only, single connected account per provider per pair, and **plaintext in the selected cloud folder**. Broad Google Drive `drive` / OneDrive `Files.ReadWrite` scopes let a connected token access files beyond the PixlGuard mirror folder while connected. The 0.1.20 deletion guard uses a fixed threshold (>10 deletions or any folder delete), not a per-pair setting; the bounded relative-path preview (≤30 labels) is stored only while a destructive pass awaits review, and activity stores the newest 50 content-free summaries per pair. Retry backoff applies only to 429/5xx/network failures and caps at 5 minutes; auth/reconnect errors remain non-retryable with reconnect guidance. Provider request/response and retry behavior are covered by fake-HTTP/fake-remote unit tests only, not real-account live verification. Windows/macOS artifacts remain unsigned/ad-hoc signed; independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.
## 34. Provider chip contrast, animated background-lock slider, version 0.2.0 (2026-12-29)

### Request

"The selected service like Dropbox, OneDrive, or Google Drive. When it's clicked in the live folder sync settings, you can't see the text anymore. Also make the version 0.2. And for the lock when app is backgrounded. Make it a cool animated slider."

### Implementation

- **Provider chip contrast (`lib/features/cloud/live_sync_screen.dart`):** renamed the private selector to public `LiveSyncProviderSelector` and gave every `ChoiceChip` explicit colours instead of relying on the stock chip theme: selected `selectedColor: c.primary`, label `c.onPrimary` weight 700, `showCheckmark: false`, border `c.primaryHover` 1.3; unselected `backgroundColor: c.surfaceAlt`, label `c.textSecondary`, border `c.borderStrong` 0.75; shape `Radii.sm`. The selected label can no longer match the selected surface in either theme.
- **Animated background-lock slider (`lib/core/widgets/lock_background_slider.dart`):** new `LockBackgroundSlider` (`value`, `onChanged`, semantic label) with a finite 420 ms `AnimationController` (driven on `didUpdateWidget` forward/reverse). `AnimatedBuilder` interpolates track gradient/border, thumb fill/border/icon colour, thumb horizontal travel (`LayoutBuilder`, 42×40 chamfered `TicketBorder` thumb with `Curves.easeOutBack`-free cubic glide and `sin(πt)` bounce scale), hover glow, pressed scale, and **STAY OPEN / LOCKED** caption opacities; `AnimatedSwitcher` (240 ms) rotates/scales `lock_open_rounded` ↔ `lock_rounded`. `_LockSliderTrackPainter` draws pixel ticks along top/bottom and a dashed centre rail; hover/exit/press handlers give desktop feedback; `Semantics(button, toggled, enabled, label, hint)` describes on/off behaviour. No repeating timer.
- **Settings wiring (`lib/features/settings/settings_screen.dart`):** the “Lock when app is backgrounded” trailing control is now `SizedBox(width: compact ? double.infinity : 212, child: LockBackgroundSlider(...))`; toggling still calls `settingsProvider.notifier.setLockOnBackground(value)` and persist errors still show the existing snackbar. The old `InkSwitch` class remains defined for compatibility but is no longer used by this row. `pixlguard_app.dart` background-lock/picker-deferral logic is untouched.
- **Version/packaging:** `0.2.0+25`; `AppInfo.versionName = '0.2.0'`, `buildNumber = 25`; test fake next build 26 (`0.1.0 beta 26`); installer script 0.2.0/build 25 and v0.2.0 default paths. No Rust/vault/crypto/DB-schema/OAuth/updater changes.

### Verification

- **App/worker/Rust tests:** `flutter analyze` clean; `flutter test` **108 passed** (106 prior + `test/live_sync_ui_test.dart` provider-chip contrast in dark/light themes with selected label `onPrimary` ≠ selected `primary`, no checkmark, unselected styling and tap callback; `test/lock_background_slider_test.dart` initial STAY OPEN/lock-open, mid-animation caption opacities between 0 and 1, final LOCKED/lock-closed, reverse toggle and exact final opacities). Rust workspace **52 passed**; website worker **18 passed**.
- **Android emulator limitation:** the local Android 15 emulator rendered a solid black app surface with both host-GPU and `swiftshader_indirect` modes, reproduced with the 0.1.19 APK (launcher screenshot rendered normally). No 0.2.0 emulator screenshot/click-through was produced; the release APK was built/verified at `versionCode 25` / `versionName 0.2.0` with the permanent release certificate (`349303c4…8f21`). Chip contrast and slider animation are covered by widget tests.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.2.0+25`; setup EXE compiled with Inno Setup (`FileVersion 0.2.0 beta`, `ProductVersion 0.2.0.25`). Final setup installed silently over the real installed 0.1.20 at `%LOCALAPPDATA%\Programs\PixlGuard` (exit 0); installed payload (32 files; 34 with uninstaller) matches the portable ZIP; one `PixlGuard 0.2.0 beta` uninstall entry; shortcuts updated. Windows remains unsigned.
- **macOS CI run `52562749129`** (commit `91f1bea`) on `macos-15`: Rust tests (52), `flutter analyze`, 108 Flutter tests, `flutter build macos --release`, `dmgbuild` install, ZIP + DMG build, `hdiutil verify`, read-only DMG checks and upload all succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG layout/assets unchanged from 0.1.15. Artifacts: DMG 28,258,816 bytes, SHA-256 `b0c582b86c3eb00f6dc57d85ff6e55b0e24b1765e8789bf988efb428789e56fa`; ZIP 27,542,723 bytes, SHA-256 `74d4b4b62845dfda83397bb01ce5cdfa8d0dc372ee57c873911e1c78e3730cf9`.
- **Builds/assets:** Android APK `versionCode 25` / `versionName 0.2.0` — 74,861,038 bytes, SHA-256 `e2747f153e63a5bba99f527825bb4d8e4a0a05678e66827d6b186de60ed3150c` (permanent cert `349303c4…8f21`); setup EXE 13,643,938 bytes, SHA-256 `1e3a3ca1fd4c78e6d008738e3a87bc6427e5e1c53dfa616c24abe81cab0412ee`; portable ZIP 16,315,115 bytes, SHA-256 `8ff9030fa4d71f05a29c49af3f8aa7b8babb23e46c381e28efc70a9978c5b5ae`; macOS DMG `PixlGuard-0.2.0-macos-universal.dmg` 28,258,816 bytes, SHA-256 `b0c582b86c3eb00f6dc57d85ff6e55b0e24b1765e8789bf988efb428789e56fa`; macOS ZIP `PixlGuard-0.2.0-macos-universal-unsigned.zip` 27,542,723 bytes, SHA-256 `74d4b4b62845dfda83397bb01ce5cdfa8d0dc372ee57c873911e1c78e3730cf9`; `SHA256SUMS.txt` (5 entries, LF) 509 bytes, SHA-256 `d7d524239c2bbd2d5127c9a0661b93f6f178509df42034a685dd2847471d005b`. GitHub prerelease `v0.2.0` published with all six assets; release API sizes/digests match.
- **Live/site:** manifests → `version_code: 25`, `0.2.0` for Android (`e2747f15…`/74861038), Windows (`1e3a3ca1…`/13643938) and macOS (`74d4b4b6…`/27542723, `zip_url` ZIP; DMG kept as manual installer). Worker deployed `c2f390a3-858d-42e7-b475-66b66eb4af1b`, then `b679dea0-e8db-430c-a8d3-ba7597571374`, then `1d725ced-d75b-48ac-bed2-ab709024795a`, then `3a540495-72b2-4d39-b3b4-de1fd4534aab` (the Windows/macOS manifest version fields lagged until the fourth deploy; live checks now show build 25 for all three); homepage/security/license updated to 0.2.0 with new hashes, provider-chip/slider copy and 108 Flutter/18 worker tests; `/api/status` still `sales_open: false`; all six release asset URLs and the tag URL return 200. Public repo commit `d8bbb48`.
- **Not executed:** visual click-through of the 0.2.0 chips/slider on a physical Android device or emulator (local emulator black-surface limitation); physical macOS UI/DMG/Touch ID/updater swap; Windows Hello physical prompt; Windows SmartScreen click-through; live OAuth/provider transfers against real accounts.

### Limitations

- UI-only release: the selected-chip fix changes colours/borders/typography only; the background-lock slider is a presentation replacement for `InkSwitch` and toggles the same persisted `lock_on_background` setting, so background-locking and picker-deferral behaviour are unchanged. Widget tests verify widget style/state and finite animation values, not rendered pixels or screen-reader traversal on a physical device; the slider has no separate reduced-motion branch beyond its short 420 ms duration. No per-provider account behaviour, live-sync engine logic, database schema, Rust, vault crypto, OAuth scopes or updater changed. Windows/macOS artifacts remain unsigned/ad-hoc signed; independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.
## 35. Website 0.2.0 polish pass (2026-12-29)

### Request

Follow-up polish pass on the public site after shipping 0.2.0 (no app/artifact change).

### Implementation

- **Layout/defects:** `.platform li` flex layout that split inline `<strong>`/`<code>` into separate columns was changed to block flow with absolutely positioned pixel squares; inline code/strong styling added. Security dossier `code { white-space: nowrap }` overflow fixed by wrapping code, `min-width: 0` on `.status-grid > *` and card text wrapping; cloud redirect URI wraps in `.hash-box`; mobile nav panel meets viewport edges ≤680 px; 404 page gained a mobile nav toggle; hamburger swaps to an X with open/close label, outside-click/Escape/resize close, and CTA no longer inherits dashed underline.
- **Facts/copy fix:** Android download row now reads `0.2.0 beta` / `74.9 MB` (matching build 25 APK 74,861,038 bytes); removed the literal `**Lock when app is backgrounded**` Markdown and stray backticks from `security.html`; replaced split inline math/list punctuation left over from history copy.
- **Hierarchy/scanability:** long release history on the homepage (per-platform version notes + full-width “What's new in 0.2.0 — and what remains from 0.1.20 and 0.1.19”) and the security page (builds/verification history `0.1.1 → 0.2.0`) moved into native `<details class="disclosure">` expanders while current release facts and the “not yet audited” caveat stay visible. Kicker typography restored to 10.5 px mono inline flow with balanced wrapping and non-breaking dot separators; section headings use `text-wrap: balance`; download meta uses `overflow-wrap: anywhere` + non-breaking units.
- **Accessibility/browser surfaces:** `--muted` darkened to `#6b6457` (AA on paper), themed caret/scrollbar/accent colours, bright focus outline on dark surfaces, reduced-motion also disables disclosure `+` transitions, shared polite live region for copy feedback with non-stacking timers, accessible names for external/summary controls, dead CSS removed. Brand-language kickers/italic serif headings kept as incumbent design authority (no redesign).

### Verification

- **Automated:** `npm test` in `website/` **18/18 passed**. Subagent headless-Chrome CDP checks at 360/390/768/1024/1280/1440/1920 px reported `scrollWidth === viewport` and zero overflowing elements on `/`, `/security`, `/license`, 404; 18/18 interaction checks passed (mobile nav open/close/fit, copy feedback, FAQ/disclosure toggles, anchors, alt text, single h1, accessible names, no stray markdown/backticks, no console errors). Copy-preservation word diff vs prior `HEAD` showed no prose lost (only the Android 0.1.20→0.2.0 / 74.2→74.9 MB fix and split-list punctuation).
- **Deploy/live:** Worker deployed `1b9fcbb3-8f22-482c-9943-3e6762fbefe0` (6 modified static assets); `/api/updates/{android,windows,macos}` still serve build 25 / 0.2.0 with the published hashes/sizes; live homepage/security contain the disclosures (“Verification history”, “What's new in 0.2.0”), mobile close icon and 108-test copy; `/api/status` `sales_open: false`. Public repo synced (`e2845fb` polish; docs `9ac7ec0`).

### Limitations

- Website-only pass; no app code, artifacts, release assets, manifests, Rust, vault or worker logic changed. Headless-Chrome/JS checks cover layout and interactions only; no physical iOS/Android browser or real screen-reader session was run, and brand-language kickers/italic serif headings were intentionally kept rather than redesigned.
## 36. Review fixes: truthful network copy, text scaling, touch targets, contrast and website pass / 0.2.1 (2026-12-31)

### Request

User ran `/unslop-anything review` on the app's first-run path (Welcome → Create vault → Unlock) and returning Dashboard, then asked: "fix the problems and the website too".

### Implementation

- **Privacy/network copy:** Welcome `_BeforeYouBegin` note "NO NETWORK / PixlGuard has no accounts, cloud sync, analytics, or remote services." → "NETWORK USE / No telemetry. PixlGuard connects only for cloud backup or live sync you set up, and for in-app updates."; removed Dashboard `_SecurityFooter` ("PRIVATE BY ARCHITECTURE" / "Offline · no network" stamp); Settings About `Network access` → "No telemetry · update check on Settings open", badges → "Vaults local-first / No PixlGuard account / Cloud is opt-in", footer → "LOCAL-FIRST, CLOUD OPT-IN". Actual updater/cloud behavior is unchanged.
- **Text scaling (`lib/app/pixlguard_app.dart`):** removed the `MediaQuery.textScaler.clamp(minScaleFactor: 0.9, maxScaleFactor: 1.3)` wrapper and its Windows-overlay Builder; the platform scale now passes through. Create vault's footer Row became a `Wrap` with the QuillSeal line on its own row; `inputDecorationTheme` helper/error max lines 2→4 / 3→4; `AppPage` subtitle 10.5→11 px and `maxLines: 2`. Before, Create vault overflowed 43 px at 390 px / 2.0 scale; after, all scoped screens + Settings render with zero overflow at 320/360/400 px and 390 px @ 1.3/2.0 in light/dark (font-loaded widget probe).
- **Android Back (`create_vault_screen.dart`, `unlock_screen.dart`):** after create -> `context.pushReplacement('/unlock/<id>?created=1')`; successful unlock -> `pushReplacement` for details / live-sync / explorer instead of `go`. GoRouter probe: before `canPop=false`, `handlePopRoute()=false` after both; with `pushReplacement` beneath home, `canPop=true` and Back returns to `/`.
- **Touch targets (`paper.dart`, `app_page.dart`, `app_theme.dart`, welcome/dashboard screens):** dense `InkButton` height 38→44; TextButton theme minimum height 38→44; `InkIconButton` enforces a 44 px minimum; `AppBackButton` 44; Welcome/Dashboard Settings 44; vault `PopupMenuButton` padding 12 (40→44); vault menu tooltip "Actions for <alias>". Probe measured zero sub-44 px controls across all five screens at every tested size/scale.
- **Light-theme contrast (`app_colors.dart`, `brand_mark.dart`, `welcome_screen.dart`):** `textMuted #766F62→#6B6457`, `warning #9A6319→#7A4E12`, `danger #B14730→#A03D27`, `stamp #B54A32→#AE432C`; brand tagline light `#766F62→#6B6457`; Welcome footer alpha 0.9 removed. New `test/review_regressions_test.dart` asserts ≥4.5:1 for secondary/muted on background/surface/surfaceAlt and warning/danger/stamp inks.
- **Captions and layout:** raised key captions 8.5–9.5 px → 10.5–11 px with lower tracking (Welcome option/note/kicker/footer/BetaEnded label, Dashboard library/index/last-opened/QuillSeal, Unlock kicker/or-use-password/path/stamp, `StatusPill` dense 10 / 10.5, `SectionLabel` 11, `BrandLockup` tagline 10.5, Settings About labels 11/badges 11/footer 11); Welcome start cards "STEP 01/02" → "OPTION 01/02"; Create vault compact (<680 px) stacks Storage location above Browse (fixes "Storage locati…" clipping at 360 px and 390 px @1.3); `friendlyPixlError` INTERNAL/default messages rewritten with cause/next step; Settings `_AboutRow`/`_TinyBadge` sizes adjusted.
- **Version:** `0.2.1+26`; `AppInfo.versionName = '0.2.1'`, `buildNumber = 26`; `test/update_test.dart` fake next build 27 (`0.1.0 beta 27`); installer 0.2.1/build 26 and v0.2.1 default paths. No Rust, vault, crypto, DB-schema, OAuth or updater changes.
- **Website (`website/public/`):** unslop-anything pass over home/security/license/404: hero chips "Vaults offline by default" / "No PixlGuard account"; "nothing in the app talks to the network" → "vault operations never touch the network"; hero plate `Network: Off by default`; FAQ beta answer rewritten to cover opt-in cloud/update network use; hero lede/og description changed to cloud backup/folder sync wording; removed "seamless" buzzword from release notes; `--stamp #a63d28`, `--brass #7a4e12`, `.hero-beta-sep var(--muted)` and `.text-link` vertical padding fix contrast/targets; removed `.feature:hover` lift and `.skip-link`/nav-underline layout-animating transitions (nav underline uses `transform: scaleX`); reduced interface em dashes; kept brand kickers/italic serif display words/technical dot metadata/button tactile hover as waivers (detector 119 hits → 88 before version bump; remaining are mostly brand waivers/al ready-removed rules). All 0.2.1 version/hash/download/current-release copy updated.

### Verification

- **App/worker/Rust:** `flutter analyze` clean; `flutter test` **111 passed** (108 prior + 3 new tests in `test/review_regressions_test.dart`); `cargo test --workspace` **52 passed**; `cargo fmt --check` clean; website `npm test` **18/18 passed**.
- **Widget-test probe:** font-loaded renders of Welcome, Create vault, Unlock, Dashboard and Settings at 320×700, 360×800, 400×860 and 390×844 at 1.3/2.0 text scale in light and dark: 0 exceptions/overflows, 0 controls below 44 px. GoRouter probe: `pushReplacement` keeps home beneath and system Back returns to `/`; the old `go` flow had `canPop=false`.
- **Website headless Chrome/CDP:** 375/768/1280/1920 px over `/index.html`, `/security.html`, `/license.html`, `/404.html`: `pageOverflow=0` everywhere, no unnamed controls, no clickable non-controls, `imgNoAlt=0`, one h1, positive tabindex 0, contrast failures 0 after token fixes (decorative marquee/plate-back clipping excluded as intentional). `npm test` 18/18.
- **Windows build/upgrade:** `flutter build windows --release` produced `pixlguard.exe` `FileVersion 0.2.1+26`; setup EXE `FileVersion 0.2.1 beta` / `ProductVersion 0.2.1.26`. Final setup installed silently over real installed 0.2.0 (exit 0); installed payload (32 files; 34 with uninstaller) matches the 0.2.1 portable ZIP; one `PixlGuard 0.2.1 beta` uninstall entry; shortcuts updated. Windows remains unsigned.
- **Android:** release APK `versionCode 26` / `versionName 0.2.1` — 74,860,834 bytes, SHA-256 `5f138081d0b2eebbfa8bef4dcfe5147cb7a774ed87295ddf121a790e7d9d1603`, signed with the permanent release certificate `349303c4…8f21`; `aapt2` minSdk 26 / targetSdk 36. Local emulator still shows a black app surface (same with older builds), so no emulator click-through; widget tests/probe cover the UI.
- **macOS CI run `53008744951`** (commit `faf3576`) on `macos-15`: Rust 52, analyze clean, 111 Flutter tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, read-only DMG checks and upload succeeded. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed. Artifacts: DMG 28,249,088 bytes, SHA-256 `7eee4a4a58f01bd39fc95b58ef8bccb4987f5a4b78d2c96a5d4129100f733156`; ZIP 27,534,499 bytes, SHA-256 `be1291a6c7fc56c23063633f27df54f321404ee4790ba90db6cde2c5e09943da`.
- **Builds/assets:** setup EXE 13,642,451 bytes, SHA-256 `f0174c906c0f3db25f519c42f2420b5e8e016786ca4d24bdb8bfbdbb83595bb8`; portable ZIP 16,316,529 bytes, SHA-256 `18e64ee81ffd22d3c83d9e1e2144f5cb4e73b48d9fff3e9a2efacf73dc7afc10`; `SHA256SUMS.txt` 509 bytes, SHA-256 `0b2923333263e0f323f893e6a14677211d9fb08f95be84e89785f9f56d16b426`. GitHub prerelease `v0.2.1` with all six assets; release API sizes/digests match.
- **Deploy/live:** manifests `/api/updates/{android,windows,macos}` serve build 26 / 0.2.1 with the published hashes/sizes; Worker deployed `7439286c-305d-4c90-99f0-0c28f48904c6`; `/api/status` `sales_open: false`; homepage/security/license serve 0.2.1 copy, hashes and 111-test count; six release asset URLs + tag URL return 200/206. Public repo synced (`__PUBLIC_COMMIT__`).

### Limitations

- Review fixes only; no Rust/vault/crypto/DB/OAuth/updater changes. Headless Chrome/widget tests cover layout, contrast, names and interactions, not physical devices or screen-reader speech; no physical Mac or Android device was available. Brand language on the website (tracked-caps kickers, italic serif accent words, technical dot metadata, tactile button hover) was deliberately kept rather than redesigned. Windows/macOS artifacts remain unsigned/ad-hoc signed; independent audit and paid launch remain pending; sales closed; beta ends 5 February 2027 23:59:59 UTC.
