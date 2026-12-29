# PixlGuard Threat Model

Version: 0.1.0 (vault format v1)

## 1. Scope and security objectives

PixlGuard is an encrypted vault manager for Windows, Android and macOS (beta) whose vaults are local-only. Security objectives:

1. **Confidentiality at rest** — without the vault password, an attacker who obtains the vault directory cannot read file contents, file names, folder names, or the directory structure.
2. **Integrity at rest** — modifications, reordering, duplication, removal, truncation, or appending of vault objects is detected (with the limited rollback caveat below).
3. **Local-only vault operation** — vault operations have no network access, accounts, remote authentication, telemetry, or cloud dependency. The in-app beta updater is an explicit network feature on Android (beta 3+), Windows (0.1.10+) and macOS (0.1.14+): Settings → Updates; manifest fetch from `pixlguard.infinitepixelworks.workers.dev`, artifact download from the official GitHub release, size + SHA-256 verification before install (see §11 and `updates.md`; macOS re-verifies in Swift and swaps the app bundle only in a writable non-translocated folder). Optional cloud accounts and Dropbox/Google Drive/OneDrive live folder sync are the other user-configured network uses; future license activation is planned. Vault contents, file names, folder names and keys are never sent in any request (live folder sync uploads plaintext by explicit user choice — see `cloud-sync.md`).
4. **Key isolation** — plaintext master passwords and unwrapped key material are never written to SQLite, logs, or files; unwrapped keys stay in Rust memory and are zeroized when a vault locks.
5. **Safe failure** — cancelled/failed operations do not leave plaintext temporary files, corrupt the committed vault state, or silently overwrite existing data.

## 2. Assets

- Vault file contents, file/folder names, directory tree, and metadata (timestamps, sizes).
- Vault master key and derived subkeys.
- User password (during entry/unlock/change). When quick unlock is enabled for a vault: on Android the password is kept encrypted under a biometric-bound Android Keystore key; on macOS it is stored in a login Keychain item protected by Touch ID (`biometryCurrentSet`); on Windows it is stored in a current-user DPAPI-protected file gated by a Windows Hello prompt (§12).
- Integrity/authenticity of vault data.
- Local registry/settings database (non-secret metadata: aliases, paths/storage keys, timestamps, theme, lock timeout).
- On Android, the app-private sandbox and Keystore-backed OS protections.
- Cloud-account OAuth access/refresh tokens and in-app OAuth client IDs (the client IDs are non-secret; tokens are kept in Android Keystore / Windows DPAPI, never in SQLite or the vault).

## 3. Trust boundaries

```text
[User / UI] ──password──▶ [Dart UI + SQLite registry]
                                 │ session-id + DTOs only (no keys)
                                 ▼
                     [Rust core in app process]
                       ├─ keys in zeroizing memory
                       ├─ OS CSPRNG
                       └─ filesystem / SAF boundary
                                 │
           ┌─────────────────────┴──────────────────────┐
     [Vault ciphertext at rest]                 [Platform / OS]
```

- The Rust core is the security boundary for cryptography.
- Dart and the Flutter framework are trusted to display the unlocked vault correctly and to pass user passwords promptly; Dart never receives keys.
- The operating system, hardware, and Flutter/OS update chain are trusted for isolation, secure randomness, memory protection, file permissions, and screen locking.
- Android SAF providers (including third-party cloud providers chosen by the user) are outside the trust boundary for availability/confidentiality of *exported* plaintext, but only ever receive ciphertext from vault storage operations.

## 4. Adversaries and mitigations

| Adversary / attack | In scope? | Mitigation | Residual risk |
|---|---|---|---|
| Thief/attacker copies vault directory | Yes | All content/names/structure AEAD-encrypted; Argon2id slows password guessing; random physical names hide hierarchy. | Password guessing offline is possible if password is weak; file count/approximate sizes/commit times leak. |
| Tampering with ciphertext, header, metadata, root state | Yes (detected) | XChaCha20-Poly1305 AEAD with domain-separated AAD; strict chunk count/EOF checks; root/node state authenticated; integrity verifier reports corrupt/missing objects. | Detection, not prevention: attacker can delete/destroy data (denial of service). |
| Reordering, duplicating, removing, appending chunks | Yes | Per-file keys, chunk index in nonce/AAD, chunk count and plaintext length in header/AAD, exact EOF check. | None known within format v1. |
| Swapping objects between files/vaults | Yes | Per-file HKDF keys derived from file ID; AAD binds vault ID, file ID, physical node ID. Node payload authenticates logical ID. | None known. |
| Offline password guessing after theft | Yes, bounded by KDF | Argon2id 64 MiB / 3 passes / 4 lanes default; 32-byte salt; parameters authenticated by AAD. | Weak user passwords remain guessable; GPU/ASIC resistance bounded; no HSM. |
| Modifying KDF params to weaken/downgrade | Yes | KDF params bound in wrap AAD; strict min/max bounds enforced before running Argon2id. | None known. |
| Full-vault rollback to older valid snapshot | **No** | Generation is visible but not an external trusted counter. | Attacker with write access can replace the whole vault with an older copy; user may see stale data. |
| Interrupted/crashed import or metadata commit | Yes | Objects/nodes staged first; root commit is single atomic replace; old root untouched on failure; orphan cleanup; temp guards. | Orphans accumulate until cleanup if process is killed; explicit cleanup needed. |
| Storage exhaustion during writes | Partially | Preflight `available_space` checks with headroom; temp writes fail cleanly; exports clean staging. | Free space can change between check and write; provider-quota errors on SAF surface as I/O errors. |
| Accidental destructive action | Yes (UX) | Explicit confirmations for delete/overwrite/cleanup; typed vault-name confirmation for vault deletion; no silent overwrites; conflict prompt. | User can still confirm deletion; exports are plaintext. |
| Plaintext leaked via temporary files | Yes | File imports encrypt directly to an *encrypted* temp object. Exports decrypt only to hidden temp files/dirs that are removed on failure/cancel and atomically moved on success. Android streaming avoids plaintext temp files. | Windows exports leave decrypted destination files by design (user-requested); crash/power loss during export may leave a hidden partial temp file until manual cleanup. |
| Legacy vault deletion remnants (SSD/flash/HDD) | **No** | No secure-erase claim. | Deleted ciphertext or plaintext exports may remain recoverable via forensic tools. Use full-disk encryption for stronger deletion guarantees. |
| Malware, keylogger, screen capture, injected process in the unlocked session | **No** | Keystrokes/passwords and unlocked plaintext are necessarily visible to the app/OS when active. | PixlGuard does not defend against a compromised OS or malicious app with sufficient privileges. |
| Memory forensics / cold boot / swap / hibernation / crash dumps | **No** | Keys are zeroized on drop/lock; plaintext chunk buffers zeroized after use; UI strings and passwords in Dart/Flutter heap are not under our control. | Unlocked keys/plaintext may be recoverable from RAM, pagefile/swap, hibernation image, or crash dumps. Use OS full-disk encryption and lock vaults when unattended. |
| Unattended unlocked app | Partially | Auto-lock (default 5 min, configurable 1–60 min), lock on Android background, Windows minimize/close, reaper enforcement, UI timer. | User can choose 60 min or leave an unlocked window visible; screen captures may show content. |
| Android recents screenshot / screen capture | Partially | Release builds set `FLAG_SECURE` on MainActivity (prevents screenshots/recents previews and blanks the app in the recents switcher). Debug builds intentionally allow captures for QA. | Shoulder surfing, external cameras, and debug builds remain possible. |
| Physical access to unlocked device | **No** | Lock screen/OS protections are outside PixlGuard. | Attacker with an unlocked device can export/read unlocked vault data. |
| Network interception | N/A for vault data | Vault operations have no network code/dependencies. The only Android network requests (in-app beta update check/download) carry no vault data, use HTTPS, and update APKs are verified against a published SHA-256 + size before installation. | Exported plaintext or backups may later be transferred by other apps insecurely. Update manifest trust relies on HTTPS to our Worker (no certificate pinning); see §11. |
| SAF provider / cloud sync observing exports | Partial | Vault and backup exports sent to SAF are ciphertext; plaintext file/folder exports are user-requested by definition. | Exported plaintext and its filenames/sizes are visible to the provider. |
| Cloud-synced vault folders (Dropbox/OneDrive/etc.) | Partial | Only encrypted vault files, random IDs and wrapped envelope are synced; sync-folder notice; conflict-copy warning before unlock; cleanup disabled while conflicts exist; upload ordering keeps root last. | Provider sees vault existence, object counts/sizes, change times and file history; concurrent edits or offline use can create conflict copies that PixlGuard does not merge; stale cloud history of `vault.pxl` plus a compromised old password can unwrap the same master key; single-writer discipline required. |
| Android `.pxbackup` share/save | Availability & integrity | Archive contains only already-encrypted vault files; temporary read-only FileProvider URI; importer whitelists entry names and Rust validates before registration; vault locks before archive creation. | Anyone with the `.pxbackup` file has the encrypted vault (same as the vault folder); cloud app receiving the shared file sees its name, size and encrypted bytes. |
| Android uninstall / app data clear | Availability | Vaults live in app-private storage; explicit encrypted backup export/import is provided. | Uninstalling without an encrypted backup destroys vaults permanently. |
| SQLite registry tampering | Low impact | Contains no secrets; tampering can hide/rename library entries or alter settings, not decrypt vaults. | Attacker with app data write access already has broader control. |
| Supply-chain compromise | Out of app control | Minimal pinned dependencies; RustCrypto crates; no network; advisory audit before release. | External audit and reproducible builds not yet established. |

## 5. What PixlGuard explicitly does **not** protect against

- Malware, spyware, keyloggers, screen scrapers, or a compromised operating system.
- An attacker who can observe the unlocked app, memory, screen, or keyboard input.
- Physical access to an already unlocked device or unlocked OS session.
- Weak or reused passwords; offline brute force remains possible after vault theft.
- Full-vault rollback to an earlier valid copy.
- Coercion to reveal a password ("rubber-hose" attacks).
- Secure deletion on SSDs/flash or guarantees about filesystem journaling/TRIM.
- Leakage through file sizes/counts, modification times, power analysis, or electromagnetic emissions.
- Safety of decrypted files after export (the user is responsible for exported copies).
- Rooted/compromised Android devices or a broken Android Keystore defeating biometric-gated password storage (§12); macOS malware/process with access to the user's login Keychain or a compromised Touch ID/LocalAuthentication; on Windows, malware running as the same user can call DPAPI directly because the password blob is gated by the Hello prompt rather than hardware-bound to Hello (§12).
- Backup of the local SQLite registry: backups store only encrypted vault structure; importing on another device requires re-adding the vault alias.

## 6. Platform-specific assumptions and limitations

### Windows

- Vaults may be stored in any user-selected folder. OS file permissions and Windows account security protect the files at rest in addition to PixlGuard encryption.
- Vault folders copied while the vault is locked form a consistent backup; copying while unlocked may capture extra or missing new objects around a commit (the committed root still references a consistent snapshot of objects that existed before/after, but a backup should be made from a locked vault).
- `file_selector` native dialogs and drag-and-drop are trusted platform UI.
- Hidden export temp files (`.pixlguard-export-*.tmp`) are cleaned on failure/cancel; a hard process crash during export could leave a hidden partial plaintext file in the destination folder.

### Android

- Managed vaults are stored in app-private internal storage; other normal apps cannot access them on a non-rooted device.
- User documents/folders are accessed only through the Storage Access Framework. No broad storage permissions are requested.
- While PixlGuard's own SAF picker is in the foreground, background-locking is deferred so the vault remains usable when the picker returns. If the user leaves the picker/app entirely, the Rust inactivity reaper (and UI auto-lock when running) still locks the vault after the configured timeout; if the process is killed, keys are lost.
- SAF folder import via chunked streaming commits files individually; cancellation removes newly created entries, but entries that explicitly replaced existing files keep the new version (stated in UI).
- Providers may not report document sizes; such files are rejected with a clear message rather than guessed.
- Providers may alter display names; PixlGuard attempts `renameDocument` and aborts the creation (deleting the partial document) if the requested name cannot be preserved.
- The exported encrypted backup includes `vault.pxl`, `state/root.pxr`, `nodes/*.pxd`, `objects/*.pxf`; `.lock`, `.tmp`, the SQLite registry, and unknown files are excluded. The single-file `.pxbackup` archive contains exactly the same set inside a ZIP container.
- Linked cloud folders mirror only those same encrypted files through a persisted SAF tree permission. The working copy stays in app-private storage; **Upload encrypted copy** locks the vault and writes new objects/nodes and `vault.pxl` before replacing `state/root.pxr` and then removes obsolete `.pxd`/`.pxf` files. **Restore from cloud** locks the vault, downloads whitelisted files into staging, validates with Rust, checks the vault ID, and only then swaps the local copy.
- The Kotlin archive importer whitelists entry names (`vault.pxl`, `state/root.pxr`, `nodes/<32 hex>.pxd`, `objects/<32 hex>.pxf`), rejects duplicates/unexpected entries, and caps entry count; extraction happens in app-private staging, never over an existing vault.
- `Application Support` database stores aliases, storage keys, timestamps, linked cloud folder URIs/name, and settings in plaintext inside the app sandbox. SAF URIs grant access only to the user-selected cloud folder while the app data/permission persists.

## 7. Cryptographic inventory and parameter policy

See `docs/vault-format-v1.md`. **QuillSeal** is the display name for the construction summarized below (branding only — see [`quillseal.md`](quillseal.md); it is not a new cipher and makes no audit claim). Summary:

- Argon2id v1.3, 32-byte salt, min 19 MiB/t=2/p=1, default 64 MiB/t=3/p=4, max 256 MiB/t=10/p=8.
- Unique 256-bit master key per vault; password change re-wraps only.
- HKDF-SHA256 domain-separated subkeys.
- XChaCha20-Poly1305 with 192-bit nonces; random nonces for metadata/key wrap; deterministic unique chunk-index nonces under per-file chunk keys.
- No custom cryptographic primitives.
- Constant-time tag verification handled by RustCrypto AEAD implementations. Password verification compares derived equality and relies on AEAD failure semantics.

## 8. Incident/recovery assumptions

- Corrupted objects are reported by integrity verification; lost/corrupted ciphertext cannot be reconstructed unless an external backup exists.
- Forgotten passwords cannot be recovered by design.
- Orphan cleanup is explicit and refuses to run unless the committed tree validates.

## 9. Public beta expiry (not a security control)

- The public beta build (v0.1.0-beta.1) is free until **5 February 2027, 23:59:59 UTC**. Afterwards the official build becomes read-and-export-only: UI screens disable vault-mutating actions and `EngineService` blocks all mutating Rust bridge calls with a `BETA_EXPIRED` failure.
- This is a convenience/commercial boundary, **not** DRM or a security claim. It relies on the device clock and compiled app code and can be bypassed by manipulating the environment or rebuilding from source. It is not intended to resist a motivated attacker and should not be described as tamper-proof.
- Even in read-only mode, unlocking, browsing, searching, verifying and exporting existing vaults remain available, and no telemetry, account, license server or network check is added. Beta feedback happens through GitHub Issues in the user's browser, outside the app.
- The paid release is planned only after an independent security audit. Until then, the beta remains pre-audit software and should not be relied on for high-risk work.

## 10. Licensing backend (website Worker + D1) — outside the vault trust boundary

- The website's `/license` checkout and `/api/license/*` endpoints run in Cloudflare Workers with a D1 database. They are **not part of the vault core**, never receive vault files, vault passwords or vault keys, and no app build calls them yet. The Android app's only network code is the in-app updater described in §11.
- Licensing holds only: order records (EUR price, locked LTC rate/amount, receiving address, salted IP hash, pre-generated license key/hash, status, timestamps, txids and on-chain credit amounts) and, after activation, a license row plus per-device rows (random device id, user-supplied device label, platform, app version, timestamps, revocation time). No email address, account, real name or vault metadata is collected. No cookies are used.
- Payments are verified against a public Litecoin block explorer API; the Worker trusts that API for tx outputs and tip height (two confirmations required). A malicious explorer could affect payment crediting for the €5 checkout, but cannot affect vault confidentiality or integrity.
- The order id is a bearer secret (128 bits) that allows reading the order and, once paid, the license key; the plaintext key is not stored in `licenses` (only its SHA-256 hash). Operators must treat D1 access and the `LICENSE_SIGNING_KEY` secret as sensitive. Loss of the signing key requires rotating the keypair and shipping updated apps.
- Sales remain closed (`SALES_OPEN=false`) until the audit is complete and the paid app build can activate keys. The receiving wallet is configured with the owner's own Litecoin address (`LTC_ADDRESS=ltc1qz38zjywmxw8g5n89096dmjumsm38qg36l0emq0`); parent/guardian involvement remains for seller terms, tax and cashing out LTC. When the app gains license activation, its network calls will be explicit HTTPS requests to `/api/license/activate` and `/api/license/validate` carrying a license key or signed certificate, a random device id, a device label, platform and app version — never vault contents, file names or passwords. Certificate verification will use the embedded Ed25519 public key.

## 11. In-app updater (Android, beta 3+)

- **What it does:** Settings → Updates fetches `GET https://pixlguard.infinitepixelworks.workers.dev/api/updates/android` (manifest with `version_code`, `apk_url`, `sha256`, `size_bytes`), and on the user's tap downloads the APK from the official GitHub release over HTTPS into the app-private cache (`updates/`), then hands it to Android's package installer. Full design and release checklist: [`updates.md`](updates.md).
- **Integrity controls:** the manifest parser accepts only HTTPS URLs on `github.com/bucks340/pixlguard/releases/download/`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com` or our own Worker; `sha256` must be 64 lowercase hex; `size_bytes` is bounded (≤ 300 MB). Downloads are size-capped and must complete exactly. Before the installer is invoked, Kotlin re-checks that the file is a regular `.apk` directly inside `<cacheDir>/updates/` (canonical-path check), that its length matches, and that its SHA-256 matches the manifest; on mismatch the file is deleted and nothing is opened. Android's package installer additionally requires the APK to be signed by the same permanent PixlGuard release key. Sideloaded apps cannot install silently: the user must grant “Install unknown apps” for PixlGuard once and confirm Android's “Do you want to update this app?” dialog.
- **Permissions:** `INTERNET` exists only for this updater and future license activation; `REQUEST_INSTALL_PACKAGES` exists only so the verified APK can be handed to the installer. The FileProvider exposes cache subdirectories read-only (`shared_backups/`, `updates/`). Windows has no in-app updater.
- **Data minimisation:** update requests carry no account, identifier, vault data or filename; only the Worker (like any HTTPS request) sees the client IP. Diagnostic logs on the Worker (if any) are limited to error messages.
- **Residual risks:** the manifest is trusted via HTTPS to our Worker (no certificate pinning); a compromised Worker/Cloudflare account could advertise a different APK, but Android would refuse it unless signed with the PixlGuard release key, and a compromised signing key would already be game over for the updater. A verified update APK remains in app-private cache until installed or cleaned. There is no automatic background update check or silent install; checks happen when Settings opens or the user taps the button. The full download → verify → in-place install path was exercised on an Android 15 emulator up to the system installer confirmation; the final confirmation will be exercised with the next beta release.

## 12. Biometric unlock (Android, beta 4+)

- **What it is:** an optional per-vault convenience so a locked vault can be unlocked with a strong biometric (fingerprint/face) instead of typing the password. It is enabled only from the unlock screen immediately after a successful password unlock, so the stored password is known to be correct at enrollment time.
- **How the secret is protected:** for each vault with biometric unlock enabled, the native layer generates an AES-256 key in **Android Keystore** with `setUserAuthenticationRequired(true)`, per-use strong-biometric authentication (`setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)` on Android 11+; `-1` validity on older versions), `setInvalidatedByBiometricEnrollment(true)` and (Android 9+) `setUnlockedDeviceRequired(true)`. The vault password is encrypted with AES-256-GCM (random IV per encryption, stored as IV‖ciphertext in app-private SharedPreferences `pixlguard_biometric`). The plaintext password exists at rest only inside Rust's wrapped-key envelope (unchanged) and nowhere in the biometric files; the biometric layer stores only ciphertext that requires a Keystore-held key.
- **Unlock:** `BiometricPrompt` is shown with the Keystore cipher as `CryptoObject` and `BIOMETRIC_STRONG` only (no device-credential fallback; the vault password is the fallback). On success the cipher decrypts the stored password in memory, the plaintext string is returned to Dart only for the duration of the call and handed to the existing Rust `unlockVault` (Argon2id + XChaCha20-Poly1305 key unwrap). The vault master key and subkeys never leave Rust, Dart never receives vault key material, and the vault format on disk is unchanged.
- **Failure handling:** cancelled prompts stay quiet; `INVALIDATED` (Keystore key invalidated by new biometric enrollment or key loss) or `NOT_ENROLLED` disables biometric unlock and tells the user to unlock with the password; an `INVALID_PASSWORD` result from a biometric unlock deletes the stored biometric password and falls back to the password field; changing the vault password or deleting the vault removes the Keystore key and ciphertext; overwriting/removing the Keystore key or tampering with the ciphertext makes decryption fail (GCM tag), which deletes the enrollment and falls back to the password.
- **Data minimisation:** Android performs the biometric scan and never exposes biometric templates to PixlGuard. The biometric layer makes no network calls.
- **Residual risks:** (1) as with any “unlock with biometrics” feature, a device that is unlocked with the owner's screen lock and has an attacker's biometric enrolled could be used — the Keystore key is invalidated on new enrollments, so biometric unlock then needs the vault password to be re-enabled; (2) the vault password is stored encrypted under the Keystore key rather than re-wrapping the vault master key, so a platform compromise that extracts Keystore secrets could recover the password (not the master key directly) — Keystore hardware/TEE protections and OS integrity are trusted; (3) transient password strings live in Dart/Kotlin memory during unlock/enable (same exposure as typing the password); (4) biometric unlock is **not** stronger than the vault password and is never required — Windows has no biometric unlock. A cleared key/ciphertext always falls back to the password, and the password can never be recovered if forgotten.

## 13. Built-in cloud accounts (0.1.3+)

- **Scope:** opt-in cloud mirror for **Dropbox** (app folder `Apps/PixlGuard`, or Dropbox root with Full Dropbox), **Google Drive** (`My Drive/PixlGuard`) and **OneDrive** (`Apps/PixlGuard` app folder). The working vault stays local (app-private storage on Android, chosen folder on Windows); only whitelisted encrypted vault files (`vault.pxl`, `state/root.pxr`, `nodes/*.pxd`, `objects/*.pxf`) are uploaded after encryption by the Rust core. No plaintext, vault keys or passwords are sent. Since **0.1.19** the OAuth grant is broader because Live folder sync can browse arbitrary user folders: Google Drive requests the full `https://www.googleapis.com/auth/drive` scope and OneDrive requests `Files.ReadWrite` (instead of `drive.file` / `Files.ReadWrite.AppFolder`). Those broader scopes let a connected token see or modify files outside the PixlGuard mirror while the account is connected; users bring their own client ID, can disconnect/reconnect, and should revoke the app in the provider account page if desired. Older tokens are rejected for live sync until reconnected; the encrypted mirror continues to use the PixlGuard app-root paths.
- **Live folder sync (0.1.8, Drive/OneDrive 0.1.19, safety pass 0.1.20):** opt-in two-way sync of a user-chosen Dropbox, Google Drive or OneDrive folder with a chosen folder inside an unlocked vault while the app is open. It is intentionally **plaintext** in the selected cloud folder: the provider (and anyone with access to that folder) sees file names, contents and sizes; the local vault remains encrypted at rest. Temp exports/imports live under app-private support storage and are deleted after each pass. Google Docs/Sheets/Slides/shortcuts and OneDrive packages/shortcuts are skipped rather than downloaded/converted. Google Drive and OneDrive pairs store the selected folder id; Dropbox pairs use the path. Since **0.1.20** every pass is planned before any vault/cloud file is changed; a plan with more than 10 deletions or any folder delete pauses for explicit review, and confirming re-plans against current files. Up to 50 content-free pass summaries per pair are stored in `live_sync_events` (counts, short error/review message, timestamp), plus a bounded relative-path preview while deletions await review; no file contents, keys or tokens are stored. Transient 429/5xx/network failures back off (30 s → 1 min → 5 min) instead of retrying every timer tick. Broad OAuth scopes above are the main added exposure; there are no new permissions or background services.
- **OAuth:** Authorization Code + PKCE (S256, random state) with a loopback redirect at `http://localhost:53682/oauth/callback`, opened in the system browser. No client secret is embedded. The loopback listener binds only to `127.0.0.1` / `::1`, serves only the callback path, times out after five minutes and closes in `finally`. Client IDs entered in Settings are non-secret and stored in local SQLite settings; optional `--dart-define` IDs can be compiled in.
- **Tokens:** access and refresh tokens are stored in **Android Keystore** AES-256-GCM (non-biometric key alias `pixlguard_cloud_v1`, ciphertext in app-private SharedPreferences `pixlguard_cloud_secrets`) or **Windows DPAPI** (current-user scope, encrypted files under the app support directory `cloud_secrets/`). Tokens are never written to SQLite or a vault and are sent only to the provider's own HTTPS endpoints. Tokens refresh proactively and once after a 401/403; failed refresh marks the account “Reconnect needed”.
- **Sync integrity:** upload is crash-safe and ordered (objects/nodes and `vault.pxl` first, `state/root.pxr` last, obsolete whitelisted remote files removed after). Restore downloads only whitelisted paths to staging, validates with Rust (`inspectVault`) and requires a matching vault ID before swapping the local copy (with rollback). Remote path segments are validated against traversal; unexpected/conflict files are ignored on restore.
- **Residual risks:** the provider account sees that a PixlGuard folder exists, encrypted file sizes, random object IDs and access times; with the broad 0.1.19 Google Drive/OneDrive scopes a compromised token can also access other files in the connected account, and a compromised provider account can delete or roll back the mirror (full-vault rollback detection is out of scope, same as cloud-folder sync). HTTPS is trusted without certificate pinning. The loopback port is briefly open during sign-in; another local process could race the callback, which state + PKCE mitigate. Tokens are protected only as far as the OS account/Keystore/DPAPI/Keychain is; an unlocked, compromised device can use or exfiltrate them. The encrypted mirror is manual and single-writer (no background auto-sync, no merge); live folder sync runs only while the app is open and a vault is unlocked, uses plaintext in the chosen cloud folder, and relies on provider fingerprints (Dropbox `content_hash`, Google Drive `md5Checksum`, OneDrive `quickXorHash`/eTag fallback). Live provider sign-in/transfer against real Google Drive/OneDrive accounts was not exercised in this pass (mocked provider tests only), and Google Drive requires app verification if a custom client ID is distributed broadly with the restricted `drive` scope. The 0.1.20 deletion guard is a safety threshold (>10 deletions or any folder delete), not a substitute for provider-side trash/version history or backups; a compromised unlocked vault/account can still delete below the threshold or confirm a reviewed pass.
