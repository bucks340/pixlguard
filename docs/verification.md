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
| Flutter tests | `flutter test` | **19 passed** (helpers + Welcome widget tests desktop/phone/default window + 8 cloud-sync unit tests) |
| FRB bindings | `flutter_rust_bridge_codegen generate` (FRB 2.13.0) | Success; generated Rust/Dart committed |

Automated tests include: vault creation/opening, correct/incorrect passwords, storage confidentiality scans, Argon2id bounds, AEAD/HKDF/key wrap tests, file chunk tamper/reorder/remove/duplicate/truncate/append, boundary sizes, large multi-chunk files, folder imports/exports/merges/KeepBoth/Overwrite, rename/move/delete/search, password changes, integrity tampering in root/metadata/file layers, orphan cleanup, cancellation cleanup, auto-lock reaper, multiple vaults, chunked streaming import/export, lock cleanup of streaming sessions, folder listing for move picker, and golden format-v1 fixture compatibility.

## 2. Builds

| Artifact | Result |
|---|---|
| Windows debug `flutter build windows --debug` | Built (`build/windows/x64/runner/Debug/pixlguard.exe`) |
| Windows release `flutter build windows --release` | **Built** (`build/windows/x64/runner/Release/pixlguard.exe`, 147.0 s) and launched successfully |
| Android debug APK | **Built** (`app-debug.apk`, all three ABIs contain `librust_lib_pixlguard.so`) |
| Android release APK | **Built** (`app-release.apk`, 67.4 MB, arm64-v8a/armeabi-v7a/x86_64 Rust libraries verified inside APK) |
| Android release signing | **Development signing only** (template debug key). Configure production keystore before distribution. |
| Windows installer/MSIX | Not produced (portable Release folder is the artifact). |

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
- Biometric quick unlock (not implemented).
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
| External security audit | **Not performed — required before commercial release** |
| Production signing/installers | **Not configured** |
| Physical Android device testing | **Not performed** |
| Biometric quick unlock | **Not implemented (optional feature, honestly omitted)** |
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
- Features: custom paper-and-ink visual language matching the app (layered archive plate with engraved dial SVG, mini encrypted-file listing, feature cards with diagrams, app-workspace mockup, dark architecture/spec section, honest "audit pending / private preview" status, platforms, FAQ, closing seal), fully responsive.
- Hosting: **Cloudflare Workers Static Assets** via Wrangler 4.177.0 (`website/wrangler.jsonc`, asset directory `./public`).
- Deployed: **<https://pixlguard.infinitepixelworks.workers.dev>** (current deployment version ID `953ed9f1-e255-4575-8dff-adeedf4e620f`; `/security` also live). Company name is **Infinitepixelworks** across app, website and docs.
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
