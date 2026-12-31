# Changelog

All notable public releases of PixlGuard. The application source is currently private; this repository hosts release assets, documentation, the website source and the issue tracker.

## v0.2.1 — 31 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.2.1 beta (build 26)** is a review and accessibility pass over the Flutter app and website. It fixes privacy copy that contradicted the app's opt-in cloud accounts, live folder sync and updater, removes the Dashboard marketing footer, removes the 1.3× text-scale clamp, raises touch targets to at least 44 px, strengthens light-theme contrast, enlarges captions, stacks Storage location/Browse on phones, returns Android system Back to the vault library after create/unlock, and rewrites fallback error copy. The 0.2.0 provider chips/slider, 0.1.20 live-sync safety, 0.1.19 Drive/OneDrive live sync, 0.1.18 Android landscape fixes, 0.1.17 keyboard dialog fix, 0.1.16 clean Windows updates and styled macOS `.dmg` installer are retained.

### What's new in 0.2.1

- **Truthful network/cloud copy:** Welcome "NETWORK USE" note; Dashboard marketing footer removed; Settings About "No telemetry · update check on Settings open", badges "Vaults local-first / No PixlGuard account / Cloud is opt-in", footer "LOCAL-FIRST, CLOUD OPT-IN".
- **Text scaling without the clamp:** removed the 0.9–1.3 `MediaQuery.textScaler` limit; Create vault footer wraps, helper/error lines allow four lines, page subtitles wrap to two; layouts hold at 200% text (previously Create vault overflowed 43 px at 390 px / 2.0 scale).
- **Android Back:** Create vault and Unlock use `pushReplacement` so system Back returns to the vault library instead of exiting.
- **44 px targets:** dense/text/icon/back/settings buttons and vault menus are at least 44 px; menu tooltip names the vault ("Actions for Personal").
- **Light contrast & legibility:** darker muted/warning/danger/stamp inks (`#6B6457`/`#7A4E12`/`#A03D27`/`#AE432C`), footer alpha removed, key captions 10.5–11 px; regression test asserts ratios.
- **Phone layout/copy:** Storage location + Browse stack under 680 px; Welcome start choices labelled OPTION 01/02; fallback errors name failure and next step.
- **Website:** truthful opt-in privacy copy, hero plate "Network: Off by default", stronger stamp/brass/hero-separator contrast, removed feature-card hover lift and layout-animating CSS transitions, fewer interface em dashes, brand typography kept.
- **Version:** `0.2.1+26`; Android `versionCode` 26 / `versionName` 0.2.1; Windows `FileVersion` 0.2.1+26; setup EXE `FileVersion` 0.2.1 beta / `ProductVersion` 0.2.1.26. No Rust/vault/crypto/DB-schema/OAuth/updater changes; fake next build 27.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.2.1-android.apk` | 74,860,834 bytes | `5f138081d0b2eebbfa8bef4dcfe5147cb7a774ed87295ddf121a790e7d9d1603` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.2.1-macos-universal.dmg` | 28,249,088 bytes | `7eee4a4a58f01bd39fc95b58ef8bccb4987f5a4b78d2c96a5d4129100f733156` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.2.1-macos-universal-unsigned.zip` | 27,534,499 bytes | `be1291a6c7fc56c23063633f27df54f321404ee4790ba90db6cde2c5e09943da` |
| Windows 10/11 x64 — installer | `PixlGuard-0.2.1-windows-x64-setup.exe` | 13,642,451 bytes | `f0174c906c0f3db25f519c42f2420b5e8e016786ca4d24bdb8bfbdbb83595bb8` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.2.1-windows-x64.zip` | 16,316,529 bytes | `18e64ee81ffd22d3c83d9e1e2144f5cb4e73b48d9fff3e9a2efacf73dc7afc10` |

A `SHA256SUMS.txt` file (5 entries, 509 bytes) is attached to the release as well (`0b2923333263e0f323f893e6a14677211d9fb08f95be84e89785f9f56d16b426`). Earlier builds remain available under their own tags (`v0.2.0`, `v0.1.20`, `v0.1.19`, `v0.1.18`, `v0.1.17`, `v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 111 Flutter tests and 18 licensing-worker tests** passed; `cargo fmt --check` clean. New `test/review_regressions_test.dart` covers light-theme contrast ratios and fallback error copy.
- **Probes:** font-loaded widget probe at 320–400 px and 1.3/2.0 text scale in light/dark: 0 overflows/0 sub-44 px controls; GoRouter probe confirmed system Back returns to the library; headless Chrome checks at 375–1920 px on home/security/license/404: zero page overflow, unnamed controls, clickable non-controls, missing alts or contrast failures.
- **Windows upgrade:** final 0.2.1 setup installed silently over installed 0.2.0 with exit 0; installed payload matches the 0.2.1 portable ZIP, one `PixlGuard 0.2.1 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `53008744951`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. DMG 28,249,088 bytes / ZIP 27,534,499 bytes. Physical-Mac UI/Touch ID/updater swap was not exercised.
- **Android emulator limitation:** local emulator still renders a black app surface (reproduced with older builds); 0.2.1 UI was verified by widget tests/probe.
- **Not exercised:** physical Android/Windows/macOS UI, screen-reader traversal on a device, live OAuth/provider transfers, hardware biometrics, Windows SmartScreen, physical-Mac DMG/Touch ID/updater.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.**
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.2.0 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.2.0 beta (build 25)** fixes the selected **Dropbox / Google Drive / OneDrive** provider-chip text on the Live folder sync screen and replaces the background-lock switch with an animated **LOCKED / STAY OPEN** slider. The 0.1.20 live-sync safety pass, 0.1.19 Drive/OneDrive live sync, 0.1.18 Android landscape/corner-mark fixes, 0.1.17 delete-vault keyboard fix, 0.1.16 clean Windows updates and styled macOS `.dmg` installer are retained.

### What's new in 0.2.0

- **Readable selected provider chips:** the selected Dropbox/Google Drive/OneDrive chip on **Live folder sync** now uses solid primary ink with a high-contrast `onPrimary` label (light/dark themes), no checkmark, explicit border and unselected surface styling. Previously the selected label could match the filled chip colour and disappear.
- **Animated background-lock slider:** **Settings → Automatic locking → Lock when app is backgrounded** now uses a custom slider instead of the square switch: a chamfered thumb glides left/right with a small bounce and hover glow, the track fills with ink and cross-fades **STAY OPEN ↔ LOCKED**, the lock icon rotates/scales open ↔ closed, and custom-painted pixel ticks + a dashed rail match the paper-and-ink design. Tapping/clicking toggles the same persisted `lock_on_background` preference; semantics expose button, toggled state, label and hint.
- **Version 0.2.0:** moves from the 0.1.x line to **0.2.0** (build 25). Existing vaults, settings, cloud pairs, live-sync history (DB v6) and OAuth tokens carry over unchanged.
- **Build metadata:** `0.2.0+25`; Android `versionCode` 25 / `versionName` 0.2.0; Windows `FileVersion` 0.2.0+25; setup EXE `FileVersion` 0.2.0 beta / `ProductVersion` 0.2.0.25. No Rust core, vault format, crypto, database schema, OAuth-scope or updater changes; test fake next build bumped to 26.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.2.0-android.apk` | 74,861,038 bytes | `e2747f153e63a5bba99f527825bb4d8e4a0a05678e66827d6b186de60ed3150c` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.2.0-macos-universal.dmg` | 28,258,816 bytes | `b0c582b86c3eb00f6dc57d85ff6e55b0e24b1765e8789bf988efb428789e56fa` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.2.0-macos-universal-unsigned.zip` | 27,542,723 bytes | `74d4b4b62845dfda83397bb01ce5cdfa8d0dc372ee57c873911e1c78e3730cf9` |
| Windows 10/11 x64 — installer | `PixlGuard-0.2.0-windows-x64-setup.exe` | 13,643,938 bytes | `1e3a3ca1fd4c78e6d008738e3a87bc6427e5e1c53dfa616c24abe81cab0412ee` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.2.0-windows-x64.zip` | 16,315,115 bytes | `8ff9030fa4d71f05a29c49af3f8aa7b8babb23e46c381e28efc70a9978c5b5ae` |

A `SHA256SUMS.txt` file (5 entries, 509 bytes) is attached to the release as well (`d7d524239c2bbd2d5127c9a0661b93f6f178509df42034a685dd2847471d005b`). Earlier builds remain available under their own tags (`v0.1.20`, `v0.1.19`, `v0.1.18`, `v0.1.17`, `v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 108 Flutter tests and 18 licensing-worker tests** passed (106 prior + provider-chip contrast in dark/light themes with selected label `onPrimary` ≠ selected `primary`, no checkmark, unselected styling and tap callback; background-lock slider initial/mid/final caption opacities, lock-open ↔ lock-closed icons and reverse toggle; fake next build 26 while `AppInfo.buildNumber` is 25).
- **Windows upgrade:** final 0.2.0 setup installed silently over the installed 0.1.20 with exit 0; installed payload matches the 0.2.0 portable ZIP, one `PixlGuard 0.2.0 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52562749129`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Android emulator limitation:** the local emulator still rendered a black app surface with both host-GPU and software modes (reproduced with 0.1.19; launcher rendered normally), so the 0.2.0 chip/slider visuals were verified by widget tests rather than emulator screenshots.
- **Not exercised:** visual click-through of the 0.2.0 chips/slider on a physical Android device or emulator; live Google Drive/OneDrive/Dropbox sync against real provider accounts (provider logic is mock-tested only); physical Mac UI/DMG/Touch ID/updater swap; Windows Hello prompts; Windows SmartScreen.
- **UI-only change:** the selected-chip fix changes colours/borders/typography only; the slider replaces the visual control for the same persisted background-lock preference, so background-locking and picker-deferral behavior are unchanged. No Rust/vault/DB/OAuth/updater changes.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.20 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.20 beta (build 24)** adds **Live-sync safety, activity and retries** for Dropbox, Google Drive and OneDrive live folder sync. The 0.1.19 provider support, 0.1.18 Android landscape/corner-mark fixes, 0.1.17 delete-vault keyboard fix, 0.1.16 clean Windows updates and styled macOS `.dmg` installer are retained.

### What's new in 0.1.20

- **Plan-then-apply sync:** every pass snapshots both sides and computes the full plan (uploads, downloads, conflicts, deletions, folder creates/deletes, native skips) without changing vault or cloud files; only an accepted plan is applied.
- **Mass-deletion review guard:** a pass that would delete **more than 10 items** or **delete a folder** pauses instead of deleting. The pair card shows “N deletions pending — Review” with a bounded preview of affected paths; **Review & sync** re-plans against current files before applying, **Cancel** leaves the pair paused and **Remove** forgets it. Manual **Sync now** prompts the same way when its plan is destructive; smaller non-folder passes continue automatically.
- **Per-pair Activity log:** each pair has an Activity expander with the newest pass first and up to **50** remembered passes in SQLite `live_sync_events` (DB v6): result type, uploaded/downloaded/conflict/deleted/unsupported counts, short error/review message and timestamp; zero-change passes included. No file contents, keys, tokens or full provider responses are stored; events are deleted with the pair/vault.
- **Retry backoff:** HTTP 429, provider 5xx and network/socket failures retry automatically after **30 s → 1 min → 5 min** (then every 5 min), with a “Retry in …” countdown and **Retry now**; a successful pass clears the backoff. Sign-in/reconnect errors are not auto-retried and keep their reconnect guidance.
- **Database v6 and UI:** `live_sync_pairs` gains pending-review fields (`pending_deletions`, bounded `pending_delete_paths`, `pending_has_folder_tree`) and retry state (`consecutive_failures`, `next_retry_ms`); `live_sync_events` stores the bounded history; existing 0.1.19 pairs migrate with safe defaults. Pair cards show Review/Retrying/Error status, banners, countdown and Activity. Provider chips, folder picker and plaintext warnings are unchanged.
- **Build metadata:** `0.1.20+24`; Android `versionCode` 24 / `versionName` 0.1.20; Windows `FileVersion` 0.1.20+24; setup EXE `FileVersion` 0.1.20 beta / `ProductVersion` 0.1.20.24. No Rust core, vault format, crypto, OAuth-scope or updater changes; test fake next build bumped to 25.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.1.20-android.apk` | 74,861,042 bytes | `dc2e6ec91961a2a4e4adb08a7c1f9ce5a8750dd470fbbae5304cfe63dacaba1c` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.20-macos-universal.dmg` | 28,258,304 bytes | `3178a73c3628d10549209e750c8d67afdbe77f004b103b4e2d60bd4e239f2a7c` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.1.20-macos-universal-unsigned.zip` | 27,541,835 bytes | `3cd6c4fb7a2cbdf1bfed46d90a2e261543fd428543911184458478dcc3ffdc1a` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.20-windows-x64-setup.exe` | 13,642,812 bytes | `86e6d5cc5d95ecea172d4c315a7282b067e136cc1697aa10be8e684f82095427` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.20-windows-x64.zip` | 16,315,488 bytes | `f2cd908df76431e7d0d847c07d35c03fdb7b05ede75d6dd18dfba7cd598bc5c1` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`5b7974dec4fad3a09d313e1a0b5e2a0b72434161f725fe318aac242f7ace7ea8`). Earlier builds remain available under their own tags (`v0.1.19`, `v0.1.18`, `v0.1.17`, `v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 106 Flutter tests and 18 licensing-worker tests** passed (new tests: plan without mutation, >10-deletion and folder-tree review guards, confirmed apply, conflict apply, native-item skip retention, 30 s/1 min/5 min backoff timing and classification, DB v6 pair round-trip, 55→50 activity pruning, pair-delete cascade and v5→v6 migration; fake next build 25 while `AppInfo.buildNumber` is 24).
- **Windows upgrade:** final 0.1.20 setup installed silently over the installed 0.1.19 with exit 0; installed payload matches the 0.1.20 portable ZIP, one `PixlGuard 0.1.20 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52558370124`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Android emulator limitation:** the local emulator rendered a black app surface with both host-GPU and software modes (same black surface with 0.1.19; launcher rendered normally), so 0.1.20 pair-card/review/Activity UI was not clicked through on the emulator; the APK installed/launched with no Flutter errors and the new logic is covered by runner/model/DB tests.
- **Not exercised:** live Google Drive/OneDrive/Dropbox sync and retry/review behavior against real provider accounts (provider logic is mock-tested only), Google OAuth app verification for broadly shared client IDs using the restricted `drive` scope, physical Android devices/third-party keyboards, physical Mac UI/DMG/Touch ID/updater swap, Windows Hello prompts, Windows SmartScreen.
- **OAuth scopes:** unchanged from 0.1.19 — Google Drive full `drive`, OneDrive `Files.ReadWrite`; existing accounts reconnect once. The broader scopes let a connected token access files outside the PixlGuard mirror while connected; disconnect/reconnect and provider-side revocation remain available.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Deletion guard scope:** the threshold is fixed at >10 deletions or any folder delete in 0.1.20 (no per-pair setting); it is a review gate, not a replacement for cloud trash/backups, and the bounded relative-path preview is stored only while a deletion review is pending.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.19 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.19 beta (build 23)** adds **Live folder sync for Google Drive and OneDrive** alongside Dropbox. The 0.1.18 Android landscape fixes / corner-mark removal, 0.1.17 delete-vault keyboard fix, 0.1.16 clean Windows updates and styled macOS `.dmg` installer are retained.

### What's new in 0.1.19

- **Live folder sync supports Dropbox, Google Drive and OneDrive:** provider chips, dynamic account panel, generic cloud folder picker (root selection, New folder, stable folder ids), provider-labelled pair cards/confirmations/plaintext warnings, and an unsupported-skip count in results.
- **Google Drive live sync:** full `drive` scope so My Drive folders can be browsed; folder ids stored in `remote_folder_id` (DB v5); change detection via `md5Checksum`/size; resumable uploads; Google Docs/Sheets/Slides/shortcuts marked unsupported and skipped rather than failing or being treated as deletes.
- **OneDrive live sync:** `Files.ReadWrite` delegated scope so OneDrive folders can be browsed; Graph item-id addressing; simple uploads ≤100 MiB and 10 MiB resumable sessions; fingerprints from `quickXorHash` (with `sha256Hash`/`sha1Hash`/`eTag` fallback); packages/shortcuts skipped.
- **Dropbox live sync:** existing pairs remain valid (path-based, nullable `remote_folder_id` migration); uploads return server `content_hash` metadata.
- **OAuth scope change:** existing Google Drive/OneDrive accounts must reconnect once to grant the broader scopes; in-app setup steps and docs explain the broader-folder-access warning. Encrypted mirror paths (`My Drive/PixlGuard`, `Apps/PixlGuard`) are unchanged. Live folder sync remains foreground-only and plaintext in the chosen cloud folder.
- **Build metadata:** `0.1.19+23`; Android `versionCode` 23 / `versionName` 0.1.19; Windows `FileVersion` 0.1.19+23; setup EXE `FileVersion` 0.1.19 beta / `ProductVersion` 0.1.19.23. No Rust core changes; test fake next build bumped to 24.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.1.19-android.apk` | 74,664,278 bytes | `aa4ad55df4b906c517cc29ef45a2d9e7cfe84bbd24cdefd3025594fb572c756b` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.19-macos-universal.dmg` | 28,196,352 bytes | `fa7ac8c7fe7feeb53c2170c79e477216ff94ff313809f56e67595771285b2f8f` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.1.19-macos-universal-unsigned.zip` | 27,493,692 bytes | `4230f9b3f0106b3191a62f9f3c9753165a2b26f9ecddb88c79b9551f558281c5` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.19-windows-x64-setup.exe` | 13,628,178 bytes | `b906b9f3501b2ab4b8387bd3cb952ed52a8e10427d7482835afdbab8dff5c737` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.19-windows-x64.zip` | 16,292,746 bytes | `69c5298897c5a3bb0e7e15503bff2cbcf270cfe5ec8774cc786cec37e909d72a` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`d5b2eaa6170feb82274403863c043ede7e6353019f0e873088c43127389c0a14`). Earlier builds remain available under their own tags (`v0.1.18`, `v0.1.17`, `v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 98 Flutter tests and 18 licensing-worker tests** passed (new live-sync provider/root/folder-id tests and fake-HTTP Google Drive/OneDrive live browsing/upload/native-doc tests; OAuth scope/`hasScope` tests; fake next build 24 while `AppInfo.buildNumber` is 23).
- **Android emulator smoke:** Android 15, 1080×2400 at 420 dpi, final release APK — created/unlocked a vault and opened Security & integrity → Live folder sync…; Dropbox/Google Drive/OneDrive provider chips and provider-specific account status rendered, switching to Google Drive updated the panel with no Flutter errors. No real OAuth accounts configured, so no live provider transfer was exercised. App uninstalled and emulator shut down afterwards.
- **Windows upgrade:** final 0.1.19 setup installed silently over the installed 0.1.18 with exit 0; installed payload matches the 0.1.19 portable ZIP, one `PixlGuard 0.1.19 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52550693268`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Not exercised:** live Google Drive/OneDrive/Dropbox sync against real provider accounts (provider logic is mock-tested only), Google OAuth app verification for broadly shared client IDs using the restricted `drive` scope, physical Android devices/third-party keyboards, physical Mac UI/DMG/Touch ID/updater swap, Windows Hello prompts, Windows SmartScreen.
- **OAuth scopes:** Google Drive requests full `drive`; OneDrive requests `Files.ReadWrite`; reconnect existing Google Drive/OneDrive accounts once. The broader scopes let a connected token access files outside the PixlGuard mirror while connected; disconnect/reconnect and provider-side revocation remain available.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.18 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.18 beta (build 22)** fixes **Android landscape (horizontal) layout issues** and **removes the decorative corner crop marks from Android too** — the corner marks are now gone on every platform.

### What's new in 0.1.18

- **Corner crop marks removed everywhere:** the decorative L-shaped corner marks are deleted from the app (`CropMarks` widget removed; `AppPage` no longer has a `cropMarks` flag). The full-bleed paper/midnight backdrop, fibres, grid and ledger rule remain. Android wide layouts no longer show the marks.
- **Android landscape fixes:** Welcome cards use Android private-app-storage / device-storage wording instead of desktop copy (`this PC`, "Choose where…"); Explorer hides desktop keyboard-shortcut hints/tooltips (`Ctrl F`, `(Ctrl+L)`, `(Ctrl+Shift+N)`, `(F5)`) on Android; Create vault no longer auto-opens the keyboard on entry on an Android landscape phone; and short landscape dialogs pin a slim single-line title + close button above the scrollable body so the delete-vault dialog keeps its title, full input and Cancel/Delete actions above the keyboard.
- **Build metadata:** `0.1.18+22`; Android `versionCode` 22 / `versionName` 0.1.18 signed with the permanent release key; Windows `FileVersion` 0.1.18+22; setup EXE `FileVersion` 0.1.18 beta / `ProductVersion` 0.1.18.22. No Rust core changes; test fake next build bumped to 23.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.1.18-android.apk` | 74,287,394 bytes | `2774a3f7965c7ecc43a9cd7f3c1363aba8a2146d695644eda1a99df470c998e5` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.18-macos-universal.dmg` | 28,128,256 bytes | `6aa340e8cb90c7938bcf4a620e425dade503eac8e56cd0347a8a755c3cc2c0a2` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.1.18-macos-universal-unsigned.zip` | 27,411,124 bytes | `1029b2c4e60771329fce475c74cea4cf71b3cba3d7e7ee483345ccd1193c1b8a` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.18-windows-x64-setup.exe` | 13,599,669 bytes | `82142368e92b7fa7ab691e083c155694e3f3cb4a74f059c5e4d23859e980ca23` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.18-windows-x64.zip` | 16,254,678 bytes | `7dfcd27287eb3cdd118aa7f0f7bf8b5ef6a44db87d44c0b881525e85caf9d483` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`4c27114861db1616990d16e2c0e1257daf37c6651298ced47ab5c78176e9a4fb`). Earlier builds remain available under their own tags (`v0.1.17`, `v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 93 Flutter tests and 18 licensing-worker tests** passed (landscape dialog case asserts the tight pinned title + full input + actions; backdrop test asserts the full-height backdrop with `CropMarks` deleted; fake next build 23 while `AppInfo.buildNumber` is 22).
- **Android emulator QA (landscape, release APK):** Android 15, 1080×2400 at 420 dpi — Welcome showed Android on-device copy; Create vault opened with the keyboard hidden; Explorer showed plain Lock vault / New folder / Refresh tooltips and no `Ctrl F` hint; delete-vault dialog with keyboard shown (IME top y=496 px) kept title, full input (y=228–318 px) and Cancel/Delete actions (y=333–459 px) above the keyboard. App uninstalled and emulator shut down afterwards.
- **Windows upgrade:** final 0.1.18 setup installed silently over the installed 0.1.17 with exit 0; installed payload matches the 0.1.18 portable ZIP, one `PixlGuard 0.1.18 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52542088429`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Not exercised on physical hardware by the maintainer:** physical Android devices / third-party keyboards / foldables / split-screen; Finder UI/DMG presentation, Touch ID and the macOS update swap/relaunch on a physical Mac; Windows Hello prompts; Windows SmartScreen click-through.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.17 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.17 beta (build 21)** fixes the **Android delete-vault confirmation dialog when the keyboard opens** (and the same shared dialog shell on phones). The 0.1.16 Windows cleanup, desktop corner-mark removal and styled macOS `.dmg` installer are kept.

### What's fixed in 0.1.17

- **Delete-vault dialog keyboard layout:** on compact phone viewports the shared `AppDialog` uses compact spacing/type and puts its header + body in one scroll region above the pinned action row. When the keyboard opens or focus moves, it centers the focused field in the scroll area (immediately and after the inset animation), so the whole input field, warning banner and Cancel / Delete vault forever buttons stay visible above the keyboard without clipping or overlap. Rename, change-password and unlock-prompt dialogs benefit; desktop spacing/typography is unchanged.
- **Verified on Android 15 emulator (release APK):** created a vault, unlocked, used vault menu → **Delete vault…**; dialog stayed fully visible above the keyboard, typing the alias enabled deletion, and confirming removed the vault.
- **Retained from 0.1.16:** clean Windows updates (old payload wipe, silent removal of old registered copies in other folders, `%TEMP%\updates` cleanup and self-deleting update installer; vaults/settings untouched), no decorative corner crop marks on Windows/macOS, and the 0.1.15 styled macOS DMG installer.
- **Build metadata:** `0.1.17+21`; Android `versionCode` 21 / `versionName` 0.1.17 signed with the permanent release key; Windows `FileVersion` 0.1.17+21; setup EXE `FileVersion` 0.1.17 beta / `ProductVersion` 0.1.17.21. No Rust core changes; test fake next build bumped to 22.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Android 8.0+ | `PixlGuard-0.1.17-android.apk` | 74,287,398 bytes | `5d1407ccfef47f9a65e88010d3fed6a67c4e3c72a1cc7753ae7301f50bf45140` |
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.17-macos-universal.dmg` | 28,125,696 bytes | `40c4bb76eec597de6fe04882da97e76c614163e283c695cf8f6c2959bcd63bad` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.1.17-macos-universal-unsigned.zip` | 27,408,938 bytes | `feb2053e41f0c1be025837550d123b3469aef75c932ac529e267717656bc7668` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.17-windows-x64-setup.exe` | 13,599,596 bytes | `d380d769d64e3d0a668000706852b7e901319a302bd94d649808b44c32523f6e` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.17-windows-x64.zip` | 16,255,784 bytes | `6ce161299cd3315be51bde0a262c91668f410a3e193c8e4c50a167b3f37e7d68` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`324c219d6aadcc3dc22ee207a6191dee4a8016a8272f6276094c60a4cca978c0`). Earlier builds remain available under their own tags (`v0.1.16`, `v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 93 Flutter tests and 18 licensing-worker tests** passed (4 new `dialog_keyboard_test.dart` cases with real fonts at 390×844, 360×640, 1.4× text scale and 844×390 landscape; fake next build 22 while `AppInfo.buildNumber` is 21).
- **Android emulator QA:** Android 15, 1080×2400 at 420 dpi, release APK — the typed delete-vault dialog stayed visible above the shown keyboard (input y=991–1132 px, actions y=1174–1300 px, IME top y=1499 px); typing `TestVault` enabled deletion and confirming removed the vault. App uninstalled and emulator shut down afterwards.
- **Windows upgrade:** final 0.1.17 setup installed silently over the installed 0.1.16 with exit 0; installed payload matches the 0.1.17 portable ZIP, one `PixlGuard 0.1.17 beta` uninstall entry, updated shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52537404944`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Not exercised on physical hardware by the maintainer:** physical Android devices / third-party keyboards, Finder UI/DMG presentation, Touch ID and the macOS update swap/relaunch on a physical Mac; Windows Hello prompts; Windows SmartScreen click-through.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.16 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.16 beta (build 20)** makes **Windows updates clean up the old build** and removes the **decorative corner crop marks** from the Windows and macOS apps. The styled macOS `.dmg` installer from 0.1.15 is kept.

### What's new in 0.1.16

- **Windows updates remove the old build:** before copying, the installer deletes the previous `pixlguard.exe`, `*.dll` and `data\` folder from `%LOCALAPPDATA%\Programs\PixlGuard`; old registered PixlGuard copies from Infinitepixelworks in other folders are uninstalled silently (old shortcuts/uninstall entries removed, vaults/settings untouched); after install, stale files in `%TEMP%\updates` are removed and a downloaded update installer running from that cache deletes itself after Setup exits. Manual installers in Downloads are untouched; uninstall also removes the whole app payload.
- **Corner crop marks removed on Windows and macOS:** `AppPage` and `WelcomeScreen` no longer render the four small L-shaped crop marks on Windows/macOS. The full-bleed paper/midnight backdrop, fibres, grid, ledger rule and layout remain; Android keeps crop marks on wide layouts.
- **Styled macOS DMG kept:** `PixlGuard-0.1.16-macos-universal.dmg` keeps the 0.1.15 drag-to-Applications installer layout, background, volume icon and headless `dmgbuild` packaging; the ZIP remains for manual extraction and the in-app updater.
- **Build metadata:** `0.1.16+20`; Android `versionCode` 20 / `versionName` 0.1.16 signed with the permanent release key; Windows `FileVersion` 0.1.16+20; setup EXE `FileVersion` 0.1.16 beta / `ProductVersion` 0.1.16.20. No Rust core changes; test fake next build bumped to 21.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.16-macos-universal.dmg` | 28,118,016 bytes | `b0f86aa0e22f5ddadbb479307a46cdefd43842214a4f0aba229c7d9886f95716` |
| macOS 12+ — portable/updater ZIP, universal, unsigned/ad-hoc | `PixlGuard-0.1.16-macos-universal-unsigned.zip` | 27,404,033 bytes | `f96d9382d3bfa575e6f3f96e570ca7f2b962c9f7bdecc7f50c3ebe8b355cb987` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.16-windows-x64-setup.exe` | 13,597,083 bytes | `8a240d586859507024c0472b3ec42c91f88cdb9cd6d99c8f3d36807676e1eb3e` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.16-windows-x64.zip` | 16,254,814 bytes | `6f9e6265f9efaa2ceecdd19581a99c77572aa3cf11bd1f4371d9c0f94a6a36cf` |
| Android 8.0+ | `PixlGuard-0.1.16-android.apk` | 74,205,474 bytes | `84db00b000bc1f7adf9ea195c7f6952d10a4c4cf450aaba27afe7734f1b88a2e` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`c193f9cbd330c2a477dc256bd0c713fa2622e83150526b7ccdb19f8bd6187973`). Earlier builds remain available under their own tags (`v0.1.15`, `v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 89 Flutter tests and 18 licensing-worker tests** passed (backdrop tests updated for desktop crop-mark removal; fake next build 21 while `AppInfo.buildNumber` is 20).
- **Windows cleanup verified locally:** same-folder upgrade removed planted stale DLL/data/asset files and `%TEMP%\updates\pixlguard-18.exe`; side-by-side old copy in another temp folder was silently uninstalled before the new install; final 0.1.16 setup installed over the real installed 0.1.14 with exit 0, one `PixlGuard 0.1.16 beta` uninstall entry, installed payload matching the 0.1.16 portable folder, and updated Start Menu/Desktop shortcuts.
- **macOS CI build:** GitHub Actions `macos-15` (run `52530589613`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP + `dmgbuild` DMG, `hdiutil verify`, DMG content checks and upload. `PixlGuard.app` universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`); DMG keeps the 0.1.15 layout/background/volume icon.
- **Not exercised on physical hardware by the maintainer:** Finder UI/DMG presentation, Touch ID and the macOS update swap/relaunch on a physical Mac; Windows Hello prompts on physical Windows hardware; physical Android device update.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.15 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.15 beta (build 19)** adds a **styled macOS disk image installer (.dmg)**: open the disk image, drag **PixlGuard** onto **Applications**, eject and launch.

### What's new in 0.1.15

- **macOS installer DMG:** `PixlGuard-0.1.15-macos-universal.dmg` is a universal **x86_64 + arm64**, ad-hoc signed app in a Finder window with a custom PixlGuard paper/ink background, the app icon on the left, an **Applications** drop link on the right, a pixel arrow and drag instructions, plus a custom volume icon built from the app icon.
- **Headless styling in CI:** the GitHub Actions `macos-15` workflow installs `dmgbuild` (Python `ds_store`/`mac_alias`) in a temporary venv and generates window bounds, icon positions, HiDPI background (`.background.tiff`), `.DS_Store` and `.VolumeIcon.icns` without Finder AppleScript. It verifies the image with `hdiutil verify`, mounts it read-only and checks `PixlGuard.app`, `Applications -> /Applications`, background artwork, `.DS_Store` and `.VolumeIcon.icns`. A plain `hdiutil` fallback remains if `dmgbuild` is unavailable.
- **ZIP stays for the in-app updater:** `PixlGuard-0.1.15-macos-universal-unsigned.zip` and `GET /api/updates/macos` (`zip_url`) still power **Settings → Updates** on macOS; the DMG is the manual installer for new installs/reinstalls and is not referenced by the update manifest.
- **Version/build metadata:** `0.1.15+19`; Android `versionCode` 19 / `versionName` 0.1.15 signed with the permanent release key; Windows `FileVersion` 0.1.15+19; setup EXE `FileVersion` 0.1.15 beta / `ProductVersion` 0.1.15.19. No app feature or Rust core changes (all 0.1.14 Touch ID/Windows Hello/in-app-update features remain); test fake next build bumped to 20.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — installer disk image (.dmg), universal x86_64 + arm64, ad-hoc signed | `PixlGuard-0.1.15-macos-universal.dmg` | 28,120,064 bytes | `e179d7be261279b9532fc5c09f1505459113aa2bc2c17aa2fb3dceeadf6337be` |
| macOS 12+ — portable/updater ZIP, unsigned/ad-hoc | `PixlGuard-0.1.15-macos-universal-unsigned.zip` | 27,405,576 bytes | `a1d198c0da124b6769f3808c5505b23e579cc43b84b0ea448db9300d5be6e085` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.15-windows-x64-setup.exe` | 13,595,411 bytes | `aaecebad9e178d96aa1db50db35be26b6dda53618aa16c16c9829a54746f042e` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.15-windows-x64.zip` | 16,255,285 bytes | `f96fd00bb7c5b5d41df8e9b9e732dbda7cd1034499353fd7fc48d7efb2e17830` |
| Android 8.0+ | `PixlGuard-0.1.15-android.apk` | 74,205,478 bytes | `23b8223f94e00a094344afbfbca31611cef3d612a67df50106c0c3d6f80b8a6b` |

A `SHA256SUMS.txt` file (5 entries, 514 bytes) is attached to the release as well (`ba40ca331722341ecb11d361e21e2856ce6c200ab67bbcfb7e7f31bc6f227543`). Earlier builds remain available under their own tags (`v0.1.14`, `v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 89 Flutter tests and 18 licensing-worker tests** passed (0.1.15 is a packaging release; suite unchanged from 0.1.14).
- **macOS CI build:** GitHub Actions `macos-15` (run `52526782697`) passed Rust tests, Flutter analyze/tests, `flutter build macos --release`, ZIP and `dmgbuild` DMG creation, `hdiutil verify`, DMG content checks and upload. The DMG's read-only mount check confirmed `PixlGuard.app`, `Applications -> /Applications`, `.background.tiff`, `.DS_Store` (configured Finder layout) and `.VolumeIcon.icns`; `PixlGuard.app` is universal **x86_64 arm64**, bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`).
- **Not exercised on physical hardware by the maintainer:** opening the DMG in Finder on a Mac (CI verified image validity, mounted contents and layout files), Touch ID/Windows Hello prompts, and the macOS update swap/relaunch.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS DMG/ZIP are ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.14 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.14 beta (build 18)** adds **Touch ID on macOS**, **Windows Hello on Windows**, and **in-app updates on macOS**, alongside the existing Android/Windows quick unlock and Android/Windows in-app updaters.

### What's new in 0.1.14

- **Touch ID quick unlock (macOS):** after a password unlock, enable Touch ID for a vault. The password is stored in the login **Keychain** in an item protected by `biometryCurrentSet` (invalidated when enrolled fingerprints change); the Unlock screen shows **Unlock with Touch ID** and auto-prompts once, and **Security & integrity → Touch ID** shows status/disable. Password changes and vault deletion clear it. Ad-hoc signing caveat: replacing the app may prompt for Keychain access or require re-enabling Touch ID until Developer ID signing is added.
- **Windows Hello quick unlock (Windows):** per-vault **Unlock with Windows Hello** (face, fingerprint or PIN via `UserConsentVerifier`). After Windows Hello verifies you, the password is decrypted from a current-user **DPAPI**-protected file under `%LOCALAPPDATA%\Infinitepixelworks\PixlGuard\hello` and passed to the same Rust unlock. The DPAPI blob is gated by the Hello prompt, not hardware-bound to Hello; **Security & integrity → Windows Hello** shows status/disable, and password changes/deletion clear it.
- **In-app updates on macOS:** **Settings → Updates** checks `GET /api/updates/macos`, downloads the official universal ZIP, verifies size + SHA-256 in Dart and again in Swift, preflights/extracts the archive with `ditto`, then locks vaults and quits so a detached helper can swap `PixlGuard.app`, clear quarantine and reopen it. Requires a writable, non-translocated app folder (e.g. Applications); permission/location errors keep the verified ZIP for **Try again**. macOS 0.1.13 and earlier need one manual update to 0.1.14.
- **Desktop vault details layout:** Windows/macOS now list Password (02), Touch ID/Windows Hello (03), synced-folder check (04), Cloud sync (05) and Integrity (06); Android keeps Biometric unlock (03), Cloud & backup (04) and Integrity (05).
- **Build metadata:** `0.1.14+18`; Android `versionCode` 18 / `versionName` 0.1.14 signed with the permanent release key; Windows `FileVersion` 0.1.14+18; setup EXE `FileVersion` 0.1.14 beta / `ProductVersion` 0.1.14.18. No Rust core changes.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — universal x86_64 + arm64, unsigned/ad-hoc | `PixlGuard-0.1.14-macos-universal-unsigned.zip` | 27,405,618 bytes | `c76f02284c45f82b443b076d88f1851dee5313c2dd2f403b1cd622c670ea6128` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.14-windows-x64-setup.exe` | 13,595,143 bytes | `555157e62cfdc39e806a3538f09e85d4c1825d2e14dce70e4fde8e5bc61f02f4` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.14-windows-x64.zip` | 16,255,374 bytes | `1a3aba9ae10a3673ba9df991f8feea500e9495688a31b72cf8fbfcb389023db7` |
| Android 8.0+ | `PixlGuard-0.1.14-android.apk` | 74,205,474 bytes | `879e14f2b6e4e5042590898f7c1dbd7968142ad67bffe10243bd421656f42ec3` |

A `SHA256SUMS.txt` file (4 entries, 411 bytes) is attached to the release as well (`ee8caf3cf36e437a599f488ea3b3863b035471c6e37d24497c10241b3121db22`). Earlier builds remain available under their own tags (`v0.1.13`, `v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 89 Flutter tests and 18 licensing-worker tests** passed (new Touch ID/Windows Hello label + unlock/enroll tests, macOS manifest parsing, macOS updater checksum/channel/error tests, Settings macOS update card tests, worker `handleMacosUpdate` validation).
- **macOS CI build:** GitHub Actions `macos-15` (run `52520646812`) ran Rust tests, Flutter analyze/tests, `flutter build macos --release`, `lipo`/`codesign` inspection and ZIP packaging. `PixlGuard.app` is Mach-O universal (**x86_64 arm64**), bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`), with `rust_lib_pixlguard.framework` embedded.
- **Not exercised on physical hardware by the maintainer:** Touch ID prompts/Keychain ACL behavior and the macOS update swap/relaunch on a Mac, Windows Hello prompts on a Windows device configured with PIN/biometrics, and live macOS cloud sign-in/Keychain prompts. The code compiles, links and passes the automated tests in CI/local Windows builds.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS is ad-hoc signed only** (no Developer ID/notarization) — Gatekeeper warns on first launch and Keychain/Touch ID items may prompt after an ad-hoc update.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.13 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.13 beta (build 17)** adds **macOS support** — a universal (Apple silicon + Intel) unsigned beta app built and tested on GitHub Actions macOS runners — alongside the existing Windows and Android apps. Windows 0.1.10+ and Android beta 3+ receive 0.1.13 in-app via **Settings → Updates**; macOS is a manual download.

### What's new in 0.1.13

- **macOS beta (macOS 12+):** native macOS runner, Rust core built via Cargokit (`rust_lib_pixlguard.framework`, `x86_64` + `arm64`), SQLite FFI, `window_manager` lifecycle with close/minimise locking, native traffic-light title bar, `file_selector` pickers, drag-and-drop import, desktop conflict-copy scanning, native primary-modifier shortcuts (⌘F, ⇧⌘N, ⌘I, ⇧⌘I, ⌘L) with platform-aware tooltips, and “this Mac” wording.
- **macOS Keychain cloud tokens:** cloud OAuth tokens are stored as generic passwords in the user's login Keychain through a native `FlutterMethodChannel` (`MainFlutterWindow.swift`, `MacOsKeychainStore`); tokens never enter SQLite. Cloud accounts (Dropbox, Google Drive, OneDrive), encrypted-only mirror upload/restore, Dropbox live folder sync and encrypted folder/`.pxbackup` backups work on macOS through the shared Rust core.
- **macOS caveats:** **ad-hoc signed only** (no Apple Developer ID certificate or notarization yet — Gatekeeper warns; unzip, right-click `PixlGuard.app` → **Open**, or run `xattr -cr /Applications/PixlGuard.app` once). Not sandboxed (direct-download beta) so chosen vault folders remain accessible. **No in-app macOS updater** yet (Settings → Updates hidden; download future builds manually) and **no Touch ID**.
- **Rust vault import fix:** imports recreate a missing `.tmp` directory before writing temp objects/stream imports, so vaults copied or synced without the empty `.tmp` folder (including the golden format-v1 fixture in a fresh CI checkout) import correctly. No vault-format or cryptography changes.
- **Build metadata:** `0.1.13+17`; Android `versionCode` 17 / `versionName` 0.1.13 signed with the permanent release key; Windows `FileVersion` 0.1.13+17; setup EXE `FileVersion 0.1.13 beta` / `ProductVersion` 0.1.13.17.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| macOS 12+ — universal x86_64 + arm64, unsigned/ad-hoc | `PixlGuard-0.1.13-macos-universal-unsigned.zip` | 27,259,059 bytes | `afd008f8b568c14b35a2d89b77d38db3337db88c415de3bc8b355fc1324319f1` |
| Windows 10/11 x64 — installer | `PixlGuard-0.1.13-windows-x64-setup.exe` | 13,548,001 bytes | `fbd150a51668c8c2cbfb9c69d19920a5b515f8e2672f4a443c9ad796b9ca1b26` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.13-windows-x64.zip` | 16,189,093 bytes | `b6f5983d63c4f9bc201613c08b83dac77e08ea6cbe468231fbefe093f500417c` |
| Android 8.0+ | `PixlGuard-0.1.13-android.apk` | 74,189,094 bytes | `bc2cfd9b3371cc1958dd0b7818534d649704fee6c7e13ea64a867d160d572217` |

A `SHA256SUMS.txt` file (4 entries, 411 bytes) is attached to the release as well (`61b1552387921a86e4c7ab53d3c2161031feea37b3116d9c114142758904f677`). Earlier builds remain available under their own tags (`v0.1.12`, `v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; **52 Rust tests, 76 Flutter tests and 17 licensing-worker tests** passed (new macOS Keychain bridge round-trip and failure-path tests; page transitions cover macOS; fake next build 18 while `AppInfo.buildNumber` is 17).
- **macOS CI build:** GitHub Actions `macos-15` (run `52516415008`) ran Rust tests, Flutter analyze/tests, `flutter build macos --release`, `lipo`/`codesign` inspection and ZIP packaging. `PixlGuard.app` is Mach-O universal (**x86_64 arm64**), bundle ID `com.infinitepixelworks.pixlguard`, ad-hoc signed (`TeamIdentifier=not set`), with `rust_lib_pixlguard.framework` embedded. Interactive launch/UI on a physical Mac was not exercised by the maintainer.
- **Windows installer and build are unsigned.** SmartScreen may warn; verify the SHA-256 above. **macOS is ad-hoc signed only** (no Developer ID / notarization) — Gatekeeper warns on first launch.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.12 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.12 beta (build 16)** fixes the **maximized / full-screen Windows backdrop** where the bottom of the window had no paper texture and looked out of proportion. Delivered in-app to Android testers on 0.1.11 and Windows 0.1.11 testers via the Settings → Updates in-app updater.

### What's fixed in 0.1.12

- **Flat band / missing texture at the bottom of tall or maximized windows:** the Welcome/onboarding screen and the shared `AppPage` scaffold (Dashboard, Settings, Create/Unlock vault, vault details, cloud screens) placed `PaperBackdrop` and `CropMarks` in a `Stack` with the default loose fit inside a `Scaffold` body. `Scaffold` gives its body loose constraints, so the Stack shrink-wrapped to the short page content (~774 px) instead of the viewport; the paper gradient, fibres, pixel grid, double ledger rule and crop marks stopped there while the rest of the window showed flat `Scaffold` colour. The Explorer scaffolds had the same latent pattern.
- **Fix:** those Stacks now use `fit: StackFit.expand`, so the backdrop, fibres/grid texture, ledger rule and all four crop marks fill the entire window at any size. A 1920×1080 maximized window now has texture to the bottom edge and bottom crop marks in the real corners, with normal proportions.
- **Visual-only layout fix:** no Rust, vault-format, crypto, cloud, updater or data changes. 0.1.11's seamless title bar, custom pixel window controls, Settings placement, Windows in-app updates and all earlier features are unchanged.
- Build metadata: `0.1.12+16`, Android `versionCode` 16 / `versionName` 0.1.12, same permanent Android release key; Windows `FileVersion` 0.1.12+16; setup EXE `FileVersion` 0.1.12.16 / `0.1.12 beta`.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 — installer | `PixlGuard-0.1.12-windows-x64-setup.exe` | 13,547,307 bytes | `a8d2c724e33c491268583c0e3f05330b41353367a8f3fe366d08e19540d5cd3e` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.12-windows-x64.zip` | 16,189,223 bytes | `c5d11033a4e4c488df4cd10c77f27bbfa460c54c8d27f9229181435dc491ee27` |
| Android 8.0+ | `PixlGuard-0.1.12-android.apk` | 74,189,090 bytes | `418ef8f982aebe84a9fbe97be6c372581a4becd642e5569f8b090d64741a4c81` |

A `SHA256SUMS.txt` file (3 entries, 299 bytes) is attached to the release as well (`91a2db1ee7b4b58b94790c89ca7b6a11f6c7a6875b5393da26f146faf2104c01`). Earlier builds remain available under their own tags (`v0.1.11`, `v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; 52 Rust tests, **74 Flutter tests** and 17 licensing-worker tests passed. New `test/backdrop_layout_test.dart` pumps `WelcomeScreen` and `AppPage` at 1264×1080 with short content and asserts `PaperBackdrop`/`CropMarks` fill the full viewport. Test fake next build bumped to 17 while `AppInfo.buildNumber` is 16.
- **Runtime check:** Windows release build launched and maximized to 1920×1080; `PrintWindow` capture + pixel scan confirmed the old flat band from y≈774 is gone and texture/fibres/ledger rule reach the bottom edge, bottom crop marks at the real corners. Light-theme maximized capture was not separately taken (fix is theme-independent and widget-tested); diagnostics were removed before release.
- **Windows installer and build are unsigned.** No trusted code-signing certificate is configured, so SmartScreen may warn for the EXE installer and portable ZIP; verify the SHA-256 above. Windows in-app updates cannot verify a publisher signature yet — see `docs/updates.md`.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.11 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.11 beta (build 15)** makes the **Windows title bar seamless** with custom pixel-style window controls, and moves the Settings button out of the window-control corner. Delivered in-app to Android testers on 0.1.10 and to Windows 0.1.10 testers via the new in-app updater.

### What's new in 0.1.11

- **Seamless title bar:** the native Windows caption bar is hidden. The app's own paper (light) / midnight (dark) backdrop — gradient, fibres and pixel grid — reaches the top edge with no separate bar colour or seam. Page content and safe areas are padded below the 32 px caption strip, and top crop marks clear it.
- **Unique pixel window controls:** minimize, maximize/restore and close are custom PixlGuard pixel-grid glyphs matching the slab-pixel logo, with tooltips and semantic labels. Normal state is muted ink/paper; hover shows an ink/paper tile; close hovers vermilion with a contrasting glyph. Dragging, double-click maximize, right-click system menu and Windows 11 Snap Layouts work through window_manager/nativeapi.
- **Settings button moved:** on Dashboard and Welcome the Settings gear now sits beside the PixlGuard wordmark on Windows instead of at top-right beneath the minimize/maximize/close controls. Android placement is unchanged.
- **Startup polish:** the database-error screen uses the same caption overlay so it stays closeable; `setPreventClose(true)` is applied only after the database opens.
- **Visual-only Windows chrome change:** no Rust, vault-format, crypto, cloud, network, permission, database or updater logic changes. 0.1.10's Windows in-app updates and all earlier features are unchanged.
- Build metadata: `0.1.11+15`, Android `versionCode` 15 / `versionName` 0.1.11, same permanent Android release key; Windows `FileVersion` 0.1.11+15; setup EXE `FileVersion` 0.1.11.15 / `0.1.11 beta`.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 — installer | `PixlGuard-0.1.11-windows-x64-setup.exe` | 13.5 MB | `c4c7c30a01e72b0022d3efd7c6ebb8f56c2f27bbc1d72f8dd8eec9373297dd33` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.11-windows-x64.zip` | 16.2 MB | `24753315452766b7769e1ab9534b7ccc3fa124338146f3bb5f0603abf3cc5b7b` |
| Android 8.0+ | `PixlGuard-0.1.11-android.apk` | 74.2 MB | `215abf28320a0c3095e3f58a7005b76f7b731c8b06aec4135f1aa6ad93e9c46a` |

A `SHA256SUMS.txt` file (3 entries, 299 bytes) is attached to the release as well (`e4f3072d8186e0d6ad08b316c1eb44ec29c391efdacc30ac13ed7cb781b5a305`). Earlier builds remain available under their own tags (`v0.1.10`, `v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; 52 Rust tests, **72 Flutter tests** and 17 licensing-worker tests passed (new `windows_title_bar_test.dart`: top padding reserved, Minimize/Maximize/Close tooltips in dark and light themes, disabled overlay untouched). Test fake next build bumped to 16 while `AppInfo.buildNumber` is 15.
- **Visual check:** Windows release build captured with `PrintWindow` — backdrop reaches top edge with no band, pixel caption glyphs render, content starts below the strip, Settings gear beside the brand. A padding bug caught in the first capture was fixed before release. Hover/drag/double-click/Snap Layouts click-through and light-theme desktop screenshot were not exercised on a physical machine.
- **Live Windows updater probe:** against the deployed `/api/updates/windows` manifest and real GitHub v0.1.11 setup EXE, the Windows updater service fetched 0.1.11, downloaded 13,547,712 bytes with progress, verified length + SHA-256, launched Setup silently with `/AUTOUPDATE=1`, installed `pixlguard.exe` FileVersion 0.1.11+15 into `%LOCALAPPDATA%\Programs\PixlGuard`, relaunched the app, and silent uninstall removed the install.
- **Windows installer and build are unsigned.** No trusted code-signing certificate is configured, so SmartScreen may warn for the EXE installer and portable ZIP; verify the SHA-256 above. Windows in-app updates cannot verify a publisher signature yet — see `docs/updates.md`.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.10 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.10 beta (build 14)** adds **in-app updates on Windows**, matching Android's Settings → Updates flow. Delivered in-app to Android testers on 0.1.9 beta.

### What's new in 0.1.10

- **Windows in-app updates:** open **Settings → Updates** (or tap **Check for updates**). The app checks `GET /api/updates/windows`; when a newer beta exists it shows version, build and size with **Download & install**. It downloads the official `PixlGuard-<version>-windows-x64-setup.exe` with a progress bar, verifies file size + SHA-256 in Dart, then launches it silently as a per-user install (`/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CLOSEAPPLICATIONS /FORCECLOSEAPPLICATIONS /AUTOUPDATE=1`). The installer closes PixlGuard if needed, replaces the files in `%LOCALAPPDATA%\Programs\PixlGuard` and relaunches the new build automatically. Vaults, settings and cloud tokens are untouched.
- **No Android-style permission step on Windows:** the installer is per-user (`PrivilegesRequired=lowest`) so there is no admin/UAC prompt. A failed SHA-256 check discards the download and offers **Try again**.
- **Checks are still opt-in/foreground:** opening Settings runs a silent check; **Check for updates** runs it on demand; downloads/installs require **Download & install**. Nothing runs in the background.
- **Portable ZIP users:** running the update installs the per-user copy and launches it; the old portable folder can be deleted.
- **Bootstrap:** the Windows updater first ships in 0.1.10 (build 14); older Windows builds/portable ZIPs need one manual update to 0.1.10 first (installer or ZIP). Later Windows releases install in-app.
- **Trust note:** the Windows app and installer are **unsigned** during beta, so Windows in-app updates cannot verify a publisher signature; integrity relies on HTTPS to the Worker + GitHub, strict manifest validation (GitHub release `.exe` URL, size, SHA-256) and the manifest SHA-256 itself. A trusted code-signing certificate is still needed. See `docs/updates.md`.
- **Server:** new `GET /api/updates/windows` endpoint with strict validation, configured by `WINDOWS_UPDATE_MANIFEST`; Android manifest now serves build 14.
- **Installer:** Inno Setup script updated to 0.1.10/build 14 with an `IsAutoUpdate` relaunch entry; silent install + `/AUTOUPDATE=1` relaunch verified.
- Build metadata: `0.1.10+14`, Android `versionCode` 14 / `versionName` 0.1.10, same permanent Android release key; Windows `FileVersion` 0.1.10+14; setup EXE `FileVersion` 0.1.10.14 / `0.1.10 beta`.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 — installer | `PixlGuard-0.1.10-windows-x64-setup.exe` | 13.5 MB | `30895db814c9a1bc867dcefddfb7da5687c9379011f8b9db04272c6e7a3324d0` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.10-windows-x64.zip` | 16.2 MB | `f71e981eff24f949ea2ef000d839a9f9e6153598f89f342e17e91498d24d57bc` |
| Android 8.0+ | `PixlGuard-0.1.10-android.apk` | 74.2 MB | `e61b190af9cc80eb58ae58e2b4fdfa52074a36c128678d9350b6add71d60f92d` |

A `SHA256SUMS.txt` file (3 entries, 299 bytes) is attached to the release as well (`1d548f472df79d2bc981579bab57aad3657fab93633b5961de293ee8bc9e64a3`). Earlier builds remain available under their own tags (`v0.1.9`, `v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; 52 Rust tests, **70 Flutter tests** and **17 licensing-worker tests** passed (new Windows manifest/update-card/installer-guard tests and `handleWindowsUpdate` worker tests). Installer silent auto-update relaunch tested (`/AUTOUPDATE=1`); setup EXE is `NotSigned`.
- **Not yet exercised:** live Windows in-app update from 0.1.10 to a newer release against the deployed manifest (bootstrap means the first live Windows update will be 0.1.10 → next beta); live Android update to 0.1.10; physical-device click-through of the Windows Settings card.
- **Encrypted cloud accounts** remain manual/single-writer and encrypted-only; Dropbox live folder sync remains foreground-only, Dropbox-only, plaintext to the paired Dropbox folder, and awaiting real-account verification.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows installer and build are unsigned.** No trusted code-signing certificate is configured, so SmartScreen may warn for both the EXE installer and the portable ZIP; verify the SHA-256 above before running. Windows in-app updates therefore cannot verify a publisher signature yet — see `docs/updates.md`. In-app updates are available on Android (beta 3+) and Windows (0.1.10+); biometric unlock is Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.9 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.9 beta (build 13)** makes the keyhole (“lock”) in the PixlGuard logo a **true transparent cut-out** everywhere, and adds a **Windows EXE installer** alongside the portable ZIP. Delivered in-app to testers on 0.1.8 beta.

### What's new in 0.1.9

- **Transparent keyhole:** the keyhole in the “P” was previously painted white on the primary wordmark (which showed as a white lock on the website header's paper background), ink on the reversed cut and teal on the icon tile. The P outline already contains the keyhole as an open subpath, so the overlay paths were removed; the keyhole now takes on whatever background it sits on (paper on the website, ink on dark surfaces, tile teal in the icon).
- **All brand assets regenerated** from the same vector: primary and reversed wordmark SVGs + PNGs, app icon PNG, `pixlguard-mark.svg` / `pixlguard-p.svg` / `favicon.svg`, Android launcher icons (mdpi–xxxhdpi), Windows `app_icon.ico`, website `favicon.ico` / `favicon-64.png` / `apple-touch-icon.png`, and the social card `og.png` (keyhole now paper instead of white).
- **Windows EXE installer (added to the same v0.1.9 release; app binaries unchanged):** `PixlGuard-0.1.9-windows-x64-setup.exe` built with Inno Setup 6. It installs the same 0.1.9 Windows build **per user** (no admin/UAC prompt) into `%LOCALAPPDATA%\Programs\PixlGuard`, with Start Menu shortcut, optional Desktop shortcut, an uninstaller under Settings → Apps, and a **Launch PixlGuard** checkbox. Uninstalling removes only app files and shortcuts; vaults, settings and cloud tokens are untouched. Silent install/uninstall verified twice (with and without shortcuts). **Unsigned** — no trusted code-signing certificate is configured, so SmartScreen still warns.
- **Visual-only app change:** no Rust, vault-format, crypto, cloud, network, database or updater changes. 0.1.8's Dropbox live folder sync and all earlier features are unchanged.
- Build metadata: `0.1.9+13`, Android `versionCode` 13 / `versionName` 0.1.9, same permanent release key. Windows `FileVersion` 0.1.9+13; setup EXE FileVersion 0.1.9.13 / 0.1.9 beta.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 — installer | `PixlGuard-0.1.9-windows-x64-setup.exe` | 13.5 MB | `8305be76ea7cb5a3ff244abdad8d8b4d0e12d616d7a33f606fc75eda18eaabd9` |
| Windows 10/11 x64 — portable ZIP | `PixlGuard-0.1.9-windows-x64.zip` | 16.2 MB | `611443d6bc96b1133cdde9582dac98bf8c093743af402e255a0e0a1aaa4a8a6e` |
| Android 8.0+ | `PixlGuard-0.1.9-android.apk` | 74.2 MB | `88027fb709da7e7cc677e8c818940a070cab837fe3d11755d7cabae19ea29723` |

A `SHA256SUMS.txt` file (3 entries, 296 bytes) is attached to the release as well (`853822f5478330fe1f57275616e928cf112399f95955f162c90e1f517cad2d29`). Earlier builds remain available under their own tags (`v0.1.8`, `v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; 52 Rust tests, 64 Flutter tests and 16 licensing-worker tests passed. Logo verification: no white/ink/teal overlay in the SVGs, rendered wordmark keyhole alpha = 0, previews checked on paper/white/ink and small icon sizes, live website header screenshot confirms the keyhole matches the paper background. Installer verification: silent install/uninstall with and without shortcuts, installed `pixlguard.exe` FileVersion 0.1.9+13, `Get-AuthenticodeSignature` = NotSigned. No emulator/device click-through of the regenerated assets in this pass.
- **0.1.9 uses the same `versionCode` scheme** (13), so it installs in place over beta 1–0.1.8 when signed with the permanent release key.
- **Encrypted cloud accounts** remain manual/single-writer and encrypted-only; Dropbox live folder sync (0.1.8) is foreground-only, Dropbox-only, uploads plaintext to the paired Dropbox folder, and is still awaiting live verification against a real Dropbox account.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows installer and build are unsigned.** No trusted code-signing certificate is configured, so SmartScreen may warn for both the EXE installer and the portable ZIP; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.8 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.8 beta (build 12)** adds **Dropbox live folder sync** (Phase 1 of the virtual-drive plan) and clarifies the Android encrypted backup-folder workflow. Delivered in-app to testers on 0.1.7 beta.

### What's new in 0.1.8

- **Live folder sync with Dropbox:** open a vault → **Security & integrity → Cloud & backup** (Android, section 04) or **Cloud sync** (Windows, section 04) → **Live folder sync with Dropbox…**. Connect Dropbox in **Settings → Cloud accounts**, unlock the vault, **Browse Dropbox…** to pick any folder, **Choose vault folder…**, then **Start live sync**.
- **Runs while PixlGuard is open and the vault is unlocked:** about every 15 seconds, on app resume, on vault unlock, and whenever you tap **Sync now**; **Pause / Resume / Remove** on each pair card. No background service; nothing runs while the app is closed.
- **Two-way per-file sync:** new or changed files and folders upload/download; empty folders sync; deletions propagate to the other side; if the other side changed since the last sync, the changed version is kept. Rename/move is treated as delete + new file.
- **Conflicts keep both copies:** if a file changed on both sides (or first appears on both with different contents), the Dropbox version stays at the original name in the vault and the local version is saved as `<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>` in the vault and uploaded to Dropbox next to the original. A file on one side vs a folder of the same name on the other stops the pass with a clear message before changing anything.
- **Plaintext warning:** the chosen Dropbox folder holds ordinary Dropbox files — files from the vault folder are uploaded to Dropbox as plaintext; Dropbox files are imported and encrypted into the vault. The vault stays encrypted at rest on the device.
- **Full Dropbox access for browsing all folders:** create the Dropbox developer app as **Full Dropbox** (same four permissions: `account_info.read`, `files.metadata.read`, `files.content.read`, `files.content.write`). App folder apps still work but only see `Apps › PixlGuard`. Dropbox cannot change an existing app's access type — create a new app, paste its App key in Cloud accounts and connect it. With a Full Dropbox app the encrypted vault mirror `<alias>.pixlguard` is created at the Dropbox root.
- **State:** SQLite database v4 adds `live_sync_pairs` (Dropbox `content_hash` + vault entry id/size/mtime per path; no file contents or keys). Dropbox `content_hash` is computed locally for uploads so unchanged files are not re-transferred.
- **Android SAF mirror clarity:** card renamed **Android encrypted backup folder (SAF)** with **Choose encrypted backup folder…**, **Restore from backup folder** and **Unlink**; copy now states it is an encrypted backup mirror, not an import (existing files in that folder are not pulled into the vault). Use **Explorer → Import** or **Live folder sync** for ordinary files.
- **Limitations:** foreground-only; Dropbox-only; no OS virtual drive yet (Android DocumentsProvider and Windows WinFsp/Dokany/Cloud Files API are future phases); live Dropbox flow not yet verified against a real account in this build — try a throwaway vault and a non-sensitive folder first.
- Build metadata: `0.1.8+12`, Android `versionCode` 12 / `versionName` 0.1.8, same permanent release key. Windows `FileVersion` 0.1.8+12.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.8-windows-x64.zip` | 16.2 MB | `28a060cad5f9f0c016e69201d7a89cbf7b73258a46f896ae3dea5313bc432b36` |
| Android 8.0+ | `PixlGuard-0.1.8-android.apk` | 74.2 MB | `ee47ac00b97adba1c79fc01cba66bf09af6e445ac7458a0ebc0bc1170cde7c45` |

A `SHA256SUMS.txt` file is attached to the release as well (`dae87cff6af8fb13df05953fa30cf3fe27f38f797d73358f4994a951a673f36b`). Earlier builds remain available under their own tags (`v0.1.7`, `v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **Tests:** `flutter analyze` clean; 52 Rust tests, 64 Flutter tests (4 new live-sync tests) and 16 licensing-worker tests passed. A temporary local end-to-end probe against the real Rust vault with an in-memory Dropbox stand-in passed 14 live-sync scenarios (probe removed). Live Dropbox/Google Drive/OneDrive sign-in and transfers, and live folder sync against a real Dropbox account, are still pending — see `docs/verification.md` §21 and `docs/cloud-accounts.md`.
- **Encrypted cloud accounts** remain manual/single-writer and encrypted-only; live folder sync is the separate automatic Dropbox option and uploads plaintext to the paired Dropbox folder.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review and automated tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.7 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.7 beta (build 11)** ships the new final PixlGuard logo across the app, launcher icons, Windows icon, website and social card. Delivered in-app to testers on 0.1.6 beta.

### What's new in 0.1.7

- **New final wordmark:** supplied vector artwork (212.81 × 39.18): black pixel-slab **“Pixl”** with a **white keyhole** in the P and square i-dot, followed by **teal-blue italic “Guard”** (`#005B7F`). Transparent background, letterforms used as-is.
- **Dark-surface cut:** on dark ink surfaces the same vector renders with paper “Pixl”, ink keyhole and light-teal “Guard” (`#7CC8E8`).
- **Matching icon/favicon:** the P monogram on a teal (`#005B7F`) rounded tile with a paper P and teal keyhole — Android launcher icons (all densities), Windows `.ico`, website `favicon.svg`/`favicon.ico`/`apple-touch-icon.png`, and a regenerated `og.png` social card.
- **Where:** in-app lockups (Welcome, Home gate, Unlock, app bars, Explorer spine, Vault details, Dashboard, Settings → About), Android launcher icons, Windows icon, website header/footer/hero seal and favicon.
- **Logo-only change:** no vault-format, Rust, cloud-sync, OAuth or updater changes. The Dropbox sync fix from 0.1.6 is unchanged.
- Build metadata: `0.1.7+11`, Android `versionCode` 11 / `versionName` 0.1.7, same permanent release key.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.7-windows-x64.zip` | 16.1 MB | `7120ad024bb33f964c80d7d2d58f9c4820236453fdc936daa4770c2c5ebdf390` |
| Android 8.0+ | `PixlGuard-0.1.7-android.apk` | 73.7 MB | `21b84cd3f1cbb821a7016989c72b4522d51dd575f1ef2357796f59f98e7d7616` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.6`, `v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Cloud accounts:** you still supply your own free developer-app client ID once per provider; setup steps are in **Settings → Cloud accounts** and `docs/cloud-accounts.md`. For Dropbox, enable `files.metadata.read` (plus `files.content.read`/`files.content.write`/`account_info.read`) and **Reconnect** if you connected on 0.1.5 or earlier. Sync is manual/single-writer; live provider verification (especially after the 0.1.6 Dropbox fix) is still pending on a real account.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 60 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.6 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.6 beta (build 10)** fixes Dropbox cloud-account sync when a just-uploaded file existed in the Dropbox folder but did not appear in the restored vault. Delivered in-app to testers on 0.1.5 beta.

### What was wrong and what changed

- **Dropbox permission missing:** Dropbox requires **`files.metadata.read`** to list folders/read metadata. 0.1.3–0.1.5 requested only `account_info.read`, `files.content.read` and `files.content.write`, so Dropbox could create folders but listing the mirror failed or could not see the latest state.
  - The OAuth request now includes `files.metadata.read`.
  - **If you connected Dropbox on 0.1.5 or earlier:** open the Dropbox App Console → your app → **Permissions**, enable `files.metadata.read`, save, then tap **Reconnect** in **Settings → Cloud accounts**. Missing-permission errors now say exactly this, and the account is marked **Reconnect needed**.
  - In-app setup steps, the website Cloud setup section and `docs/cloud-accounts.md` list all four permissions.
- **Upload verification (all providers):** after uploading and removing obsolete remote files, PixlGuard re-lists the vault folder and checks that every local encrypted file exists remotely with the right size, that no obsolete whitelisted files remain, and that remote `state/root.pxr` is byte-for-byte identical (size + SHA-256) to the local committed root (one retry after 800 ms). If not, **Upload** fails with a clear message and the local vault is unchanged — a stale/partial mirror can no longer be presented as a successful upload and silently restore an older snapshot.
- **Restore logic unchanged:** locks the vault, downloads whitelisted encrypted files to staging, validates with the Rust core and vault id, then swaps. A local end-to-end probe with the real Rust engine and a simulated remote (create vault → add file → upload → add second file → upload → restore) confirmed both files appear after restore.
- **Not a bug:** dropping a normal file directly into the PixlGuard folder in the Dropbox app or website is intentionally ignored. That folder holds only encrypted vault files; add files inside the vault and use **Upload to account**.
- No changes to vault format, Rust core, token storage or the other providers. Build metadata: `0.1.6+10`, Android `versionCode` 10 / `versionName` 0.1.6, same permanent release key.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.6-windows-x64.zip` | 16.1 MB | `77b5158948080a89ddeec7b8292d65374a449da47a5ec9fb573a5ea8710c38da` |
| Android 8.0+ | `PixlGuard-0.1.6-android.apk` | 73.7 MB | `f88014fbe6730ec7d8358ea47d48be7a812c67c22ea6e6a2506febd4ad177c14` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.5`, `v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes

- **After updating:** if Dropbox was connected before 0.1.6, enable `files.metadata.read` in the Dropbox App Console and tap **Reconnect** before uploading/restoring; otherwise Dropbox will report the missing permission. Then try Upload (which now verifies) and Restore with a throwaway vault and report the exact snackbar if anything still goes missing.
- Google Drive and OneDrive live flows remain unverified; sync is manual/single-writer (no background auto-sync or merge); pCloud, WebDAV and S3 are not implemented.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 60 Flutter tests (cloud test now also checks Dropbox `files.metadata.read`) and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.5 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.5 beta (build 9)** removes the duplicate Android **Cloud sync** card from Security & integrity; built-in cloud accounts now live inside **Cloud & backup** (section 04). Delivered in-app to testers on 0.1.4 beta.

### What's new in 0.1.5

- **Android — one cloud section:** the separate **Cloud sync** card (old section 05) is gone. **Cloud & backup** (section 04) now starts with a **Built-in cloud accounts · Dropbox / Google Drive / OneDrive** block (linked account or **Choose cloud account…**, with **Upload to account**, **Restore from account**, **Unlink**, **Cloud accounts**), followed by the existing **Android folder link (SAF)** options and the **single-file encrypted backup (.pxbackup)** buttons.
- **Clearer buttons:** built-in account actions are **Upload to account** / **Restore from account**, distinct from the folder-link **Upload encrypted copy** / **Restore from cloud** buttons in the same card.
- **Section numbering:** Android is 01 Information, 02 Password, 03 Biometric unlock, 04 Cloud & backup, 05 Integrity. Windows keeps 01 Information, 02 Password, 03 synced-folder info (when present), 04 Cloud sync, 05 Integrity (Windows has no Android folder-link block).
- **Unchanged:** OAuth setup/scopes, token storage, upload/restore logic, the 0.1.4 cloud setup guide, vault format and Rust core. Still requires your own free developer-app client ID once per provider; sync is manual and single-writer.
- Build metadata: `0.1.5+9`, Android `versionCode` 9 / `versionName` 0.1.5, same permanent release key.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.5-windows-x64.zip` | 16.1 MB | `a4ac816e9cca0597aff478ecc68cac197a7de0d4e98aa843238c94eaee55f5cc` |
| Android 8.0+ | `PixlGuard-0.1.5-android.apk` | 73.7 MB | `3eee6001fa86f372ae23e62aa4802a31a1461131d200cb4d6e40cadac665ff47` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.4`, `v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Live sign-in and transfers against real Dropbox / Google Drive / OneDrive accounts have still not been exercised** (no OAuth client IDs/accounts configured during development). Try a throwaway vault and your own test apps first.
- **Manual, single-writer sync:** upload and restore are explicit; no background auto-sync or merge yet. pCloud, WebDAV and S3 are not implemented.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 60 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.4 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.4 beta (build 8)** makes the built-in cloud accounts easy to set up with clear, findable instructions in the app and on the website. Delivered in-app to testers on 0.1.3 beta.

### What's new in 0.1.4

- **In-app “How to connect — 3 steps” card** at the top of **Settings → Cloud accounts**: create a free provider developer app, paste its public client ID (not a password; no client secret), sign in through the browser.
- **Per-provider Setup steps** on the Dropbox, Google Drive and OneDrive cards — shown by default until a client ID is saved — with numbered steps, required permissions, the redirect URI written out and copyable, and an **Open console** button that launches the provider's developer page. The client ID field explains what it is; the vault’s Cloud sync card points to the guide when no account is linked.
- **Website:** new **How to connect your cloud** section (linked from the header nav, footer and FAQ) with the three-step overview, copyable redirect URI `http://localhost:53682/oauth/callback`, per-provider checklists, console links and a link to `docs/cloud-accounts.md`.
- **Docs:** `docs/cloud-accounts.md` Quick start; Security & integrity / Cloud sync pointer in the user guide.
- No changes to OAuth scopes, token storage, upload/restore logic, vault format or Rust core. You still supply your own OAuth developer-app client ID once per provider in this beta.
- Build metadata: `0.1.4+8`, Android `versionCode` 8 / `versionName` 0.1.4, same permanent release key.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.4-windows-x64.zip` | 16.1 MB | `a504fa1697273913b21dd4af91039a1086abebc65a32a7e148c6df555a1f3d58` |
| Android 8.0+ | `PixlGuard-0.1.4-android.apk` | 73.7 MB | `dedef6dd6560b4fd0f03a320090c5f485fd0a3969f35441dc7d4c7f287ff36e5` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.3`, `v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Live sign-in and transfers against real Dropbox / Google Drive / OneDrive accounts have still not been exercised** (no OAuth client IDs/accounts configured during development). Setup helpers and local pieces are tested; try a throwaway vault and your own test apps first.
- **Manual, single-writer sync:** upload and restore are explicit; no background auto-sync or merge yet. pCloud, WebDAV and S3 are not implemented.
- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 60 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).

---

## v0.1.3 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.3 beta (build 7)** adds built-in **cloud accounts for Dropbox, Google Drive and OneDrive**: sign in to your own account and mirror encrypted vault files. Delivered in-app to testers on 0.1.2 beta.

### What's new in 0.1.3

- **Cloud accounts:** **Settings → Cloud accounts** connects Dropbox (app folder `Apps/PixlGuard`), Google Drive (`My Drive/PixlGuard`, `drive.file` scope) and OneDrive (`Apps/PixlGuard` app folder) using OAuth 2.0 + PKCE in your system browser. You supply your own OAuth client ID once per provider (setup steps and the redirect URI `http://localhost:53682/oauth/callback` are shown in the app and in `docs/cloud-accounts.md`); no client secret is embedded.
- **Link a vault & sync:** **Security & integrity → Cloud sync → Choose cloud account… → Link this vault**. Each vault gets `<name>.pixlguard` in the provider's PixlGuard folder. **Upload encrypted copy** locks the vault and writes only `vault.pxl`, `state/root.pxr`, `nodes/*.pxd` and `objects/*.pxf` in crash-safe order (nodes/objects and `vault.pxl` first, `state/root.pxr` last, then obsolete files removed). **Restore from cloud** locks the vault, downloads the mirror to staging, validates it with the Rust core and vault ID, then swaps it in. **Unlink** stops tracking without deleting cloud files.
- **Token safety:** access/refresh tokens live in **Android Keystore** (AES-256-GCM) or **Windows DPAPI**, never in SQLite or the vault. Tokens refresh automatically; a failed refresh marks the account **Reconnect needed**. **Disconnect** deletes local tokens and unlinks vaults without touching remote files.
- **Manual, single-writer sync:** upload and restore are explicit actions; no background auto-sync, conflict merge or multiple accounts per provider yet. Linking/uploading/restoring/connecting are disabled after beta expiry; Disconnect remains available.
- **Not yet supported:** pCloud, WebDAV and S3; custom remote folder selection.
- No cryptographic or vault-format changes — still QuillSeal (Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305), `pixlguard-vault` v1.
- **Caution:** live OAuth sign-in, token refresh and uploads/downloads against real Dropbox, Google Drive and OneDrive accounts have **not** been exercised in this build because no OAuth client IDs/accounts were configured. The OAuth/PKCE helpers, loopback callback, path/whitelist checks and Windows DPAPI storage are unit-tested and the app checks/builds pass, but test with a throwaway vault and your own test accounts first and report issues on GitHub.
- Build metadata: `0.1.3+7`, Android `versionCode` 7 / `versionName` 0.1.3, same permanent release key.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.3-windows-x64.zip` | 16.0 MB | `e2b9824a4200de018f0081bd9b4ef72dcf69f27cffed6caaa4d6f83e7f08e489` |
| Android 8.0+ | `PixlGuard-0.1.3-android.apk` | 73.6 MB | `8ca95cb4edf37bc0770d5eb581674b642ae82d2edb5a624da0c5c9ba096117ab` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.2`, `v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 60 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.2 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.2 beta (build 6)** shortens the encryption-suite name to **QuillSeal** and makes vault deletion easy to find on phones. It is delivered in-app to testers on 0.1.1 beta.

### What's new in 0.1.2

- **QuillSeal naming:** the display name is now simply **QuillSeal** everywhere — app screens, website, docs and social card (the numeric suffix is gone). The cryptography is unchanged (Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305), and the on-disk format (`pixlguard-vault` v1), suite IDs and file extensions are untouched. Existing vaults open as before.
- **Security & integrity on phones:** the vault Explorer top bar now has a shield button for **Security & integrity** (it previously only existed in the wide desktop sidebar), so encryption details, password change, integrity checks, backups and delete are one tap away on a phone.
- **Delete vault… shortcut:** each vault card's **⋯** menu now has **Security & integrity** and a red **Delete vault…** item. Choosing **Delete vault…** unlocks the vault first if it is locked, then opens the typed confirmation (type the vault name → **Delete vault forever**). Deleting permanently removes the encrypted vault folder and its library entry and clears its biometric enrollment; exported files elsewhere are untouched. Deletion is disabled in the post-beta read-only mode.
- **No cryptographic, vault-format, updater or network changes.**
- Build metadata: `0.1.2+6`, Android `versionCode` 6 / `versionName` 0.1.2, same permanent release key (in-place update over beta 1–0.1.1).

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.2-windows-x64.zip` | 15.8 MB | `246d771142763100bd846de36ed2562020d152299eb3a266332971eeb0cbc557` |
| Android 8.0+ | `PixlGuard-0.1.2-android.apk` | 72.9 MB | `9ddcb54d570ba37cf02ce07fe21683b58a13435f3704fe31f8265de21b8d3949` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.1`, `v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 51 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.1 — 29 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

**0.1.1 beta (build 5)** brings the new **pixel PixlGuard logo** and starts the `0.1.x` version scheme (patch version increments, still labelled beta during the public beta; the Android `versionCode` keeps counting: 0.1.1 = build 5). It is delivered in-app to testers on beta 4.

### What's new in 0.1.1

- **New pixel wordmark:** black slab **“Pixl”** with a keyhole cut into the P and a square i-dot, followed by navy italic **“Guard”**. Rebuilt as a crisp pixel-grid vector with a transparent background, plus a reversed paper / light-blue cut for dark ink surfaces.
- **New app icon and favicon:** the paper keyhole-P monogram on an ink tile, used for the Android launcher, Windows icon, browser favicon and social card.
- **Where it appears:** in-app wordmark (Welcome, Unlock, app bars, Explorer spine, Vault details, Dashboard, Settings → About), Android launcher icons, Windows icon, website header/footer, app mockup, favicon and `og.png`.
- **No cryptographic, vault-format, updater or network changes.**
- Build metadata: `0.1.1+5`, Android `versionCode` 5 / `versionName` 0.1.1, same permanent release key (in-place update over beta 1–4).

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.1-windows-x64.zip` | 15.8 MB | `5908697561b306fdd3278b2c7197bcc0be58b11eb8062d7fafa1e8ce44388b43` |
| Android 8.0+ | `PixlGuard-0.1.1-android.apk` | 72.9 MB | `d732ac31fc42b8ba2ec30ce850d260bd16b4df9d91f67055e89e398554e041f0` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.0-beta.4`, `v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 51 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.0-beta.4 — 28 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

Build 4 adds **biometric unlock on Android** (fingerprint/face) and is the first update delivered through the in-app updater for testers already on beta 3.

### What's new in beta 4

- **Biometric quick unlock (Android):** after a successful password unlock, PixlGuard offers to enable fingerprint/face unlock for that vault. Enabling scans your biometric once and stores the vault password encrypted with AES-256-GCM under an Android Keystore key that requires a strong biometric for every use and is invalidated when your enrolled biometrics change. Next time, the Unlock screen shows **Unlock with biometrics** (and prompts automatically); after a successful scan the password goes straight to the same Rust unlock (Argon2id + XChaCha20-Poly1305). No vault master key or raw key material is stored by the biometric layer, and the vault format is unchanged.
  - Manage it in **Security & integrity → Biometric unlock** (status, Disable). It is turned off automatically when you change the vault password, and a stale stored password is forgotten if unlocking fails.
  - Your password always remains the fallback; biometrics never replace it. Requires a strong biometric (Class 3) on Android 8.0+.
- **First in-app update:** testers on beta 3 can install beta 4 entirely inside the app — **Settings → Updates → Download & install**, then confirm Android's “Do you want to update this app?” prompt. Beta 3 was the first build with the updater; beta 4 is the first update delivered through it.
- **Android permission:** `USE_BIOMETRIC` (plus legacy `USE_FINGERPRINT` merged from the AndroidX Biometric library) for the optional biometric prompt. Biometric scans are handled by Android; no biometric data is stored by PixlGuard and nothing is sent over the network.
- Build metadata: `0.1.0+4`, Android `versionCode` 4, same permanent release key (in-place update over beta 1–3).

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.0-beta.4-windows-x64.zip` | 15.8 MB | `47b37d0eb96b640e0f2de585e1ced4a994c69c0161a91486fd8617ebdb830d78` |
| Android 8.0+ | `PixlGuard-0.1.0-beta.4-android.apk` | 72.6 MB | `3aed141003867c4700432fde38dcb711f373b24d38e18b941be32d880418ae38` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.0-beta.3`, `v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 51 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates and biometric unlock are Android-only.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.0-beta.3 — 28 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

Build 3 fixes the Settings page opening animation on Android and introduces **in-app updates**: from this build onward, new beta versions are downloaded and installed from inside the app instead of downloading a new APK from the website.

### What's new in beta 3

- **Smoother page transitions:** pushed screens (Settings, Create vault, Unlock, Security & integrity) now use one short, calm fade-and-rise page transition (280 ms) on Android and Windows — no more Android shared-axis slide stacked on top of an extra content fade/slide. The Settings page no longer animates its whole body separately when it opens.
- **Narrow-phone Settings fixes:** the About header (brand lockup + version stamp) and the badge/open-source-licenses row now wrap cleanly on narrow screens instead of clipping.
- **In-app updates (Android):** Settings → **Updates** checks for the latest beta build, shows the available version and download size, downloads the APK inside the app with a progress bar, verifies its size and SHA-256 against PixlGuard's update manifest, and hands it to Android's package installer for the final confirmation. From beta 3 onward, future beta updates no longer require visiting the website.
  - Beta 3 is the first build that contains the updater, so installing beta 3 is a one-time manual download; later builds arrive in-app.
- **Android permissions:** the app now declares `INTERNET` — used only for the update check/download (and future license activation) — and `REQUEST_INSTALL_PACKAGES` so Android can apply a verified update APK after you confirm. Vault contents, file names and keys are never sent over the network; the vault stays offline.
- **Paid checkout:** the receiving wallet is configured with the developer's own Litecoin address; sales remain closed until after the independent audit.
- Build metadata: `0.1.0+3`, Android `versionCode` 3, signed with the same permanent release key (in-place update over beta 1/2).

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.0-beta.3-windows-x64.zip` | 15.8 MB | `d20c8c9f650cfaf2777dfe7506188f5f52de54edb2c9b0f19b9e100e79a9e795` |
| Android 8.0+ | `PixlGuard-0.1.0-beta.3-android.apk` | 71.9 MB | `29b0b0691c8cff1c7c3ef37d7afe599d28621f9b7d407b272829ace1c1e1bdbd` |

A `SHA256SUMS.txt` file is attached to the release as well. Earlier builds remain available under their own tags (`v0.1.0-beta.2`, `v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests, 38 Flutter tests and the licensing Worker tests passed (see `docs/security-review.md`, `docs/updates.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running. In-app updates are Android-only for now.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`).
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.0-beta.2 — 28 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

Build 2 of the free public beta. Same features as beta 1, with PixlGuard's encryption suite now named **QuillSeal**.

### What's new in beta 2

- **QuillSeal naming** across the app: vault cards, the Explorer status bar, Create vault, Security & integrity (“Cipher suite”) and Settings → About now show **QuillSeal** alongside the standard primitives (XChaCha20-Poly1305 · Argon2id · HKDF-SHA256).
- Build metadata bumped to build 2 (`0.1.0+2`; Android `versionCode` 2) so beta 2 installs as an in-place upgrade over beta 1 — it is signed with the same permanent Android release key.
- **No vault format or cryptographic changes:** the on-disk format stays `pixlguard-vault` v1 and existing beta 1 vaults open unchanged.

### About the name

QuillSeal is PixlGuard's name for a construction built from standard, independently designed primitives — Argon2id v1.3 (password KDF), HKDF-SHA256 (domain-separated subkeys) and XChaCha20-Poly1305 (key wrapping, metadata and 1 MiB authenticated file chunks). It is **not** a new cipher, and it has **not** been independently audited yet.

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.0-beta.2-windows-x64.zip` | 15.8 MB | `7e40936e09f38b24722afdc916db71b61f879f2f135b3ae2e6dd80daba10f2ab` |
| Android 8.0+ | `PixlGuard-0.1.0-beta.2-android.apk` | 70.9 MB | `f524380a3f810c1b305eedb03b6fe1b661c1554e85a05e583e930644c96266e1` |

A `SHA256SUMS.txt` file is attached to the release as well. Beta 1 remains available under its own tag (`v0.1.0-beta.1`).

### Important notes (unchanged)

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests and 26 Flutter tests passed (see `docs/security-review.md` and `docs/verification.md`).
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`), so future versions can update in place.
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered.

---

## v0.1.0-beta.1 — 28 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

PixlGuard is an offline, local-first encrypted vault for Windows and Android by Infinitepixelworks. Version 0.1.0 beta 1 is free for anyone to download: no account, no license key, no email, and no network calls inside the app.

### What's in the beta

- **Encrypted vaults:** Argon2id (64 MiB, 3 passes, 4 lanes) + HKDF-SHA256 + XChaCha20-Poly1305; file contents, file names and the folder tree are encrypted on device; streaming 1 MiB chunks; atomic root commits.
- **Windows 10/11 x64 portable app:** vault folders anywhere (including Dropbox/OneDrive/Google Drive with conflict-copy detection), native pickers, drag-and-drop import, global search, integrity verification, orphan cleanup, encrypted backups, auto-lock, keyboard shortcuts, light/dark paper-and-ink themes.
- **Android 8.0+ (API 26+):** Storage Access Framework import/export, linked SAF cloud-folder mirror (crash-safe upload + validated restore), single-file `.pxbackup` encrypted backup (save, share via FileProvider, import), vault-folder backup export, auto-lock when backgrounded, `FLAG_SECURE` in release builds.
- **Local metadata only:** SQLite stores the vault library and preferences; it never stores passwords, keys, file names or vault contents.
- **Public beta expiry:** after 5 February 2027 23:59:59 UTC the beta build becomes **read-and-export only** (unlock, browse, search, verify, export and encrypted backups stay available; creating or changing vaults is disabled).

### Downloads

| Platform | Asset | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | `PixlGuard-0.1.0-beta.1-windows-x64.zip` | 15.8 MB | `a97a01ed8dd7f1f9ea0c8e3935e73d392fa52f50a59cf49d5b9977542b0d6bd2` |
| Android 8.0+ | `PixlGuard-0.1.0-beta.1-android.apk` | 70.9 MB | `db00442578f0e80685b356250d4e16ea2c65534060df2d3d405bf5768762d297` |

A `SHA256SUMS.txt` file is attached to the release as well.

### Important notes

- **Beta builds expire to read/export-only after 5 February 2027, 23:59:59 UTC.** There are no free keys for testers. Beta expiry is a local clock check, not tamper-proof DRM.
- **Not independently audited yet.** Internal security review, 52 Rust tests and 26 Flutter tests passed (see `docs/security-review.md` and `docs/verification.md`). The paid release is planned only after an independent audit is complete.
- **Windows build is unsigned.** SmartScreen may warn; verify the SHA-256 above before running.
- **Android APK is signed with the permanent PixlGuard release key** (certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`), so future versions can update in place. Installing from outside Google Play will prompt for permission.
- **Android vaults live in app-private storage.** Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling.
- **No password recovery.** If you forget your master password, your files cannot be recovered — not even by Infinitepixelworks.

### Planned after the beta

The paid release is planned at **€5 one-time for up to 10 devices per license key** (Windows + Android), with **Litecoin** payment straight to the developer wallet, only after an independent security audit is complete.

### Feedback and security

- Bugs and feature requests: [GitHub Issues](https://github.com/bucks340/pixlguard/issues), open until the audit is complete.
- Security vulnerabilities: private report through [SECURITY.md](SECURITY.md). Do not open a public issue.
