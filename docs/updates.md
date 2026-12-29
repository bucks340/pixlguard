# In-App Updates (Android)

Since **beta 3 (v0.1.0-beta.3, build 3)**, the Android app updates itself from inside the app: **Settings → Updates** checks the latest published beta, downloads the APK with progress, verifies it against the published SHA-256, and hands it to Android's package installer for the final "Do you want to update this app?" confirmation. Testers no longer need to revisit the website or GitHub for each new beta.

> **Bootstrap note:** beta 3 is the first build that contains the updater. Installing beta 3 is therefore a one-time manual download (website or GitHub release). Every later build (build 4 onward: beta 4, then `0.1.1`, `0.1.2`, …) is delivered in-app.
>
> **Windows:** there is no in-app updater for the portable Windows ZIP yet; Windows users still download the latest ZIP from the releases page.

## Pieces

| Piece | Where |
|---|---|
| Update manifest endpoint (`GET /api/updates/android`) | `website/src/worker.js`, `website/src/api.js` (`handleAndroidUpdate`), configured by `ANDROID_UPDATE_MANIFEST` in `website/wrangler.jsonc` |
| App build metadata (`versionName`, `buildNumber`, `updateManifestUrl`) | `apps/pixlguard_flutter/lib/core/app_info.dart` |
| Manifest fetch, streaming download, progress, platform channel calls | `apps/pixlguard_flutter/lib/core/update/update_service.dart` |
| Settings → Updates card (auto-check, download/install states, permission prompt, errors) | `apps/pixlguard_flutter/lib/features/settings/settings_screen.dart` |
| Native side: `canInstallUpdates`, `openUpdateInstallSettings`, `installUpdate` (size + SHA-256 verification, FileProvider handoff) | `apps/pixlguard_flutter/android/app/src/main/kotlin/com/infinitepixelworks/pixlguard/MainActivity.kt` |
| Android permissions + FileProvider path | `AndroidManifest.xml` (`INTERNET`, `REQUEST_INSTALL_PACKAGES`), `res/xml/file_paths.xml` (`updates` cache path) |
| Tests | `apps/pixlguard_flutter/test/update_test.dart` (9 tests), `website/test/unit.test.mjs` (manifest tests) |

## Flow

1. **Check.** Opening Settings on Android starts a silent check (failures stay quiet); **Check for updates** runs it explicitly and shows errors. The app performs `GET https://pixlguard.infinitepixelworks.workers.dev/api/updates/android` with a 12–15 s timeout. No account, identifier or vault data is sent — only the HTTPS request itself.
2. **Compare.** The manifest is parsed strictly (`UpdateInfo.fromJson`): `version_code` (positive int), `version_name`, `apk_url` (must be HTTPS on `github.com` under `/bucks340/pixlguard/releases/download/`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`, or `pixlguard.infinitepixelworks.workers.dev`), lowercase 64-hex `sha256`, and `size_bytes` (≤ 300 MB). If `version_code > AppInfo.buildNumber` the card shows “Update available: <build_label> · build N · size” with **Download & install**; otherwise “PixlGuard is up to date (build N)”.
3. **Download.** The APK streams over HTTPS to `<cacheDir>/updates/pixlguard-<versionCode>.apk` (a `.part` file is renamed only when complete). The card shows a progress bar, percentage and MB counter. The download is aborted if it exceeds the manifest size, is incomplete, or has the wrong Content-Length. Stale files in `updates/` are removed.
4. **Verify & hand off.** Before anything is opened, the native side (`installUpdate`) checks:
   - `apkPath` resolves (canonical path) directly inside `<cacheDir>/updates/` and is a regular `.apk` file;
   - the file length equals `size_bytes`;
   - its SHA-256 equals the manifest `sha256` (streamed digest; mismatch deletes the file and returns `CHECKSUM_MISMATCH`).
   If Android has not granted PixlGuard the “Install unknown apps” permission (`PackageManager.canRequestPackageInstalls()`), the card explains this and offers **Allow update installs** (opens `Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES` for PixlGuard) plus **Install update** to retry afterwards.
   With permission granted, the verified file is exposed through the existing read-only `FileProvider` (`${applicationId}.fileprovider`, `cache-path updates`) and `ACTION_VIEW` with MIME type `application/vnd.android.package-archive` + `FLAG_GRANT_READ_URI_PERMISSION` opens the system installer.
5. **Confirm.** Android shows “Do you want to update this app?”. Confirming installs the new build over the old one. Because every release is signed with the same permanent release key, the update is applied in place and app-private vaults, the library database and settings are preserved. The app process is replaced by the new version.

## Android permissions & network surface

Beta 3 adds two manifest permissions:

- `android.permission.INTERNET` — used only for the in-app update check/download (from `pixlguard.infinitepixelworks.workers.dev` and the official GitHub release URLs) and, in the future paid release, licence activation. **Vault contents, file names, folder names and keys never touch the network**, and vault operations never trigger network calls.
- `android.permission.REQUEST_INSTALL_PACKAGES` — lets Android's package installer apply a PixlGuard update APK after the user confirms. The user must also enable “Allow from this source” for PixlGuard once.

The FileProvider only exposes two cache subdirectories read-only (`shared_backups/` for encrypted `.pxbackup` archives and `updates/` for the verified APK). No storage permissions are requested. The Windows build has no updater and makes no update-related calls.

## Release checklist (every new build)

1. **Version scheme (from 0.1.1):** bump the display version by one patch step (`0.1.1` → `0.1.2` → …) and keep the “beta” label until the paid release. Android still needs a strictly increasing `versionCode`, so the build number keeps counting independently: `0.1.1` = build 5, `0.1.2` = build 6, … Set `pubspec.yaml` `version: 0.1.X+N`, `AppInfo.versionName = '0.1.X'` and `AppInfo.buildNumber = N`. Bump **after** the previous manifest's `version_code` so the old build sees the new one.
2. Build and verify the Android release APK: `flutter build apk --release`, `apksigner verify --print-certs` (same certificate SHA-256 `349303c4…8f21`), `aapt2 dump badging` (versionCode N, versionName 0.1.X).
3. Package the Windows ZIP and APK as `PixlGuard-0.1.X-windows-x64.zip` and `PixlGuard-0.1.X-android.apk`, compute `SHA256SUMS.txt`, publish the GitHub prerelease (`gh release create v0.1.X … --prerelease`, title “PixlGuard 0.1.X beta — …”), confirm the API digests match.
4. Update `website/wrangler.jsonc` → `vars.ANDROID_UPDATE_MANIFEST` (JSON string):
   ```json
   {"version_code":N,"version_name":"0.1.X","build_label":"0.1.X beta","channel":"beta",
    "apk_url":"https://github.com/bucks340/pixlguard/releases/download/v0.1.X/PixlGuard-0.1.X-android.apk",
    "sha256":"<apk sha256>","size_bytes":<apk bytes>,"released_at":"YYYY-MM-DD",
    "release_notes_url":"https://github.com/bucks340/pixlguard/releases/tag/v0.1.X"}
   ```
5. `npx wrangler deploy` and check `GET /api/updates/android` returns the new `version_code`/`sha256` (allow a few seconds for propagation; add a cache-busting query if needed).
6. Update the website download cards/hashes/version text, `CHANGELOG.md`, README and docs; sync the public repo.
7. Optional QA: install the previous build on an emulator, open Settings → Updates, confirm the new build is offered and downloads.

> Historical beta 1–4 tags keep their `v0.1.0-beta.N` names and `PixlGuard-0.1.0-beta.N-…` asset names. From 0.1.1 the tag is `v0.1.X` and the assets are `PixlGuard-0.1.X-…`; GitHub releases remain marked **Pre-release** during the free public beta.

The Worker rejects a manifest with a non-GitHub `apk_url`, a missing/invalid SHA-256, a non-positive or oversized `size_bytes`, or an invalid `version_code` with `503 UPDATE_MANIFEST_UNAVAILABLE`, so a misconfigured deploy cannot silently advertise a broken update.

## Security notes & limitations

- **Integrity:** the APK is fetched over HTTPS and its size + SHA-256 are checked natively before the installer is invoked; the installer additionally enforces that the APK is signed by the same key as the installed app. A tampered download is deleted and reported.
- **Trust anchor:** the manifest itself comes from our HTTPS Worker; compromise of the Cloudflare account/Worker could point the app at a different *validly hashed* APK — but Android would still refuse to install it unless signed with the PixlGuard release key. No certificate pinning is implemented.
- **No silent updates:** checks run only when Settings is opened (silent) or when the user taps Check for updates; downloads/installs are always explicit button presses, and Android's own confirmation dialog is always shown. Sideloaded apps cannot bypass that dialog without device-owner/Play privileges.
- **Cache:** the verified APK lives in app-private cache until installed or cleaned; it contains no vault data. A failed install leaves the old version untouched.
- **Windows:** no in-app updater yet (portable ZIP downloaded from the website/GitHub).
- **Beta expiry:** updating does not extend the beta; builds still switch to read/export-only after 5 February 2027 23:59:59 UTC. The update endpoint and app remain pre-audit.

## Verification record (0.1.7 beta)

- **What changed:** new final logo from the supplied `PixlGuard logo_final.svg` (viewBox 212.81 × 39.18): black pixel-slab “Pixl” with white keyhole + teal-blue (`#005B7F`) italic “Guard”, used as-is; reversed cut (paper / ink keyhole / light teal `#7CC8E8`) for dark ink surfaces; new teal rounded icon tile with paper P + teal keyhole derived from the P paths. Replaced Flutter brand assets (`assets/brand/`), `BrandLockup._aspect` (212.81/39.18), Android launcher mipmaps, Windows `app_icon.ico`, website wordmark/mark/favicon/fav-ico/apple-touch-icon/OG image. Logo-only: no Rust, vault-format, cloud or updater changes. Version `0.1.7+11`; `test/update_test.dart` fake next build bumped to 12.
- **App tests:** `flutter analyze` clean; `flutter test` → **60 passed**.
- **Visual checks:** resvg previews of primary/reversed wordmarks, icon sheet (24–180 px) and OG card reviewed; primary matches the supplied SVG. Headless Chrome on the live homepage: no console errors; screenshot confirmed wordmark, teal hero icon and updated palette accent; live `/pixlguard-wordmark.svg` has viewBox `212.81 39.18` + `#005B7F`; live `/favicon.svg` is the teal tile.
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 11` / `versionName 0.1.7`, signed with permanent key (`349303c4…8f21`), permissions unchanged; Windows release `FileVersion 0.1.7+11`.
- **Assets:** `PixlGuard-0.1.7-android.apk` — 73,716,614 bytes, SHA-256 `21b84cd3f1cbb821a7016989c72b4522d51dd575f1ef2357796f59f98e7d7616`; `PixlGuard-0.1.7-windows-x64.zip` — 16,095,496 bytes, SHA-256 `7120ad024bb33f964c80d7d2d58f9c4820236453fdc936daa4770c2c5ebdf390` (remote asset re-downloaded and hashed); `SHA256SUMS.txt` — 192 bytes, SHA-256 `727436f87deb741a28db4ac0b224396b87826bfd63854d155efc2c9e58049d26`. Published as GitHub prerelease `v0.1.7`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 11`, `version_name: "0.1.7"`, `build_label: "0.1.7 beta"`, `size_bytes: 73716614`; Worker deployed as version `4dfcc340-0585-4504-802c-6215ff273c54`; live manifest, homepage, `/security`, wordmark and favicon verified.
- **Not exercised:** no emulator/device click-through of the rebranded UI this pass; cloud live verification caveats unchanged (see §19).

## Verification record (0.1.6 beta)

- **What changed:** Dropbox sync fix. (1) Dropbox OAuth now requests **`files.metadata.read`** (required by Dropbox to list folders/get metadata); previously only `account_info.read`, `files.content.read`, `files.content.write` were requested, so Dropbox could create folders but listing the mirror failed/could not see latest files. Setup steps/website/docs now list all four permissions and tell existing Dropbox connections to enable `files.metadata.read` in the App Console and tap **Reconnect**. (2) 403 `missing_scope` errors now name the Dropbox permissions and mark the account for reconnect. (3) **Upload verification** for all providers: after upload and obsolete deletion, the mirror is re-listed and checked that every local encrypted file exists remotely with the right size, no obsolete whitelisted files remain, and remote `state/root.pxr` is byte-identical (SHA-256) to local — with one retry after 800 ms; failure reports `UPLOAD_VERIFY_FAILED` and leaves the local vault unchanged. Restore swap logic unchanged. No vault-format/Rust/token-storage changes. Version `0.1.6+10`; `test/update_test.dart` fake next build bumped to 11.
- **App tests:** `flutter analyze` clean; `flutter test` → **60 passed** (cloud test now also asserts Dropbox authorize URL contains `files.metadata.read`).
- **Local end-to-end probe:** with the real Rust engine and a simulated remote, create vault → import `hello.txt` → upload → import `second.txt` → upload delta → restore old snapshot (`hello.txt` only) → restore new snapshot (`hello.txt, second.txt`), vault IDs matched; probe files removed afterwards.
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 10` / `versionName 0.1.6`, signed with permanent key (`349303c4…8f21`), permissions unchanged; Windows release `FileVersion 0.1.6+10`.
- **Assets:** `PixlGuard-0.1.6-android.apk` — 73,681,426 bytes, SHA-256 `f88014fbe6730ec7d8358ea47d48be7a812c67c22ea6e6a2506febd4ad177c14`; `PixlGuard-0.1.6-windows-x64.zip` — 16,057,339 bytes, SHA-256 `77b5158948080a89ddeec7b8292d65374a449da47a5ec9fb573a5ea8710c38da` (remote release asset re-downloaded and hashed to confirm); `SHA256SUMS.txt` — 192 bytes, SHA-256 `2f3086a1822a4f56e608db73b6433b737111d0773993aaeb806771282b3ca108`. Published as GitHub prerelease `v0.1.6`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 10`, `version_name: "0.1.6"`, `build_label: "0.1.6 beta"`, `size_bytes: 73681426`; Worker deployed as version `d597d5a9-a86e-4f0c-b1db-4d3b81ea6b95`; live manifest and `/security` (0.1.6, build 10, versionCode 10, Dropbox-fix note) verified.
- **Not yet exercised:** live Dropbox upload/restore after enabling `files.metadata.read` + reconnecting with a real account (the reporter should retry with a throwaway vault); Google Drive/OneDrive live flows remain unverified. See `docs/cloud-accounts.md` and `docs/verification.md` §19.

## Verification record (0.1.5 beta)

- **What changed:** removed the duplicate Android **Cloud sync** card (old section 05) from Security & integrity. Built-in Dropbox / Google Drive / OneDrive accounts now live at the top of the Android **Cloud & backup** card (section 04) — above the existing **Android folder link (SAF)** and `.pxbackup` blocks — with account buttons renamed **Upload to account** / **Restore from account**. Android Integrity numbering is back to 05; Windows keeps **Cloud sync** as section 04, and Integrity is section 05 on both platforms. Shared widget `_CloudAccountSyncContent`; no OAuth, token, sync-engine, Rust or vault-format changes. Website setup/FAQ copy now names “Cloud & backup (Android) / Cloud sync (Windows)”. `test/update_test.dart` fake next build bumped to 10 (so update-card tests still represent an offered update when `AppInfo.buildNumber` is 9). Version `0.1.5+9`.
- **App tests:** `flutter analyze` clean; `flutter test` → **60 passed**.
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 9` / `versionName 0.1.5`, signed with the permanent release key (`349303c4…8f21`), permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`); Windows release `FileVersion 0.1.5+9`.
- **Assets:** `PixlGuard-0.1.5-android.apk` — 73,665,046 bytes, SHA-256 `3eee6001fa86f372ae23e62aa4802a31a1461131d200cb4d6e40cadac665ff47`; `PixlGuard-0.1.5-windows-x64.zip` — 16,052,334 bytes, SHA-256 `a4ac816e9cca0597aff478ecc68cac197a7de0d4e98aa843238c94eaee55f5cc`; `SHA256SUMS.txt` — 192 bytes, SHA-256 `2f2249a2ca3ff0663ad284f0a208675b2566142f63477676c87a760a2a51c909`. Published as GitHub prerelease `v0.1.5`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 9`, `version_name: "0.1.5"`, `build_label: "0.1.5 beta"`, `size_bytes: 73665046`; Worker deployed as version `25a67a7b-1aaf-40af-a6d6-292e722ea10b` (a second deploy was needed before `/security` served the 0.1.5 page alongside the new manifest). Live checks: manifest → build 9; 0.1.5 APK/ZIP/SHA256SUMS URLs return 200 with matching sizes; homepage contains `0.1.5 beta`, both hashes, the merge note and platform-aware Cloud & backup/Cloud sync routes, no placeholders; `/security` shows `0.1.5`, `build 9`, `versionCode 9`, the merge note and 0.1.5 footer.
- **Not exercised:** no emulator/device click-through of the merged Android Cloud & backup card this pass; live OAuth/transfers against real Dropbox, Google Drive and OneDrive accounts remain unverified (see `docs/verification.md` §16 and §18).

## Verification record (0.1.4 beta)

- **What changed:** cloud-account setup is now easy to find. In-app **Settings → Cloud accounts** opens with a **“How to connect — 3 steps”** card; every provider card has **Setup steps** (numbered steps, permissions, copyable redirect URI, and an **Open console** button that launches the provider's developer page in the browser), shown by default until a client ID is saved. The client ID is explained as a public app identifier (not a password; no client secret). The vault’s Cloud sync card points to the setup guide. The website has a new **How to connect your cloud** section (`#cloud-setup`, linked from the header nav, footer and cloud FAQ) with the three-step overview, copyable redirect URI `http://localhost:53682/oauth/callback`, per-provider checklists and console links. `docs/cloud-accounts.md` gained a Quick start; user guide/development/README updated. No changes to OAuth scopes, token storage, provider API code, upload/restore logic or Rust.
- **App tests:** `flutter analyze` clean; `flutter test` → **60 passed** (no new tests this pass; UI copy/steps only).
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 8` / `versionName 0.1.4`, signed with the permanent release key (`349303c4…8f21`), permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`); Windows release `FileVersion 0.1.4+8`.
- **Assets:** `PixlGuard-0.1.4-android.apk` — 73,665,210 bytes, SHA-256 `dedef6dd6560b4fd0f03a320090c5f485fd0a3969f35441dc7d4c7f287ff36e5`; `PixlGuard-0.1.4-windows-x64.zip` — 16,051,181 bytes, SHA-256 `a504fa1697273913b21dd4af91039a1086abebc65a32a7e148c6df555a1f3d58`; `SHA256SUMS.txt` — 192 bytes, SHA-256 `289039a1381029b0ec0a1b22b5058a7bf5bd75f3f0b28b96a0287c07882062b3`. Published as GitHub prerelease `v0.1.4`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 8`, `version_name: "0.1.4"`, `build_label: "0.1.4 beta"`, `size_bytes: 73665210`; Worker deployed as version `5633edd1-942e-40ed-9a91-25d0eb32aba1` (the manifest env var needed a second deploy before the live endpoint served build 8, as before). A website-only tweak wrapped the Android cloud bullet’s text so `.pxbackup` stays inline. Live checks: manifest → build 8; 0.1.4 APK/ZIP/SHA256SUMS URLs return 200 with matching sizes; homepage contains `0.1.4 beta`, both new hashes, the `#cloud-setup` section, redirect URI and per-provider steps, with no placeholders; `/security` shows `0.1.4 beta`, `build 8`, `versionCode 8`; `/license` footer shows 0.1.4; headless Chrome rendered the new section with no console errors and the screenshot was reviewed.
- **Still not exercised:** live OAuth sign-in/transfers against real Dropbox, Google Drive and OneDrive accounts (no client IDs/accounts configured; see §16), and no emulator/device click-through of the new setup-guide UI. See `docs/cloud-accounts.md` and `docs/verification.md` §17.

## Verification record (0.1.3 beta)

- **What changed:** built-in cloud accounts for **Dropbox**, **Google Drive** and **OneDrive** — OAuth 2.0 + PKCE sign-in in the system browser (loopback redirect `http://localhost:53682/oauth/callback`), tokens in Android Keystore / Windows DPAPI, a Cloud accounts screen (Settings → Cloud accounts, `/settings/cloud`), a Cloud sync card in Security & integrity, DB v3 vault link columns, crash-safe encrypted-only upload, Rust-validated restore, unlink, and Disconnect. No vault-format or Rust-crypto changes; existing Android SAF cloud-folder links, `.pxbackup` and Windows sync-folder handling are unchanged. Manual upload/restore remains; pCloud/WebDAV/S3 and background auto-sync are not included.
- **App tests:** `flutter analyze` clean; `flutter test` → **60 passed** (9 new cloud tests: PKCE S256, authorize URLs/scopes, token parsing/refresh fallback, loopback callback, safe folder names, path traversal, encrypted-file whitelist, account JSON/client-ID lookup, Windows DPAPI round-trip).
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 7` / `versionName 0.1.3`, signed with the permanent release key (`349303c4…8f21`), permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`); Windows release `FileVersion 0.1.3+7`.
- **Assets:** `PixlGuard-0.1.3-android.apk` — 73,648,574 bytes, SHA-256 `8ca95cb4edf37bc0770d5eb581674b642ae82d2edb5a624da0c5c9ba096117ab`; `PixlGuard-0.1.3-windows-x64.zip` — 16,043,259 bytes, SHA-256 `e2b9824a4200de018f0081bd9b4ef72dcf69f27cffed6caaa4d6f83e7f08e489`; `SHA256SUMS.txt` — 192 bytes, SHA-256 `a5abbc12adec62bde2dee4088ceea11a897ed4e920b4eaf2bad27eacbf3a9c32`. Published as GitHub prerelease `v0.1.3`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 7`, `version_name: "0.1.3"`, `build_label: "0.1.3 beta"`, `size_bytes: 73648574`; Worker deployed as version `9cd1b7a7-104b-42b9-bfb8-56ffc63c8d0c` (a second deploy was needed before the live endpoint served build 7); 0.1.3 download URLs return 200 with matching sizes; homepage/security/license updated to 0.1.3 beta with cloud-account copy and 60 Flutter tests.
- **Not exercised:** **live** OAuth sign-in, token refresh, upload/download and restore against real Dropbox, Google Drive and OneDrive accounts (no client IDs/accounts configured this pass), and no emulator/device click-through of the new screens. Verify with throwaway vaults and test accounts before relying on cloud sync; see `docs/cloud-accounts.md` and `docs/verification.md` §16.

## Verification record (0.1.2 beta)

- **What changed:** the encryption-suite display name is now simply **QuillSeal** across app, website, docs and the public repo (no cryptographic, format, updater or network changes), plus vault-deletion shortcuts: a shield **Security & integrity** button in the mobile/small-window Explorer top bar, and dashboard vault-card menu entries **Security & integrity** and **Delete vault…** (deep-links to `/vault/:id/details?delete=1`, unlocks first when locked, then opens the typed delete confirmation).
- **App tests:** `flutter analyze` clean; `flutter test` → **51 passed**.
- **Worker tests:** `npm test` → **16 passed**.
- **Builds:** Android release APK `versionCode 6` / `versionName 0.1.2`, signed with the permanent release key (`349303c4…8f21`), permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`); Windows release `FileVersion 0.1.2+6`.
- **Assets:** `PixlGuard-0.1.2-android.apk` — 72,910,630 bytes, SHA-256 `9ddcb54d570ba37cf02ce07fe21683b58a13435f3704fe31f8265de21b8d3949`; `PixlGuard-0.1.2-windows-x64.zip` — 15,812,530 bytes, SHA-256 `246d771142763100bd846de36ed2562020d152299eb3a266332971eeb0cbc557`; `SHA256SUMS.txt` — 192 bytes. Published as GitHub prerelease `v0.1.2`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 6`, `version_name: "0.1.2"`, `build_label: "0.1.2 beta"`, `size_bytes: 72910630`; Worker deployed as version `30cf38e8-7242-4f85-ae3a-1ab169a35531`; live endpoint and 0.1.2 download URLs verified; homepage, security dossier and license footer updated to 0.1.2 beta and QuillSeal.
- **Not exercised:** no emulator or physical-device click-through of the new shortcuts in this pass; the real in-place 0.1.1 → 0.1.2 update and on-device biometric scan remain pending on a physical Android device (see `docs/verification.md` §13 and §15).

## Verification record (0.1.1 beta)

- **What changed:** new pixel brand. The supplied pixel-art wordmark was rebuilt as a crisp 301 × 56-cell pixel grid (3 px cells) → transparent vector SVGs, with a smooth keyhole cut into the P and a keyhole-P monogram icon on an ink tile. No Rust, vault-format, updater-logic or network changes.
- **App tests:** `flutter analyze` clean; `flutter test` → **51 passed** (unchanged suites; brand widgets render the new wordmark/monogram assets).
- **Builds:** Android release APK `versionCode 5` / `versionName 0.1.1`, signed with the permanent release key (`apksigner` verifies, certificate `349303c4…8f21`), permissions unchanged (`INTERNET`, `REQUEST_INSTALL_PACKAGES`, `USE_BIOMETRIC`, `USE_FINGERPRINT`). Windows release built (`FileVersion 0.1.1+5`).
- **Assets:** `PixlGuard-0.1.1-android.apk` — 72,910,630 bytes, SHA-256 `d732ac31fc42b8ba2ec30ce850d260bd16b4df9d91f67055e89e398554e041f0`; `PixlGuard-0.1.1-windows-x64.zip` — 15,811,144 bytes, SHA-256 `5908697561b306fdd3278b2c7197bcc0be58b11eb8062d7fafa1e8ce44388b43`; `SHA256SUMS.txt` — 192 bytes. Published as GitHub prerelease `v0.1.1`.
- **Manifest & site:** `ANDROID_UPDATE_MANIFEST` → `version_code: 5`, `version_name: "0.1.1"`, `build_label: "0.1.1 beta"`; live Worker verified. Website download cards, headers/footers, favicon, `og.png`, audit box and security dossier updated to 0.1.1 beta.
- **Not exercised:** no new emulator pass for this brand-only build; the in-app beta 3/4 → 0.1.1 install path and on-device biometric scan remain pending on a physical device as recorded in §13.

## Verification record (beta 3)

- **Worker tests:** `npm test` → **16 passed**, including `handleAndroidUpdate` (valid manifest, defaults, ten invalid-manifest cases, missing/invalid JSON, untrusted release-notes URL dropped). Local end-to-end suite re-run after the change: **177 checks passed**.
- **App tests:** `flutter test` → **38 passed**, including 9 new tests in `test/update_test.dart`: manifest parsing (valid; HTTP/untrusted-host/bad-sha/oversize/wrong-type/malformed JSON rejected), AppTheme/page-transition regressions, Settings Updates card (up-to-date, available → download → installer, permission prompt → settings → retry reusing the download, checksum mismatch → re-download, silent check failure stays quiet + manual error, download failure, narrow-screen no-overflow).
- **Builds:** Android release APK `versionCode 3`, signed with the permanent key (apksigner v2 verifies, certificate `349303c4…8f21`), now declaring `INTERNET` and `REQUEST_INSTALL_PACKAGES`; Windows release built (`FileVersion 0.1.0+3`).
- **Emulator QA (Android 15 / API 35 x86_64, debug build, live Worker):** Welcome → Settings opened cleanly with the new transition and no overflow; Settings → Updates auto-checked the live manifest and showed “PixlGuard is up to date (build 3)”. With a temporary manifest advertising build 4 (same beta 3 APK as the payload), tapping **Check for updates** showed “Update available: 0.1.0 beta 4 test · build 4 · 68.5 MB”; **Download & install** streamed the 71.8 MB APK with a live progress bar (8% → 51% → complete); the card then explained the missing install permission; **Allow update installs** opened Android’s “Install unknown apps → PixlGuard” screen; after enabling “Allow from this source” and returning, **Install update** ran native size + SHA-256 verification and opened the system package installer showing **“PixlGuard — Do you want to update this app?”**.
  The final confirmation was not tapped because the emulator ran a debug-signed build while the downloaded APK is release-signed (Android would reject that mismatch); the actual in-place install will be exercised with the next release (beta 4). The temporary manifest was reverted and the live endpoint re-verified (`version_code: 3`, `build_label: "0.1.0 beta 3"`). Emulator app uninstalled and emulator shut down.
- **Live endpoint:** `GET https://pixlguard.infinitepixelworks.workers.dev/api/updates/android` → `version_code: 3`, `version_name: "0.1.0"`, `build_label: "0.1.0 beta 3"`, `apk_url` = the beta 3 GitHub release asset, `sha256: 29b0b069…bdbd`, `size_bytes: 71861875`.
