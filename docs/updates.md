# In-App Updates (Android)

Since **beta 3 (v0.1.0-beta.3, build 3)**, the Android app updates itself from inside the app: **Settings → Updates** checks the latest published beta, downloads the APK with progress, verifies it against the published SHA-256, and hands it to Android's package installer for the final "Do you want to update this app?" confirmation. Testers no longer need to revisit the website or GitHub for each new beta.

> **Bootstrap note:** beta 3 is the first build that contains the updater. Installing beta 3 is therefore a one-time manual download (website or GitHub release). Every later beta (build 4 onward) can be delivered in-app.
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

1. Bump `pubspec.yaml` `version:` (`0.1.0+N`) and `AppInfo.buildNumber` (and `AppInfo.versionName` if needed) so the Android `versionCode` increases. Bump `AppInfo.buildNumber` **after** the previous manifest's `version_code` so the old build sees the new one.
2. Build and verify the Android release APK: `flutter build apk --release`, `apksigner verify --print-certs` (same certificate SHA-256 `349303c4…8f21`), `aapt2 dump badging` (versionCode N).
3. Package the Windows ZIP and APK, compute `SHA256SUMS.txt`, publish the GitHub prerelease (`gh release create v0.1.0-beta.N … --prerelease`), confirm the API digests match.
4. Update `website/wrangler.jsonc` → `vars.ANDROID_UPDATE_MANIFEST` (JSON string):
   ```json
   {"version_code":N,"version_name":"0.1.0","build_label":"0.1.0 beta N","channel":"beta",
    "apk_url":"https://github.com/bucks340/pixlguard/releases/download/v0.1.0-beta.N/PixlGuard-0.1.0-beta.N-android.apk",
    "sha256":"<apk sha256>","size_bytes":<apk bytes>,"released_at":"YYYY-MM-DD",
    "release_notes_url":"https://github.com/bucks340/pixlguard/releases/tag/v0.1.0-beta.N"}
   ```
5. `npx wrangler deploy` and check `GET /api/updates/android` returns the new `version_code`/`sha256` (allow a few seconds for propagation; add a cache-busting query if needed).
6. Optional QA: install the previous build on an emulator, open Settings → Updates, confirm the new build is offered and downloads.

The Worker rejects a manifest with a non-GitHub `apk_url`, a missing/invalid SHA-256, a non-positive or oversized `size_bytes`, or an invalid `version_code` with `503 UPDATE_MANIFEST_UNAVAILABLE`, so a misconfigured deploy cannot silently advertise a broken update.

## Security notes & limitations

- **Integrity:** the APK is fetched over HTTPS and its size + SHA-256 are checked natively before the installer is invoked; the installer additionally enforces that the APK is signed by the same key as the installed app. A tampered download is deleted and reported.
- **Trust anchor:** the manifest itself comes from our HTTPS Worker; compromise of the Cloudflare account/Worker could point the app at a different *validly hashed* APK — but Android would still refuse to install it unless signed with the PixlGuard release key. No certificate pinning is implemented.
- **No silent updates:** checks run only when Settings is opened (silent) or when the user taps Check for updates; downloads/installs are always explicit button presses, and Android's own confirmation dialog is always shown. Sideloaded apps cannot bypass that dialog without device-owner/Play privileges.
- **Cache:** the verified APK lives in app-private cache until installed or cleaned; it contains no vault data. A failed install leaves the old version untouched.
- **Windows:** no in-app updater yet (portable ZIP downloaded from the website/GitHub).
- **Beta expiry:** updating does not extend the beta; builds still switch to read/export-only after 5 February 2027 23:59:59 UTC. The update endpoint and app remain pre-audit.

## Verification record (beta 3)

- **Worker tests:** `npm test` → **16 passed**, including `handleAndroidUpdate` (valid manifest, defaults, ten invalid-manifest cases, missing/invalid JSON, untrusted release-notes URL dropped). Local end-to-end suite re-run after the change: **177 checks passed**.
- **App tests:** `flutter test` → **38 passed**, including 9 new tests in `test/update_test.dart`: manifest parsing (valid; HTTP/untrusted-host/bad-sha/oversize/wrong-type/malformed JSON rejected), AppTheme/page-transition regressions, Settings Updates card (up-to-date, available → download → installer, permission prompt → settings → retry reusing the download, checksum mismatch → re-download, silent check failure stays quiet + manual error, download failure, narrow-screen no-overflow).
- **Builds:** Android release APK `versionCode 3`, signed with the permanent key (apksigner v2 verifies, certificate `349303c4…8f21`), now declaring `INTERNET` and `REQUEST_INSTALL_PACKAGES`; Windows release built (`FileVersion 0.1.0+3`).
- **Emulator QA (Android 15 / API 35 x86_64, debug build, live Worker):** Welcome → Settings opened cleanly with the new transition and no overflow; Settings → Updates auto-checked the live manifest and showed “PixlGuard is up to date (build 3)”. With a temporary manifest advertising build 4 (same beta 3 APK as the payload), tapping **Check for updates** showed “Update available: 0.1.0 beta 4 test · build 4 · 68.5 MB”; **Download & install** streamed the 71.8 MB APK with a live progress bar (8% → 51% → complete); the card then explained the missing install permission; **Allow update installs** opened Android’s “Install unknown apps → PixlGuard” screen; after enabling “Allow from this source” and returning, **Install update** ran native size + SHA-256 verification and opened the system package installer showing **“PixlGuard — Do you want to update this app?”**.
  The final confirmation was not tapped because the emulator ran a debug-signed build while the downloaded APK is release-signed (Android would reject that mismatch); the actual in-place install will be exercised with the next release (beta 4). The temporary manifest was reverted and the live endpoint re-verified (`version_code: 3`, `build_label: "0.1.0 beta 3"`). Emulator app uninstalled and emulator shut down.
- **Live endpoint:** `GET https://pixlguard.infinitepixelworks.workers.dev/api/updates/android` → `version_code: 3`, `version_name: "0.1.0"`, `build_label: "0.1.0 beta 3"`, `apk_url` = the beta 3 GitHub release asset, `sha256: 29b0b069…bdbd`, `size_bytes: 71861875`.
