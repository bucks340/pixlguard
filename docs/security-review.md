# Security Self-Review — PixlGuard 0.1.0

This is an internal self-review performed during development. **It is not a substitute for an independent third-party security audit.** Commercial release requires external review of the Rust core, platform bridges, and release artifacts.

**Naming note:** PixlGuard's encryption suite is branded **QuillSeal** (see [`quillseal.md`](quillseal.md)). That is a display name for the existing Argon2id + HKDF-SHA256 + XChaCha20-Poly1305 construction; no primitives, format identifiers or cryptographic code changed, and the branding implies no novelty, audit or independent validation.

## 1. Review scope

- `rust/crates/crypto`: Argon2id, HKDF-SHA256, XChaCha20-Poly1305, key wrap/unwrap, CSPRNG IDs, zeroization, AAD encoding.
- `rust/crates/metadata`: directory/root records, AAD binding, name validation, portable naming.
- `rust/crates/file-engine`: file framing, header/chunk authentication, EOF checks, streaming boundaries, cancellation.
- `rust/crates/vault`: config, key handling, session lifecycle, auto-lock, commits, import/export, integrity, cleanup, streaming, locking.
- `rust/crates/bridge`: API exposure, no key material in signatures/DTOs, error mapping.
- Flutter: SQLite contents, password controller lifetime, auto-lock timers, lifecycle handling, Android SAF Kotlin bridge, file operations, error messages.

## 2. Checklist and status

| Area | Check | Status |
|---|---|---|
| Primitives | No hand-written cryptography; established RustCrypto crates | Pass |
| Password KDF | Argon2id v1.3; unique 32-byte salts; bounds validated; defaults 64 MiB/3/4 | Pass |
| Key wrapping | Random 256-bit master key per vault; XChaCha20-Poly1305; random 24-byte nonce; AAD binds params/version/vault ID/suite | Pass |
| Password change | Atomic config replacement; re-wraps same key only; old password invalid; test confirms objects unchanged | Pass |
| Metadata | Encrypted names and structure; random physical names; AAD binds record type + physical ID + vault ID; root AAD binds vault | Pass |
| Physical/logical IDs | Stable logical folder IDs, fresh physical IDs per commit; node payload logical ID checked against parent reference | Pass |
| File chunks | Per-file HKDF key; separate header/chunk keys; per-index nonce; full context in AAD; exact chunk count/lengths; exact EOF | Pass |
| File tamper tests | Header/payload bit flips, reorder, duplication, removal, truncation, append, cross-file/vault swap, wrong key | Pass |
| Confidentiality tests | Raw vault bytes/names scanned for plaintext markers, file/folder names, passwords | Pass |
| Key exposure via FFI | No API accepts/returns keys; only session IDs/DTOs; `SecretKey` non-clone, redacted, zeroizing | Pass |
| Key exposure via Dart/SQLite | SQLite schema/values contain no password/key; no logs of secrets; no clipboard use | Pass |
| Memory hygiene | Master/subkeys zeroized on lock; file chunk buffers zeroized; Dart strings not zeroizable (documented limitation) | Partial (inherent) |
| Session locking | Advisory file lock; lock waits for active operations; streaming sessions cleared; temp files removed | Pass |
| Auto-lock | Rust reaper + per-command expiry + UI timer; active operations keep session awake; background/minimize/close locking | Pass |
| Temp files | Encrypted temp for import; hidden temp + atomic replace for export; staging dir for folder export; guards remove on cancel/fail | Pass |
| No silent overwrite | Fail unless explicit `Overwrite`; export no-replace move when `overwrite=false`; folder exports refuse existing destination | Pass |
| Android streaming | Rust performs crypto; bounded chunks; no plaintext temp files; partial SAF doc deleted on cancel/fail; stream sessions dropped on lock | Pass (code review; device testing limited — see §4) |
| Android SAF bridge | Paths validated to app-private filesDir for copy helpers; no shell commands; no broad storage permissions; URI-only document access | Pass |
| Android recents capture | `FLAG_SECURE` set in MainActivity for release builds (debug builds allow QA screenshots) | Pass |
| SAF + lifecycle | Own SAF picker does not trigger lock-on-background; genuine backgrounding locks | Pass (verified on Android 15 emulator) |
| Network/telemetry | No HTTP/socket code; no telemetry dependencies; app functions offline | Pass |
| Dependency hygiene | Pinned versions; `cargo audit`/`deny` recommended in release pipeline | Pending final audit tooling |
| External audit | Third-party review | **Not performed** |

## 3. Findings addressed during development

### F1 — Root/Directory identity ambiguity (fixed)

**Initial issue:** physical copy-on-write node IDs were also used as client folder handles, so logical IDs changed after commits.

**Resolution:** introduced stable logical directory IDs plus per-commit physical node object IDs. AAD binds the physical object ID; encrypted payloads authenticate the logical ID; root state stores both. Regression tests cover stable IDs and `list_folders`.

### F2 — Folder import placeholder nodes became unreachable (fixed)

**Initial issue:** in the first COW implementation, newly created placeholder folders were left as unreachable nodes after remapping, failing tree validation.

**Resolution:** commit processing was rewritten for explicit logical→physical remapping with deepest-first rewrites and full validation before/after; tests cover nested imports, moves, merges, deletions.

### F3 — Misleading test expectations and test-only defects (fixed)

- Auto-lock test originally polled a command that refreshed activity; corrected to poll session registry without touching the session.
- Windows byte-range lock also blocks reads of `.lock`; tests skip `.lock` when scanning bytes.
- Streaming tamper test adjusted to the actual AEAD chunk boundary (1 MiB chunk delivered before final-chunk failure), matching the security property that callers must delete output on final error.

### F4 — Flutter password strength meter not live-updating (fixed)

The create-vault meter only rebuilt when an error was already present. Password/confirm `onChanged` handlers were corrected to always rebuild the meter/feedback.

### F5 — Android SAF stream export partial output on failure (mitigated by design)

Rust `DecryptReader` exposes a chunk's plaintext only after that chunk authenticates. A later chunk failure/truncation cannot retract earlier authenticated chunks. Android export handles this by aborting/deleting the destination document on any error or cancellation; UI informs the user that the incomplete document was removed. Windows export writes only to a hidden temp file and removes it on failure. This is documented as the required caller contract in `docs/vault-format-v1.md` and tests.

### F6 — Android manifest/namespace and minSdk mismatch (fixed)

Removed legacy package attribute from the Rust plugin manifest; set application minSdk to 26 to match the plugin.

### F7 — Window manager API change in environment (fixed)

`window_manager 0.7.x` defaults to a new native API; PixlGuard uses its `legacy.dart` entry and direct window setup calls to avoid an initialization hang. This is an info-level deprecation and should be migrated before the 0.5 compatibility API is removed upstream.

## 3.1 Findings discovered and fixed during Android runtime verification

### F8 — SAF picker triggered lock-on-background (fixed)

Launching Android's system document/tree picker pauses `MainActivity`. The lifecycle observer treated this as backgrounding, locked the vault, and the picker returned to a locked vault, making SAF import/export unusable. `PlatformFileService.isPickerActive` now tracks intentional picker sessions so lifecycle locking is suppressed only for PixlGuard's own picker; genuine backgrounding still locks (verified on an Android 15 emulator). Returning from a picker records activity.

### F9 — Dialog text controller disposed during exit animation (fixed)

`showDialog` resolves when a route is popped while the dialog is still animating out. Three prompt dialogs disposed their `TextEditingController` immediately, triggering a Flutter framework `_dependents.isEmpty` assertion on Android. Non-secret prompt controllers are now disposed after the exit transition (`disposeControllerAfterDialogExit`); password dialogs own and clear controllers inside stateful widgets.

### F10 — Cloud-synced folders and Android backup paths (controls added)

- **Windows cloud folders:** `detectCloudSyncProvider` recognizes common sync-folder paths for guidance only. Before unlock, `findSyncConflictFiles` scans `vault.pxl` and `state/root.pxr` for conflict copies and prompts for explicit confirmation. Security & integrity warns about conflicts and disables unused-data cleanup while conflicts exist; cleanup also re-scans immediately before running.
- **Android linked cloud folder:** SAF tree access requests read+write at pick time (`pickTree`/`pickExportTree`). Uploads are ordered objects/nodes/config first, `state/root.pxr` last, then obsolete objects are removed; restore downloads to staging, validates with Rust (`inspectVault`) and checks the same vault ID before swapping in place with rollback. Cloud folder operations require the vault to be locked for a consistent encrypted snapshot.
- **Android single-file `.pxbackup`:** plain ZIP of already-encrypted files only; native exporter/importer validate app-private paths and whitelist entry names; importer rejects duplicates/unexpected entries and caps entry count; Rust validates before registration. Share uses a read-only FileProvider URI valid only for the cache file. No plaintext or key material enters the archive.
- **Residual risks:** no Dropbox API integration; no multi-writer merge; the Dropbox Android app generally lacks SAF folder-tree support, so Android Dropbox use relies on sharing/saving `.pxbackup` and later downloading/importing it. Cloud version history of `vault.pxl` can retain an old password-wrapped envelope for the same master key (documented in `docs/cloud-sync.md`). Verified on the emulator with a local SAF folder as cloud provider; actual Dropbox share-target upload and real Dropbox/Google Drive providers still need physical-device verification.

### F11 — Litecoin checkout & license activation backend (website Worker + D1)

- **Scope:** `website/src/{worker,api,chain,license,util}.js`, `website/migrations/0001_licensing.sql`, `/license` page. Not linked into the Rust core or Flutter apps; vault data never reaches it.
- **Payment verification:** txids are validated as 64 hex, fetched server-side from an Esplora-compatible Litecoin API, and outputs paying the order's stored receiving address are summed. The client never supplies amounts, addresses or confirmation counts. Credit requires `REQUIRED_CONFIRMATIONS` (2), which the Worker computes from the explorer's tip height. A txid is globally unique in `order_txids`, claimed via `INSERT … ON CONFLICT DO NOTHING` followed by an owner check, so one payment cannot be replayed across orders.
- **Quote integrity:** prices come from the median of three independent public spot sources (Kraken, Coinbase, Bitstamp) with a 2% buffer; the LTC amount and receiving address are fixed on the order at creation; the receiving address must pass a full bech32 (mainnet `ltc1`, witness v0, 20/32-byte program) checksum validation. Quotes are locked for 30 minutes; expired quotes accept txids for 24 hours so late-confirmed payments are not lost.
- **Settlement idempotency:** marking an order paid and inserting its license row happen in one D1 batch; the license row is copied from pre-generated key material on the order (`ON CONFLICT(order_id) DO NOTHING`), so concurrent polls cannot issue two licenses or lose a key.
- **Key & certificate handling:** license keys are 100-bit Crockford base32 values from `crypto.getRandomValues`; only SHA-256 hashes are stored in `licenses`. Certificates are Ed25519-signed (`PXL1.payload.sig`) with a 45-day validity; the private key is a Worker secret stored outside both repositories, the public key is public config. `validate` accepts expired-but-signed certificates only to renew them after checking activation and license state in D1.
- **Device cap:** 10 active devices per key, enforced by a conditional `INSERT … SELECT … WHERE (SELECT COUNT(*) … revoked_at IS NULL) < max_devices`; reactivation of a removed device is conditional on a free seat. Re-activating the same device reuses its seat. Device names are length-capped and control-character-stripped; the `/license` UI renders them with `textContent` only.
- **Abuse controls:** per-IP order rate limit (12/h) on a salted SHA-256 of the client IP (raw IP never stored); 4 KiB JSON body cap; no CORS headers; strict CSP on the page (self-hosted scripts only; QR generated locally); `Cache-Control: no-store` on API responses; generic error messages; no stack traces returned.
- **Residual risks:** reliance on a single public explorer API for outputs/confirmations (add a second provider for cross-checking before higher volume); no cleanup job for abandoned orders; order id is a bearer secret (stored in browser `localStorage` on the buyer's device); plaintext key remains on the paid order row for buyer retrieval and there is no email recovery; operator D1 access is trusted; sales closed (`SALES_OPEN=false`, `LTC_ADDRESS=""`) until audit, wallet configuration and app-side activation ship.

### F12 — Android in-app beta updater (beta 3)

- **Scope:** `lib/core/update/update_service.dart`, the Updates card in `lib/features/settings/settings_screen.dart`, `MainActivity.kt` (`canInstallUpdates`, `openUpdateInstallSettings`, `installUpdate`, `verifyUpdateFile`), `AndroidManifest.xml` (`INTERNET`, `REQUEST_INSTALL_PACKAGES`), `res/xml/file_paths.xml` (`updates` cache path), and the Worker's `GET /api/updates/android` (`handleAndroidUpdate`). Vault and Rust code are untouched.
- **Network surface:** vault operations never use the network. The updater sends an unauthenticated GET to our Worker manifest and downloads the APK from the official GitHub release over HTTPS; no account, identifier, vault data or filename is sent. Windows has no updater and makes no update requests. Checks run only when Settings opens (silent; failures ignored) or when the user taps Check for updates; downloads and installs always require explicit taps.
- **Manifest validation (defence in depth on both sides):** the Worker only serves a complete manifest from the `ANDROID_UPDATE_MANIFEST` config var (rejects non-GitHub `apk_url`, bad SHA-256, non-positive/oversized size, invalid version; drops untrusted release-note URLs). The app independently requires: HTTPS; `apk_url` on `github.com/bucks340/pixlguard/releases/download/`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com` or our Worker; 64-char lowercase-hex SHA-256; bounded size; integer version code.
- **Download & verification:** the APK streams to `<cacheDir>/updates/pixlguard-<versionCode>.apk.part` with a size cap and exact Content-Length check; it is renamed only when complete. Native `verifyUpdateFile` canonicalises the path and requires the file to sit directly in `<cacheDir>/updates/`, be a regular `.apk`, match the expected byte length, and match the SHA-256 (streamed `MessageDigest`). Any mismatch deletes the file and returns `CHECKSUM_MISMATCH`; only a verified file is exposed through the existing read-only FileProvider (`updates/` cache path) and opened with `ACTION_VIEW` (`application/vnd.android.package-archive`, read grant). Android's installer enforces the permanent release signature and shows the final confirmation.
- **Install permission:** if `canRequestPackageInstalls()` is false, the app opens `Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES` for itself and waits for the user; no install is attempted without it. The user must also confirm the system installer dialog (sideloaded apps cannot silently self-update).
- **Tests:** 16 Worker unit tests (7 invalid-manifest cases + defaults + untrusted notes URL), 9 app widget/unit tests (manifest parsing, Settings card states, permission retry, checksum mismatch, silent error handling, narrow layout), emulator QA of the check → download → progress → permission → SHA-256 → system installer path (temporary build-4 manifest, then reverted).
- **Residual risks:** manifest authenticity relies on HTTPS to the Worker (no certificate pinning); a compromised Worker could advertise another APK, but the release signing key still gates installation. The verified APK stays in app-private cache until installed/cleaned. No background or silent updates. Final in-place install (confirming the system dialog) was not completed on the emulator because it ran a debug-signed build against a release-signed APK; it will be exercised with beta 4. Android now declares `INTERNET` and `REQUEST_INSTALL_PACKAGES`, so marketing/security copy was changed from “no network features” to “vaults offline; network used only for updates/licensing”.

### F13 — Android biometric unlock (beta 4)

- **Scope:** `lib/core/security/biometric_service.dart` (MethodChannel `com.infinitepixelworks.pixlguard/biometric`), `unlock_screen.dart` (biometric button, auto-prompt, post-unlock enrollment offer, stale-password handling), `vault_details_screen.dart` (status card, disable, clearing on password change/delete), `MainActivity.kt` (`status`, `isEnrolled`, `enable`, `unlock`, `disable`, `offerDismissed`, `dismissOffer`; now extends `FlutterFragmentActivity` for `androidx.biometric:biometric:1.1.0`), `AndroidManifest.xml` (`USE_BIOMETRIC`/`USE_FINGERPRINT` merged from the library). No Rust or vault-format changes.
- **Key protection:** per-vault AES-256 Keystore key (`AndroidKeyStore`, alias `pixlguard_bio_<vaultId>`) with `PURPOSE_ENCRYPT|DECRYPT`, `BLOCK_MODE_GCM`, no padding, 256-bit, `setUserAuthenticationRequired(true)`, `setInvalidatedByBiometricEnrollment(true)`, `setUnlockedDeviceRequired(true)` (API 28+), and per-use `AUTH_BIOMETRIC_STRONG` authentication (`setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)` on API 30+; `setUserAuthenticationValidityDurationSeconds(-1)` on API 26–29). The vault password is encrypted with AES-256-GCM (random 12-byte IV from the cipher, 128-bit tag) and stored as `Base64(iv‖ciphertext)` in app-private SharedPreferences `pixlguard_biometric`; no plaintext password is stored. Disabling, password change, vault deletion and invalidation delete both the Keystore key and ciphertext.
- **Prompt & unlock:** `BiometricPrompt` (androidx compat) with `BIOMETRIC_STRONG` only, `CryptoObject(cipher)`, negative button “Cancel”/“Use password”. On success the authenticated cipher's `doFinal` decrypts the password; the byte array is zeroized after creating the Dart string. The password is returned over the MethodChannel, used once for `EngineService.unlockVault` (Rust Argon2id + XChaCha20-Poly1305), and the vault master key remains in Rust only.
- **Flow hardening:** enrollment is offered only after a successful password unlock (password verified by Rust; no extra password prompt), and only when `BiometricManager.canAuthenticate(BIOMETRIC_STRONG)` is success; “Not now” is remembered per vault; cancelled/failed scans do not block unlocking; stale stored passwords (`INVALID_PASSWORD` on biometric unlock) are deleted and the password field is focused with an explanation; `INVALIDATED`/`NOT_ENROLLED`/unavailable states remove the broken enrollment and hide the biometric button; biometric unlock remains available in the read-only post-beta state (unlocking is a read operation). Android auto-prompt fires once per UnlockScreen instance; a user cancel leaves the password form ready.
- **Tests:** 6 `BiometricService` unit tests over a mocked MethodChannel (status mapping/errors, enrolled defaults, enable/unlock/disable arguments, CANCELLED/INVALIDATED mapping, missing-plugin fallbacks, offer flags) and 7 UnlockScreen widget tests (button + unlock via returned password, auto-prompt, hidden when unavailable/not enrolled, cancel stays quiet, invalidated fallback, stale password cleanup then password unlock, enrollment offer/accept/decline/dismissed/cancelled). `flutter analyze` clean; `flutter test` 51 passed.
- **Residual risks:** Keystore/OS compromise or an unlocked, rooted device could expose the stored password (Keystore TEE/hardware protections are trusted; no StrongBox requirement); password strings exist transiently in Dart/Kotlin memory during unlock/enable; a newly enrolled biometric requires the password to re-enable (by design); biometric unlock does not replace the password and is not claimed to be more secure than the password itself. The native Keystore/BiometricPrompt path compiled in debug/release builds and the app launches under `FlutterFragmentActivity`, but an on-device biometric scan was **not** exercised at this pass (the test emulator's lock-screen/PIN enrollment crashed the emulator; see `verification.md` §13). Treat runtime biometric verification on a physical device as pending.

### F14 - Built-in cloud accounts (0.1.3)

- **Scope:** `lib/core/cloud/*` (models, HTTP wrapper, OAuth PKCE + loopback server, token storage, provider clients for Dropbox/Google Drive/OneDrive, accounts notifier), `lib/features/cloud/cloud_accounts_screen.dart` (Settings → Cloud accounts, `/settings/cloud`), `lib/features/vaults/cloud_account_sync.dart` (link/upload/restore/unlink), `lib/features/vaults/vault_details_screen.dart` (Cloud sync card; section renumbering), `lib/features/settings/settings_screen.dart` (Cloud accounts entry), DB v3 columns (`cloud_provider`, `cloud_account_id`, `cloud_remote_folder`), Android `MainActivity.kt` channel `com.infinitepixelworks.pixlguard/cloud` (`openUrl`, `storeSecret`, `loadSecret`, `deleteSecret`), `AndroidManifest.xml` INTERNET comment. No Rust, vault-format or vault-crypto changes.
- **Auth:** Authorization Code + PKCE (S256; 43-char verifier; random `state`; `redirect_uri` fixed to `http://localhost:53682/oauth/callback`); loopback `HttpServer` bound to `127.0.0.1` and `::1` only, serves the callback path, returns a static HTML completion page, verifies `state` before exchanging the code, 5-minute timeout, closed in `finally`; port-busy errors surfaced. No client secret (public clients). Provider scopes are least-privilege: Dropbox app folder (`account_info.read`, `files.metadata.read`, `files.content.read/write`), Google `drive.file` + OIDC profile, OneDrive `Files.ReadWrite.AppFolder` + `User.Read` + `offline_access`. Client IDs are user-supplied (Settings or `--dart-define`) and non-secret.
- **Token storage:** Android — AES-256-GCM under a non-biometric Android Keystore key (`pixlguard_cloud_v1`), ciphertext in app-private SharedPreferences `pixlguard_cloud_secrets`; Windows — DPAPI (`CryptProtectData` current-user scope) files under the app support directory. Tokens never enter SQLite, logs or vault files. `withAccount` refreshes when near expiry and once on 401/403; refresh failure marks `needs_reauth` and asks the user to reconnect. Disconnect deletes the token blob, unlinks all vaults for that provider and leaves remote data untouched.
- **Sync integrity:** providers expose only encrypted-path operations relative to the provider's PixlGuard app root; paths are segment-validated against traversal and restore accepts only the whitelist (`vault.pxl`, `state/root.pxr`, `nodes/<32 hex>.pxd`, `objects/<32 hex>.pxf`). Upload locks the vault first, then creates folders and uploads nodes/objects/`vault.pxl`, commits `state/root.pxr` last, and deletes obsolete whitelisted files only afterwards. Restore locks the vault, streams whitelisted files to staging (`.part` rename), runs Rust `inspectVault`, checks the vault ID, swaps with rollback, and cleans staging on failure/cancel. Progress/cancel uses the existing transfer dialog (cancel stops between items; staging is deleted unless replaced).
- **Flow hardening:** cloud account mutations (connect/link/upload/restore) are disabled in the post-expiry read-only beta; Disconnect stays available. Download responses are capped for JSON error bodies; file writes stream to disk. `withAccount` retries a whole operation after one token refresh (idempotent overwrites on upload/restore staging). Dashboard/Explorer delete shortcuts and Settings entry remain unchanged.
- **Tests:** 9 new tests in `test/cloud_test.dart`: PKCE S256 derivation, authorize URLs/scopes for all three providers, token response parsing/refresh fallback/error, loopback callback server (code/state), safe account folder names, remote path traversal rejection, encrypted-file whitelist, account JSON/client-ID lookup, and a Windows DPAPI file round-trip (ciphertext does not contain the token). `flutter analyze` clean; `flutter test` → **60 passed**. Worker tests unchanged (16 unit).
- **Residual risks:** real OAuth sign-in, token refresh, upload/download and restore against live Dropbox, Google Drive and OneDrive accounts were **not** exercised in this pass (no OAuth client IDs/accounts configured); only pure helpers, the loopback server, DPAPI storage and compilation were verified. Provider-specific API/path/limit bugs may therefore remain and should be checked with throwaway vaults and test accounts before relying on it. Provider account compromise can read metadata and delete/roll back the mirror; no certificate pinning; sync is manual/single-writer; tokens are protected by Keystore/DPAPI and the OS account. The loopback listener is briefly open during sign-in; PKCE and `state` mitigate local callback races.

### F15 - Dropbox live folder sync (0.1.8)

- **Scope:** `lib/core/live_sync/` (`live_sync_engine.dart`, `live_sync_remote.dart`), `lib/domain/models/live_sync_pair.dart`, `lib/data/repositories/live_sync_repository.dart`, DB v4 table `live_sync_pairs`, `lib/features/cloud/live_sync_screen.dart` (route `/vault/:vaultId/live-sync`), foreground timer/lifecycle triggers in `lib/app/pixlguard_app.dart`, entry points in `lib/features/vaults/vault_details_screen.dart`, `DropboxProvider.listTree`/`ensureFolder` additions, Full Dropbox setup guidance. No Rust, vault-format or vault-crypto changes.
- **Data flow & trust boundary:** live folder sync is intentionally a **plaintext** two-way sync of a user-chosen Dropbox folder with a user-chosen folder inside an unlocked vault. Vault files are exported one at a time to app-private temp storage (`<supportDir>/live_sync_tmp/<pairId>/<random>/<entry name>`) and uploaded to Dropbox with the existing `DropboxProvider`; Dropbox files are downloaded to temp storage and imported with `EngineService.importFile` (encrypted by Rust). The temp directory is deleted in `finally` after every pass; a hard crash may leave temp files until the next pass for that pair (cleared before each pass). The vault remains encrypted at rest on the device; **Dropbox sees plaintext contents, names and sizes** of the paired folder. UI confirmations, banners, setup steps, website and docs state this explicitly.
- **State & privacy:** `live_sync_pairs` stores provider/account id, the user-selected Dropbox folder path, vault folder id/path, enabled flag, last sync/error and per-path JSON with Dropbox `content_hash`, vault entry id, size and mtime. No file contents, keys or unrelated vault names are stored; remote paths are the synced folder's own paths. Existing token storage (Keystore/DPAPI) and OAuth scopes are reused; no new permissions or endpoints beyond Dropbox API hosts already declared.
- **Integrity & failure handling:** change detection uses Dropbox `content_hash` (SHA-256 of concatenated 4 MiB block SHA-256s, verified against Dropbox docs and unit tests) and vault entry id/size/mtime; remote change fallback compares size only. Conflicts keep both copies rather than overwriting (`<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>` in vault and Dropbox); deletes propagate only when the other side is unchanged since last sync, otherwise the changed side wins. File-vs-folder name collisions stop the pass before any mutation. A pass only persists new state after completing; errors are stored on the pair and shown in the UI; partial passes retry idempotently from the prior state. Pair-scoped `_busy` guard prevents overlapping passes; beta-expiry check blocks sync in the read-only build and disables UI actions.
- **Tests:** 4 new unit tests in `test/live_sync_test.dart` (Dropbox content hash small/empty/multi-block, pair map round-trip with state, root-path display) → `flutter test` **64 passed**; `flutter analyze` clean. A temporary local probe ran 14 end-to-end sync scenarios against the real Rust vault and an in-memory `LiveSyncRemote` (initial pull, idle pass, local add/modify upload, remote modify download, conflict both copies, local/remote deletes, new empty remote/local folders, folder deletion with unchanged vs locally modified contents, recursive local folder delete, identical-file adoption); probe removed afterwards.
- **Residual risks:** live Dropbox API calls (folder listing with Full Dropbox, upload/download/delete, `content_hash` values) and OAuth reconnect were **not** exercised against a real Dropbox account in this pass. Full Dropbox apps can see the whole Dropbox account (by design, limited to the four scopes); users must create a Full Dropbox developer app because Dropbox cannot change an existing app's access type. Foreground-only (~15 s timer, resume/unlock, Sync now); no OS virtual drive yet; no background service; single Dropbox account/pair; large files pass through app-private temp storage during a pass (double disk usage transiently). Any process with access to the Dropbox account can read the plaintext synced folder; conflicts are kept as copies rather than merged.

### F16 - Transparent logo keyhole (0.1.9)

- **Scope:** brand artwork only — `assets/brand/pixlguard-wordmark.svg`, `pixlguard-wordmark-reversed.svg`, `pixlguard-mark.svg`, rasterized PNGs, Android mipmaps, `windows/runner/resources/app_icon.ico`, website `pixlguard-*.svg`, `favicon.svg`, `favicon.ico`, `favicon-64.png`, `apple-touch-icon.png`, `og.png`, and a doc comment in `lib/core/widgets/brand_mark.dart`. No Rust, vault-format, crypto, cloud, network, permission or DB changes.
- **Change:** the keyhole ("lock") in the P was previously an opaque overlay painted `#FFFFFF` on the primary wordmark (visible as a white keyhole on the website's paper background), `#16191D` on the reversed wordmark and `#005B7F` on the icon tile. The P outline already contains the keyhole as an open subpath, so the overlay paths were removed; the keyhole is now a genuine transparent cut-out in every asset. Icon tiles and favicons show the tile colour through the cut-out (visually unchanged); primary/reversed wordmarks and the OG card now reveal their background.
- **Verification:** SVG inspection (no `#FFFFFF` in primary, no `#16191D` keyhole in reversed, no `#005B7F` path in mark), RGBA alpha probe at the keyhole centre = 0 in the rendered wordmark PNG, previews reviewed on paper/white/ink backgrounds and icons at 24–180 px; `og.png` regenerated with the same 1200×630 layout. `flutter analyze` clean; 64 Flutter tests pass; Rust/worker tests unchanged.
- **Residual risks:** none security-relevant; transparency depends on the P path winding rule (rendered correctly by resvg and browsers; tested SVG/PNG assets only, no runtime SVG parsing in the app).

### F17 - Windows EXE installer (0.1.9)

- **Scope:** `apps/pixlguard_flutter/windows/installer/pixlguard.iss` (Inno Setup 6), installer artifact `PixlGuard-0.1.9-windows-x64-setup.exe`; no changes to app code, Rust core, vault format, cloud sync or the Android build.
- **Behavior:** wraps the same 0.1.9 Release folder. `PrivilegesRequired=lowest` → per-user install into `%LOCALAPPDATA%\Programs\PixlGuard` with no UAC/admin elevation; Start Menu shortcut, Uninstall shortcut, optional Desktop shortcut task; `CloseApplications=yes`; uninstaller removes only installed files/shortcuts (no `[UninstallDelete]` of user data). It never reads or writes vaults, `%APPDATA%` app settings or cloud tokens; the app's own DPAPI token store and Keystore equivalent are untouched.
- **Verification:** silent install/uninstall tested twice (with and without icons) — exit 0, files + shortcuts created/removed, installed `pixlguard.exe` FileVersion `0.1.9+13`; setup EXE VersionInfo `0.1.9.13` / `0.1.9 beta`, `CompanyName=Infinitepixelworks`. Built with LZMA2.
- **Signing status & residual risk:** **unsigned** (`Get-AuthenticodeSignature` → `NotSigned`); no code-signing certificate exists in the project. SmartScreen will warn ("Unknown publisher"); users should verify the published SHA-256. A trusted signature needs an OV/EV code-signing certificate or Azure Trusted Signing with verified publisher identity — documented `signtool` steps in `docs/development.md`; a self-signed cert would not help other users. Installer integrity therefore relies on HTTPS to GitHub + published SHA-256 until a real certificate is provisioned. No in-app Windows updater; no MSIX. The installer script is source-controlled but not yet wired into a reproducible CI pipeline.

## 4. Open items and limitations before commercial release

1. **Independent security audit** of crypto usage, file format, tree commit algorithm, FFI boundary, Kotlin bridge, and Windows/Android lifecycle code. Required before commercial claims.
2. **Android verification**: Builds (debug + release) and runtime flows were verified on an Android 15 (API 35) x86_64 emulator with host GPU: create vault, unlock, SAF single-file and nested-folder import, SAF single-file and folder export (SHA-256 matched), no-overwrite guard, integrity verification, encrypted backup export, uninstall/reinstall + backup import/restore + unlock, and background auto-lock. The cloud/backup pass additionally verified on the emulator: link SAF cloud folder + encrypted upload, update upload (new node/root, hashes matched), `Save backup file` `.pxbackup`, share-sheet launch (no share-target apps on the AOSP image), full uninstall/reinstall + `.pxbackup` import + unlock, vault-folder import auto-link, and restore-from-cloud replacing a local change. Not yet verified: physical ARM devices, real Dropbox/Google Drive/OneDrive providers and actual Dropbox share-target upload, SD cards, low-memory devices, very large multi-GB SAF transfers, provider size/name edge cases, and process-death mid-transfer recovery. Software-rendered emulator modes (`swiftshader_indirect`/`guest`) crashed the host `qemu-system-x86_64-headless` process when rendering the app; host-GPU mode was stable, so an emulator/GPU limitation rather than an app crash is suspected but physical-device verification is still required.
3. **Biometric unlock (Android, beta 4)** is implemented behind a per-vault Android Keystore key with strong-biometric auth-per-use and biometric-enrollment invalidation; the stored vault password is AES-256-GCM ciphertext, never plaintext (review F13). It remains unverified on a physical device / on-device scan at this pass. Windows Hello is not implemented; any future desktop implementation must likewise gate key material behind OS auth-per-use. Do not store passwords in plaintext secure storage.
4. **Built-in cloud accounts (0.1.3)** are implemented with OAuth PKCE, loopback callback, Android Keystore / Windows DPAPI token storage and encrypted-only mirror sync (review F14), and **Dropbox live folder sync (0.1.8)** adds foreground two-way plaintext folder sync with conflict copies and delete propagation (review F15), but live sign-in/upload/restore/live-sync against real Dropbox, Google Drive and OneDrive accounts has not been exercised yet. Verify end-to-end with developer apps on Windows and Android before the paid release; pCloud, WebDAV and S3 are not implemented, the encrypted mirror is manual, and there is no OS virtual drive yet (Android DocumentsProvider / Windows WinFsp/Dokany/Cloud Files API are future phases).
5. **Rollback protection** is not provided; a trusted monotonic counter or signed head stored elsewhere would be needed for stronger anti-rollback at the cost of portability/backup complexity.
6. **Dependency advisory/license audit** (`cargo audit`, `cargo deny`, `flutter pub outdated` review) should run in CI on pinned lockfiles.
7. **Release signing/provenance**: the Android beta APK is signed with the permanent release key (PKCS12 keystore kept outside the repository; certificate SHA-256 `349303c4…8f21`; verified with `apksigner`, APK Signature Scheme v2). Windows beta builds are unsigned (no code-signing certificate yet), so SmartScreen may warn. Hardened build flags, an SBOM and documented offline signing-key custody/backup are still recommended before the paid release.
8. **Windows temp export cleanup on hard crash**: hidden `.pixlguard-export-*.tmp` files could remain after power loss; consider startup cleanup in destination folders is not tracked by the app. User documentation should mention this.
9. **Auto-lock during active operations**: registry operations keep a session awake until completion; a very long operation (e.g., multi-hour import) can keep the vault unlocked while actively working. Streaming SAF transfers touch activity per chunk, so they keep the session awake while data is flowing; if the app stalls silently mid-transfer, standard inactivity rules eventually lock and clear streams. Confirm this matches intended UX.
10. **Process memory**: Flutter/Dart heap holds filenames, metadata, and transient password strings; only Rust buffers/keys are zeroized. OS-level swap/hibernation protections are assumed.
11. **Source license**: the application source remains private; the public `bucks340/pixlguard` repository contains only release assets, docs, website source and the issue tracker. Add an explicit source license before ever publishing the application source.
12. **Public beta expiry is not DRM**: the 5 Feb 2027 read-only cut-off is a local clock check in the UI and `EngineService` write guard (`BETA_EXPIRED`). A determined user can bypass it by rebuilding from source or manipulating the environment; it exists so the official beta build cannot remain an unlimited free copy. It is not a license-enforcement boundary. Do not describe the paid launch as audited or production-ready until the independent audit is complete.

## 5. Verification commands used

```powershell
# Rust
cd rust
cargo test --workspace
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings

# Flutter
cd apps/pixlguard_flutter
flutter pub get
flutter_rust_bridge_codegen generate
flutter analyze
flutter test
flutter build windows --debug
flutter build windows --release
flutter build apk --debug
flutter build apk --release
```

See [`docs/verification.md`](verification.md) for the executed verification matrix and build results.
