# Built-in Cloud Accounts (Dropbox, Google Drive, OneDrive)

PixlGuard 0.1.3 adds built-in cloud accounts: sign in to your own **Dropbox**, **Google Drive** or **OneDrive** account inside PixlGuard (system browser, OAuth 2.0 + PKCE) and mirror a vault's **encrypted** files to that account. The vault itself stays local:

- **Windows:** the vault folder stays wherever you created it (for example `Documents\PixlGuard\Personal.pixlguard`).
- **Android:** the vault stays in PixlGuard's private app storage.
- The cloud folder is an encrypted mirror created by PixlGuard; upload and restore are explicit actions, so two devices never overwrite each other silently.

> **Two different cloud features:** the built-in account mirror described below uploads **only encrypted vault files**. Since **0.1.8** Dropbox, and since **0.1.19** Google Drive and OneDrive, accounts can also use **Live folder sync** (see [Live folder sync](#live-folder-sync-dropbox-018)): a two-way sync between a cloud folder and a vault folder that runs while PixlGuard is open. Live folder sync uploads files from the vault to the chosen cloud folder as **normal, unencrypted files**, and imports cloud files into the vault encrypted. Do not enable it for a folder whose contents you would not store unencrypted with that provider.

`docs/cloud-sync.md` covers the older desktop sync-folder / Android SAF folder workflows; this file covers the built-in account providers.

## Quick start (0.1.4+)

1. In the app open **Settings → Cloud accounts**. From a vault, Android users reach the same place via **Security & integrity → Cloud & backup → Choose cloud account…** (built-in accounts live inside the Cloud & backup section, 04); Windows users via **Security & integrity → Cloud sync → Choose cloud account…**. The Cloud accounts screen starts with **“How to connect — 3 steps”**.
2. On the provider card tap **Setup steps for Dropbox / Google Drive / OneDrive** — it lists exactly where to click, which permissions to enable, the redirect URI with a copy button, and an **Open console** button that launches the provider's developer page in your browser.
3. Paste your developer app's client ID into the provider card and tap **Connect**. Sign in through the browser with your normal provider account (2FA works as usual); PixlGuard never sees that password.
4. Open the vault’s **Security & integrity → Cloud & backup** (Android, section 04) or **Cloud sync** (Windows/macOS, section 05), tap **Link this vault**, then **Upload to account** or **Restore from account**.

The same walkthrough is on the website under **How to connect your cloud** (section `#cloud-setup` on the home page and in the FAQ). Setup steps are also shown by default on any provider card that has no client ID yet.

## What gets uploaded

Only the same whitelisted encrypted files the vault format already uses:

- `vault.pxl` — format version, KDF parameters and the password-wrapped master key
- `state/root.pxr` — encrypted committed root pointer
- `nodes/<32 hex>.pxd` — encrypted directory nodes
- `objects/<32 hex>.pxf` — encrypted file contents

`state/root.pxr` and `vault.pxl` are always uploaded; immutable nodes/objects are uploaded when missing or when their size differs from the local copy. After the new `state/root.pxr` is committed, remote whitelisted files that no longer exist locally are deleted from the mirror. Anything else in the folder (conflict copies, stray files, `.tmp`, `.lock`) is ignored on restore and never treated as vault data.

**Never uploaded:** passwords, vault keys, plaintext file names/contents, exported decrypted files, OAuth client secrets, or the vault database. Encryption happens in the Rust core before anything is written to the cloud folder.

## Where the mirror lives

| Provider | App root | OAuth scope(s) |
|---|---|---|
| Dropbox | **App folder** apps: `Dropbox → Apps › PixlGuard` (created automatically). **Full Dropbox** apps: the app's API root is your whole Dropbox, so the mirror folder is created at the Dropbox root. | `account_info.read`, `files.metadata.read`, `files.content.read`, `files.content.write` with `token_access_type=offline` |
| Google Drive | Mirror: `My Drive › PixlGuard`; Live folder sync can browse My Drive folders (drive scope) | `https://www.googleapis.com/auth/drive`, `openid`, `email`, `profile` with `access_type=offline`, `prompt=consent` (full `drive` scope since 0.1.19; older accounts reconnect) |
| OneDrive | Mirror: `OneDrive → Apps › PixlGuard` (app folder); Live folder sync can browse the signed-in user's OneDrive (`Files.ReadWrite`) | `Files.ReadWrite`, `User.Read`, `offline_access` (since 0.1.19; older accounts reconnect) |

Each vault gets a folder inside the app root: `<vault alias>.pixlguard` (ASCII-safe, e.g. `Personal.pixlguard`). With a **Full Dropbox** app the encrypted mirror folder therefore appears at your Dropbox root as `<alias>.pixlguard`; this is unrelated to the plaintext folder chosen for Live folder sync.

## One-time setup: your own OAuth client ID

PixlGuard does not ship client secrets; it uses public OAuth clients with PKCE. Create one app per provider you want to use, add the **same redirect URI** to each, and paste the client ID into **Settings → Cloud accounts** (stored only on this device).

**Redirect URI (exact):** `http://localhost:53682/oauth/callback`

The sign-in flow starts a tiny HTTP listener on `127.0.0.1` / `::1` port 53682, opens the provider's page in your system browser, receives the one-time code on that loopback URL, then immediately closes the listener. Port 53682 must be free while signing in.

### Dropbox

1. <https://www.dropbox.com/developers/apps> → **Create app** → **Scoped access** → choose **Full Dropbox** if you want Live folder sync with any Dropbox folder, or **App folder** if you only want encrypted vault backups. Name it (for example `PixlGuard`). **Dropbox cannot change an app's access type after creation** — to switch, create a new app and use its App key.
2. Permissions: enable `account_info.read`, `files.metadata.read`, `files.content.read`, `files.content.write`, then **Save changes**.
3. **OAuth 2 → Redirect URIs:** add `http://localhost:53682/oauth/callback`.
4. Copy the **App key** → paste as the Dropbox OAuth client ID in PixlGuard and tap **Connect**.

With an **App folder** app, PixlGuard only sees `Apps › PixlGuard` (the encrypted vault mirror still works; Live folder sync can only browse that folder). With a **Full Dropbox** app, the folder browser in Live folder sync can list and pick any folder in your Dropbox.

### Google Drive

1. In <https://console.cloud.google.com/> create/select a project and enable the **Google Drive API**.
2. Configure the **OAuth consent screen** (External is fine; add your own Google account under **Test users** while the app is in testing).
3. **Credentials → Create credentials → OAuth client ID → Desktop app**; add `http://localhost:53682/oauth/callback` if the console asks for a redirect URI.
4. Copy the **Client ID** → paste as the Google Drive OAuth client ID in PixlGuard.

Google issues refresh tokens for desktop clients with PKCE and `access_type=offline`. Since 0.1.19 PixlGuard requests the full `https://www.googleapis.com/auth/drive` scope so **Live folder sync** can browse and write arbitrary My Drive folders. This means the Google consent screen asks to allow access to all Drive files — the app can see and manage files outside the `PixlGuard` mirror folder while connected. The encrypted mirror still lives under `My Drive › PixlGuard`. Accounts connected before 0.1.19 carry only `drive.file` and must tap **Reconnect** to grant `drive` before using Drive live sync (encrypted mirror continues to work with either scope). While the OAuth app is in Testing, add your own Google account as a test user; Google may require app verification if you distribute a custom client ID broadly with this restricted scope.

### OneDrive

1. In <https://entra.microsoft.com/> → **App registrations → New registration**; support accounts in any organizational directory and personal Microsoft accounts.
2. **Authentication → Add a platform → Mobile and desktop applications** → add `http://localhost:53682/oauth/callback` (public client, no secret).
3. **API permissions → Microsoft Graph → Delegated permissions:** add `Files.ReadWrite`, `User.Read`, `offline_access` (since 0.1.19; `Files.ReadWrite.AppFolder` alone only exposes `Apps › PixlGuard` and is not enough for OneDrive live sync; add `Files.ReadWrite` and reconnect older accounts).
4. Copy the **Application (client) ID** → paste as the OneDrive OAuth client ID in PixlGuard.

`Files.ReadWrite` lets Live folder sync browse the signed-in user's OneDrive; the encrypted mirror still uses the `Apps › PixlGuard` app folder. Existing accounts connected before 0.1.19 must be reconnected after adding `Files.ReadWrite`.

The client ID fields can also be pre-filled at build time with `--dart-define=PIXLGUARD_DROPBOX_CLIENT_ID=…`, `--dart-define=PIXLGUARD_GOOGLE_DRIVE_CLIENT_ID=…`, `--dart-define=PIXLGUARD_ONEDRIVE_CLIENT_ID=…`. In-app guidance is in `lib/core/cloud/cloud_models.dart` (`CloudProviderMeta.consoleUrl`, `consoleLabel`, `setupSteps`) and `lib/features/cloud/cloud_accounts_screen.dart` (`_HowToConnectCard`, `_SetupStepsPanel`).

## Sign-in flow

1. **Connect** in **Settings → Cloud accounts** (or from the vault's **Security & integrity → Cloud sync → Choose cloud account…**).
2. PixlGuard generates a PKCE verifier/challenge and random `state`, opens the provider's authorization page in your system browser, and waits on the loopback listener (5-minute timeout).
3. After you approve access, the browser is redirected to `http://localhost:53682/oauth/callback?code=…&state=…`. PixlGuard verifies the state and exchanges the code (+ PKCE verifier, no client secret) for access and refresh tokens.
4. PixlGuard calls the provider's profile endpoint to show “Dropbox · you@example.com”. Access tokens are refreshed proactively when near expiry and once automatically after a 401/403; if refresh fails the account is marked **Reconnect needed** and vaults stop syncing until you reconnect.

## Linking a vault and syncing

Open **Security & integrity → Cloud sync** for a vault → **Choose cloud account…** → connect (if needed) and tap **Link this vault** (when opened from a vault, connecting a new account links and uploads automatically).

- **Link:** records the provider/account and `<alias>.pixlguard` folder on the vault. The vault can be linked to one cloud account at a time; the existing Android SAF cloud folder link is separate and independent.
- **Upload encrypted copy:** confirms, locks the vault for a consistent snapshot, creates `state/`, `nodes/`, `objects/` in the mirror and uploads in crash-safe order: new/changed nodes and objects and `vault.pxl` first, `state/root.pxr` last, then deletes obsolete whitelisted remote files. After uploading, PixlGuard re-lists the mirror and verifies that every local encrypted file exists remotely with the expected size, that obsolete whitelisted files are gone, and that remote `state/root.pxr` is byte-identical (size + SHA-256) to the local committed root (one retry after 800 ms). If the provider did not keep the latest snapshot, the upload fails with an error and the local vault is unchanged — a stale mirror cannot be mistaken for a successful upload.
- **Restore from cloud:** confirms, locks the vault, lists the mirror, whitelists only valid vault paths, downloads to a staging folder, validates with the Rust core (`inspectVault`) and checks that the vault ID matches, then swaps the staged copy in (with rollback on failure). Local changes not uploaded yet are replaced. The vault is then locked and the unlock screen opens.
- **Unlink:** removes the vault link only; remote encrypted files stay.
- **Disconnect** (in Cloud accounts): deletes tokens stored on this device, unlinks every vault from that provider and leaves remote files untouched.

Large uploads use provider-native resumable/chunked sessions (Dropbox upload sessions above 64 MiB, OneDrive upload sessions above 100 MiB, Google Drive resumable uploads for every file). Downloads stream to `.part` files and are renamed only when complete.

## Live folder sync (Dropbox 0.1.8+; Google Drive and OneDrive 0.1.19+)

> **Plaintext warning:** Live folder sync is **not** encrypted vault mirroring. The selected Dropbox, Google Drive or OneDrive folder holds ordinary, unencrypted cloud files. Files and folders from the vault folder are exported temporarily from the encrypted vault (in app-private temp storage, deleted after each pass) and uploaded to the chosen provider **as plaintext** under your account. Files from the provider are downloaded to temp storage and imported/encrypted into the vault. Use it only for folders you are comfortable storing unencrypted with that provider. The vault's own working copy on the device stays encrypted at rest.

**What it does:** keeps one Dropbox, Google Drive or OneDrive folder and one folder inside a vault in two-way sync, recursively, while PixlGuard is open and that vault is unlocked:

- Runs on a foreground timer about every **15 seconds**, when you return to the app, when a vault is unlocked, and when a pair is created.
- **Sync now** runs a pass immediately; **Pause / Resume** stops or restarts automatic passes for a pair; **Remove** deletes only the sync pair (files on both sides stay).
- **Deletion review guard (0.1.20):** every pass is planned first and applied only after planning succeeds. A pass that would delete **more than 10 items** or **delete a folder** pauses that pair instead of deleting anything: the pair card shows “N deletions pending — Review”, with a bounded preview of the affected paths. **Review & sync** re-plans against the current files and applies the confirmed pass; **Cancel** leaves the pair paused; **Remove** forgets the pair. Manual **Sync now** also prompts when its plan crosses the threshold. Passes under the threshold continue automatically.
- **Activity log (0.1.20):** each pair has an **Activity** expander with the newest pass summaries first and up to **50** remembered passes (SQLite table `live_sync_events`): result type, uploaded/downloaded/conflict/deleted/unsupported counts, a short error or review note, and the timestamp. Zero-change passes are recorded too so “Last synced” has context. No file contents, keys, tokens or full provider responses are stored.
- **Retries (0.1.20):** rate limits (429), provider 5xx responses and network/socket failures retry automatically after **30 seconds → 1 minute → 5 minutes**, then every 5 minutes, while the app is open; the pair card shows a countdown and **Retry now** runs immediately. A successful pass clears the backoff. Sign-in/reconnect errors are not retried automatically and keep asking you to reconnect in Cloud accounts. Every failed pass is also recorded in the Activity list.
- There is no background service: on Android, sync stops when the app is backgrounded/locked; nothing runs while PixlGuard is closed.

**Where:** open a vault → **Security & integrity** → **Cloud & backup** (Android, section 04) or **Cloud sync** (Windows/macOS, section 05) → **Live folder sync…** (route `/vault/:vaultId/live-sync`).

**Start a pair:**

1. Connect the provider you want in **Settings → Cloud accounts**:
   - **Dropbox:** **Full Dropbox** access is required to browse your whole Dropbox; App folder apps only see `Apps › PixlGuard` (live sync still works there). Dropbox cannot change an existing app's access type, so create a new Full Dropbox app and reconnect if needed.
   - **Google Drive:** reconnect after 0.1.19 so the token carries the full `drive` scope; `drive.file` only sees files PixlGuard created. Google Docs, Sheets, Slides and shortcuts are skipped during sync with an “unsupported skipped” count. Shared drives are not browsed — only My Drive.
   - **OneDrive:** add Microsoft Graph delegated permission `Files.ReadWrite` to your Entra app registration and reconnect; the older `Files.ReadWrite.AppFolder` scope only sees `Apps › PixlGuard`. OneDrive packages/shortcuts are skipped. Microsoft personal and work/school accounts are supported through the `/common` sign-in.
2. Unlock the vault (the screen has an **Unlock vault** button that returns to Live folder sync afterwards).
3. Pick the provider chip (Dropbox / Google Drive / OneDrive), then **Browse Dropbox… / Browse Google Drive… / Browse OneDrive…** to pick any folder (the root `/` is selectable); **New folder** creates one. Only folders are listed.
4. **Choose vault folder…** to pick the vault root or any existing folder inside the vault.
5. **Start live sync**, confirm the plaintext warning, and the first pass runs immediately.

**Merge rules per path** (state is stored on the pair after every successful pass):

| Situation | Result |
|---|---|
| New on one side | Uploaded to the cloud folder / imported into the vault (folders included, even empty ones). |
| Changed on one side only | That version replaces the other side (remote change detection uses Dropbox `content_hash`, Google Drive `md5Checksum`, or OneDrive `quickXorHash` with `sha256Hash`/`sha1Hash`/`eTag` fallback; local change detection uses vault entry id/size/mtime). |
| New on both sides with identical bytes | Adopted silently. |
| Changed on both sides, or new on both sides with different bytes | **Both copies kept**: the cloud version stays at the original name in the vault; the local vault version is saved as `<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>` in the vault **and** uploaded next to the original in the cloud folder. |
| Deleted on one side, unchanged on the other | Delete propagates to the other side. A folder delete propagates recursively once it has no changed/new descendants left. |
| Deleted on one side, changed on the other | The changed version wins and is restored to the side that deleted it. |
| File on one side vs folder with the same name on the other | The pass stops before changing anything with a clear message; rename one of them and tap Sync now. |
| Provider-native item (Google Docs/Sheets/Slides/shortcuts, OneDrive package/shortcut) | Skipped and counted in the result; an existing synced binary at that path is not treated as a remote delete while the native item occupies it. |

Rename/move is treated as delete + new file (a conflict copy may be kept if the other side also changed). A failed pass stores `last_error` on the pair and is shown in the UI; the next pass retries from the previous successful state. Deletions go to the provider's trash/deleted-files area as usual (subject to provider retention).

**Plan, review, apply (0.1.20):** `LiveSyncPairRunner` first snapshots both sides and computes a read-only plan (uploads, downloads, conflicts, deletions, directory creates/deletes, unsupported skips) without changing vault or cloud files; only `applyPlan` executes it. When the plan exceeds the deletion guard the pair stores `pending_deletions`, a bounded `pending_delete_paths` preview and `pending_has_folder_tree`, and automatic passes skip it until the user confirms or removes the pair. Confirmation starts a fresh pass and re-plans against current files before applying, so files created or changed after the preview are not deleted by an outdated plan.

**Requirements & scope:**

- Providers: **Dropbox**, **Google Drive** and **OneDrive**; each provider client implements `LiveSyncRemote`. Dropbox uses its access-root path-based API; Google Drive and OneDrive store the selected folder id (`remote_folder_id`, DB v5) so renamed folders keep syncing.
- **Google Drive:** full `https://www.googleapis.com/auth/drive` scope is requested at connect time (also used by the encrypted mirror); the Drive API is queried under the chosen folder id with `md5Checksum`/size/modified metadata. Native Google files are skipped. Duplicate folder names inside a folder can be ambiguous for path resolution — keep synced folder names unique. Google may require OAuth app verification if a custom client ID is shared broadly with the restricted `drive` scope.
- **OneDrive:** `Files.ReadWrite` delegated scope is requested at connect time; folders/items are resolved by Graph item ids under the selected folder; simple uploads ≤100 MiB, larger files use resumable 10 MiB chunk sessions (up to Microsoft's upload limit); hashes/eTag are read from the item metadata. OneDrive may restrict names/paths (reserved characters, path length) — those show as provider errors for the affected path.
- **Dropbox:** the existing four scopes; App folder apps can only see `Apps › PixlGuard`; Full Dropbox apps can browse the whole account. Simple uploads ≤64 MiB, chunked 8 MiB sessions above.
- **Scope warning:** the broader Google Drive / OneDrive live-sync scopes let PixlGuard see and manage files outside its own PixlGuard mirror folder while connected. OAuth tokens remain in Android Keystore / Windows DPAPI / macOS Keychain; no client secrets are stored.
- Sync state is in SQLite table `live_sync_pairs` (database v6): provider, account id, remote folder path, `remote_folder_id`, vault folder id/path, enabled, last sync time, last error, pending-review fields (`pending_deletions`, bounded `pending_delete_paths` preview, `pending_has_folder_tree`), retry state (`consecutive_failures`, `next_retry_ms`), and `state_json` (per-path provider fingerprint + vault entry id/size/mtime). Table `live_sync_events` (database v6) stores the bounded per-pair pass summaries (newest 50 kept; deleted with the pair/vault). No file contents, keys, tokens, or unrelated metadata are added; the provider sees the synced relative paths in its own account.
- Existing Dropbox pairs (created before 0.1.19) and all 0.1.19 pairs continue working after the v5→v6 migration (new columns have safe defaults and the events table starts empty); Google Drive/OneDrive accounts connected before 0.1.19 still need **Reconnect** to grant the broader scope before live sync can browse folders.

**Limitations:** foreground only; one connected account per provider per pair (the currently connected one); no OS virtual drive (cloud folders are not mounted as drive letters / Android DocumentsProvider yet — Phase 1 is in-app sync); very large files are exported/imported through app-private temp storage during a pass; a pair whose provider account is disconnected/replaced or lacks the required scope shows an error until reconnected or removed; Google Docs/Sheets/Slides and OneDrive packages/shortcuts are not converted or synced; the deletion guard applies a fixed threshold (>10 deletions or any folder delete), not a per-pair setting; activity keeps only the newest 50 passes and stores relative path previews only while deletions await review; temporary retry failures wait at most 5 minutes between automatic attempts; live sync against real Google Drive/OneDrive accounts was not exercised by the maintainer in this pass (mock/provider unit tests only).

## Token and client-ID storage

- **Android:** tokens are encrypted with AES-256-GCM under a non-biometric key in **Android Keystore** (alias `pixlguard_cloud_v1`) and stored in app-private SharedPreferences `pixlguard_cloud_secrets`. Client IDs are stored in the local SQLite settings table.
- **Windows:** tokens are protected with **DPAPI** (`CryptProtectData`, current-user scope) and written as `.dpapi` files under `%APPDATA%\…\cloud_secrets` (the app support directory). Client IDs are stored in the local SQLite settings table.
- **macOS:** tokens are stored as generic passwords in the user's login **Keychain** (service `com.infinitepixelworks.pixlguard.cloud`) through the native `com.infinitepixelworks.pixlguard/cloud` channel; `MacOsKeychainStore` returns `null` on read failures and raises `CloudSecretException` if the Keychain rejects a write/delete. Client IDs are stored in local SQLite. Because the beta app is ad-hoc signed, replacing it during an update may prompt for Keychain access or require reconnecting until Developer ID signing is added.
- Tokens are never written to SQLite or into a vault, and never sent anywhere except the provider's own API endpoints over HTTPS.
- Disconnecting deletes the token blob; uninstalling the app removes the Android Keystore key and app-private data, the DPAPI files on Windows or (after clearing Keychain items) the macOS Keychain entries.

### Dropbox troubleshooting

Dropbox requires all four of these app permissions for sync: `account_info.read`, **`files.metadata.read`** (needed to list folders and read metadata), `files.content.read` and `files.content.write`. If you connected Dropbox on 0.1.5 or earlier, the token lacks `files.metadata.read`: open the Dropbox App Console → your app → **Permissions**, enable `files.metadata.read`, save, then tap **Reconnect** in **Settings → Cloud accounts**. Uploads after that are verified remotely before PixlGuard reports success.

Dropping a normal file into the PixlGuard mirror folder in the Dropbox app or website does **not** put it into the vault — the encrypted mirror only holds encrypted vault files (`vault.pxl`, `state/root.pxr`, `nodes/*.pxd`, `objects/*.pxf`), and restore ignores anything else by design. Add files inside the vault, then use **Upload to account**. To bring ordinary files from Dropbox into a vault, use **Live folder sync** (above) or **Explorer → Import**. Similarly, Android's **Choose encrypted backup folder…** (formerly “Link cloud folder…”) only mirrors the encrypted vault to a SAF folder; it does not import files that already live in that folder.

Only `Apps › PixlGuard` is visible? Your Dropbox developer app was created with **App folder** access. Dropbox fixes the access type at creation: create a new app with **Full Dropbox**, enable the four permissions, add the same redirect URI, paste its App key in **Settings → Cloud accounts**, connect it, then open **Live folder sync** and reconnect if needed.

Live folder sync fails with a 403 `missing_scope` / “Dropbox sign-in expired or permissions changed”? The Dropbox app is missing `files.metadata.read` (or another scope), or the token predates a scope change. Enable all four permissions, save, and tap **Reconnect** in Cloud accounts. A `TYPE_CONFLICT` error means a file on one side has the same name as a folder on the other — rename one and tap **Sync now**.

## Security notes and limitations

- **Manual encrypted mirror:** upload and restore are explicit actions; there is no background auto-upload or merge for the encrypted mirror. Treat the cloud mirror as single-writer: upload on one device, wait for the provider to finish syncing, then restore on another. Two devices editing the same vault independently will overwrite each other on restore/upload. **Live folder sync** is separate: it runs automatically while PixlGuard is open and a vault is unlocked, but only for the Dropbox, Google Drive or OneDrive folder pairs you configure, and it copies **plaintext** files to the selected provider folder (see the warning in that section).
- **Network surface:** `INTERNET` is used for OAuth sign-in, profile lookup, token refresh and encrypted-file upload/download against Dropbox (`*.dropboxapi.com`, `www.dropbox.com`), Google (`accounts.google.com`, `oauth2.googleapis.com`, `openidconnect.googleapis.com`, `www.googleapis.com`) and Microsoft (`login.microsoftonline.com`, `graph.microsoft.com`). Live folder sync adds provider file listing/upload/download/delete calls while a pair is enabled and PixlGuard is open (Dropbox hosts; Google Drive `www.googleapis.com`; Microsoft Graph `graph.microsoft.com`). No cloud endpoint is contacted unless you connect an account, upload/restore, or enable live sync.
- **Provider trust:** for the encrypted mirror the provider sees only encrypted vault files, random object IDs, file sizes and access times (plus your account identity via OAuth). A compromised provider account can delete or roll back the mirror; restore is validated with Rust and the vault ID, but full-vault rollback detection is out of scope (same as other cloud-folder workflows). For **Live folder sync**, the chosen provider (Dropbox, Google Drive or OneDrive) necessarily sees the plaintext synced files, their names and sizes; anyone with access to that cloud folder can read them. Google Drive live sync uses the broad `drive` scope and OneDrive uses `Files.ReadWrite`, so while connected the app's token can access files beyond the PixlGuard mirror folder; reconnect/disconnect removes the local token and revoking the app in the provider's account page removes access. Vault-side encryption protects data at rest in the vault only.
- **Not independently audited:** the cloud account code is covered by the tests listed below, not a third-party audit. 0.1.6 fixes Dropbox sync: the OAuth request now includes `files.metadata.read` (required by Dropbox to list the mirror) and uploads are verified against the remote file list and `state/root.pxr` bytes. A local end-to-end probe with the real Rust engine and a simulated remote confirmed upload → add file → upload → restore brings back both files. Live upload/restore against a real Dropbox account after enabling `files.metadata.read` and reconnecting is still to be confirmed by the reporter; Google Drive and OneDrive live flows remain unverified. Test with a throwaway vault first.
- **No client secret / no embedded credentials:** you bring your own client ID; revoke access anytime in the provider's account security page (PixlGuard then shows Reconnect needed).
- **Beta expiry:** after 5 February 2027, 23:59:59 UTC, linking, uploading, restoring and connecting are disabled in the read-only beta build; **Disconnect** remains available.
- **Not yet supported:** pCloud, WebDAV, S3 and other providers; multiple accounts per provider; background sync while PixlGuard is closed; an OS virtual drive (Windows drive letter / Android DocumentsProvider — Phase 2/3, not in 0.1.8). The encrypted account mirror still uses each provider's dedicated PixlGuard root (`Apps › PixlGuard` for App folder Dropbox/OneDrive, `My Drive/PixlGuard` for Google Drive, or the Dropbox root for Full Dropbox apps).
- **Platform quirks:** on phones the browser sign-in backgrounds PixlGuard, which may auto-lock open vaults (harmless — upload locks anyway). Port 53682 must be free. Google apps still in testing require your account as a test user.

## Code map

| Piece | Where |
|---|---|
| Provider ids, account/token models, safe paths, whitelist | `apps/pixlguard_flutter/lib/core/cloud/cloud_models.dart` |
| HTTP wrapper (`dart:io`) | `lib/core/cloud/cloud_http.dart` |
| PKCE, authorize URLs, loopback callback, token exchange/refresh | `lib/core/cloud/cloud_oauth.dart` |
| Token storage (Android channel / Windows DPAPI / macOS Keychain) and browser launch | `lib/core/cloud/cloud_security.dart`, `macos/Runner/MainFlutterWindow.swift` |
| Provider clients | `lib/core/cloud/cloud_provider.dart`, `lib/core/cloud/providers/{dropbox,google_drive,onedrive}_provider.dart` |
| Accounts state, token refresh/retry, connect/disconnect | `lib/core/cloud/cloud_accounts.dart` |
| Link / upload / restore / unlink engine | `lib/features/vaults/cloud_account_sync.dart` |
| Cloud accounts screen | `lib/features/cloud/cloud_accounts_screen.dart` (route `/settings/cloud`) |
| Settings + vault card entries | `lib/features/settings/settings_screen.dart`, `lib/features/vaults/vault_details_screen.dart`. Android: built-in accounts are inside the Cloud & backup card (section 04), with Integrity section 05. Windows/macOS: quick unlock 03, synced-folder check 04, Cloud sync card 05, Integrity 06. |
| Native Android bridge | `MainActivity.kt` channel `com.infinitepixelworks.pixlguard/cloud` (`openUrl`, `storeSecret`, `loadSecret`, `deleteSecret`) |
| Database migration | `lib/data/database/app_database.dart` (v3: `cloud_provider`, `cloud_account_id`, `cloud_remote_folder`; v4: `live_sync_pairs`; v5: `remote_folder_id`; v6: pair pending-review/retry columns and `live_sync_events`) |
| Live folder sync engine / runner / remote interface | `lib/core/live_sync/live_sync_engine.dart` (plan/apply runner, deletion guard, retry backoff, activity recording), `lib/core/live_sync/live_sync_remote.dart`, `lib/domain/models/live_sync_pair.dart`, `lib/domain/models/live_sync_event.dart`, `lib/data/repositories/live_sync_repository.dart`, providers' `*Live*` methods |
| Live folder sync UI and route | `lib/features/cloud/live_sync_screen.dart` (`/vault/:vaultId/live-sync`); timer/lifecycle hooks in `lib/app/pixlguard_app.dart`; entry button in `lib/features/vaults/vault_details_screen.dart` |
| Tests | `apps/pixlguard_flutter/test/cloud_test.dart`, `test/live_sync_test.dart` (planning without mutation, deletion guard, conflict apply, native skip, retry timing/classification, DB v6 migration/activity pruning), `test/live_sync_provider_test.dart` (Google Drive/OneDrive live browsing/upload/native-doc skipping with fake HTTP) |

## Testing record (0.1.3)

- `flutter analyze` clean; `flutter test` → **64 passed** (0.1.8), including 9 tests in `test/cloud_test.dart` (PKCE S256 derivation, authorize URLs/scopes for all three providers including Dropbox `files.metadata.read`, token parsing/refresh, loopback callback server, safe folder/path validation, encrypted-file whitelist, account JSON round-trip/client-ID lookup, Windows DPAPI write/read/delete) and 4 new tests in `test/live_sync_test.dart` (Dropbox content hash for small/empty and multi-block files, sync-pair database map round-trip including per-path state, root-path display).
- **0.1.8 local end-to-end probe** (temporary, real Rust vault via `EngineService` + in-memory Dropbox stand-in implementing `LiveSyncRemote`; probe removed afterwards): 14 scenarios passed — initial pull of nested files, idle pass, local add/modify upload, remote modify download, both-sides conflict keeps both copies on both sides, local→remote delete, remote→local delete, new empty remote folder, new local folder, remote folder delete with unchanged content deletes locally, remote folder delete with a locally modified file recreates the folder remotely, local folder delete propagates recursively, and identical first-seen files are adopted silently. This also caught and fixed two real bugs before release: imports must use the target basename (temp files now live in a per-file temp folder named like the entry), and remote change detection cannot compare the vault entry's mtime with Dropbox's server mtime (uses Dropbox `content_hash`, falling back to size).
- 0.1.6 also ran a temporary local probe with the real Rust engine + simulated remote (create → import file → upload → import second file → upload → restore → both files present) and added post-upload remote verification; probe files were removed.
- Not executed in this pass: live OAuth sign-in with real provider accounts (no client IDs configured), real upload/download/restore or live folder sync against Dropbox/Google Drive/OneDrive, and mobile browser-loopback sign-in on a physical Android device. See `docs/verification.md` §16 and §21.
