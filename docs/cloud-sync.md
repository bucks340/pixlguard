# Cloud Folders & Dropbox

PixlGuard stays local-first: vault operations never need the network, there is no PixlGuard account, and the cloud-mirror workflows described here hand **only encrypted vault files** to the cloud provider's own sync or file-picker workflow. (Optional built-in cloud accounts and Dropbox live folder sync are separate opt-in features covered in `docs/cloud-accounts.md`; live folder sync uploads plaintext copies to the chosen Dropbox folder.)

Quick answers:

- **Windows:** yes — put the `.pixlguard` folder directly inside your Dropbox/OneDrive folder; PixlGuard adds sync guidance and conflict-copy protection.
- **Android:** link a SAF cloud folder (Google Drive or local folders that expose folder trees) for encrypted upload/restore, or share a single-file `.pxbackup` encrypted backup to Dropbox and import it from a downloaded file.

`docs/threat-model.md` and `docs/security-review.md` cover the underlying security model.

> **Public beta note:** after the beta ends (5 February 2027, 23:59:59 UTC) the beta build becomes read-and-export only. On Android, **Link cloud folder**, **Upload encrypted copy**, **Restore from cloud** and **Unlink** are disabled in the beta build, as is unused-data cleanup on Windows. Existing cloud copies are left untouched, and on Android **Save backup file…**, **Share to app…** and **Export backup folder…** stay available so you can always export an encrypted copy of a vault.

## Windows: vault folder inside Dropbox / OneDrive / Google Drive

This works directly today.

1. Create or use a synced folder, for example `C:\Users\<you>\Dropbox\PixlGuard`.
2. In PixlGuard choose **Create vault** → **Storage location** → pick that folder. PixlGuard creates `Personal.pixlguard` inside it.
3. Dropbox/OneDrive syncs that folder. On another Windows PC with the same cloud folder synced, choose **Open existing vault** → pick `Personal.pixlguard` → unlock with the same password.

What the cloud provider sees:

- `vault.pxl` — format version, KDF parameters and the password-wrapped master key (no password, no raw key)
- `state/root.pxr` — encrypted committed root pointer
- `nodes/*.pxd` — encrypted directory nodes (random object IDs as names)
- `objects/*.pxf` — encrypted file contents (random object IDs as names)
- transient `.tmp` files (encrypted temporary objects) and an empty `.lock` file

It never sees plaintext contents, inner file/folder names, or your password. It can see that a vault exists, roughly how many encrypted objects it holds, their sizes, and when they changed.

### Rules for a synced folder (single-writer)

PixlGuard is not a multi-writer distributed system. Treat a cloud-synced vault as a folder that **one device writes at a time**:

1. In Dropbox/OneDrive, make the `.pixlguard` folder **Available offline** (not online-only placeholders).
2. Unlock the vault on one device at a time.
3. When finished, lock the vault and wait for the cloud provider to show **Up to date / Synced** before opening the vault on another device.
4. If a sync conflict occurs, the cloud provider creates conflict copies (for example `root (conflicted copy).pxr`). PixlGuard does not merge them.

### Built-in guard rails

- **Create vault** shows a notice when the chosen location is inside a known sync folder (Dropbox, OneDrive, Google Drive, iCloud Drive, Box, pCloud, MEGA, Nextcloud, Syncthing).
- **Unlock** scans `vault.pxl` and `state/root.pxr` for conflict copies and asks for confirmation before unlocking if any are found.
- **Security & integrity → Dropbox/OneDrive-synced folder** shows the sync guidance and any conflict files, and disables **Clean up unused data** while conflict files are present so orphan cleanup cannot race a not-yet-synced commit.
- Orphan cleanup re-checks for conflict files immediately before running.

### Cloud version history caveat

Changing a vault password re-wraps the same master key; it does not re-encrypt files. Cloud version history may keep older `vault.pxl` envelopes. If an old password was compromised and the cloud account/version history is accessible to an attacker, that old envelope plus the old password can unwrap the same master key. If a password was actually leaked, create a fresh vault and copy your files into it.

## Android

Android cannot use a desktop-style synced folder directly: the Rust core needs a real random-access filesystem, and managed vaults live in PixlGuard's private app storage. Android therefore provides two encrypted cloud workflows:

### A. Encrypted backup folder (SAF folder mirror)

Use this for cloud providers that expose **folder trees** in Android's Storage Access Framework picker (for example Google Drive or a local folder; provider support varies). This is an **encrypted backup mirror**, not an import: files that already exist in the chosen folder are ignored, and only this vault's encrypted files are uploaded there.

1. Open **Security & integrity → Cloud & backup → Choose encrypted backup folder…** (labelled **Link cloud folder…** in 0.1.7 and earlier)
2. Pick a folder in the system picker and allow access. PixlGuard creates `<vault>.pixlguard` inside it and uploads the encrypted files.
3. Continue working in the private local copy. Tap **Upload encrypted copy** to push changes. The vault is locked first for a consistent snapshot.
4. On another Android device, choose **Open existing vault → Vault folder** and pick the `*.pixlguard` folder. PixlGuard imports the encrypted vault, validates it with Rust, and automatically links it to that cloud folder.
5. On the other device, after editing, lock the vault, **Upload encrypted copy**, wait for the cloud provider to sync, then on this device use **Restore from backup folder**. Restoring locks the vault, downloads the encrypted folder to staging, validates it (`inspectVault`), verifies it is the same vault ID, and swaps it in only after validation. Local changes not uploaded yet are replaced.

Uploads are crash-safe:

- New/changed encrypted objects (`objects/*.pxf`, `nodes/*.pxd`) and `vault.pxl` are uploaded first.
- `state/root.pxr` is replaced last.
- Obsolete `.pxd`/`.pxf` files in the cloud folder are deleted only after the new root is in place.
- An interrupted upload can leave unused encrypted objects in the cloud folder (harmless), but never a root pointing at missing objects.

Restores ignore unexpected/conflict files in the cloud folder and only accept the fixed vault layout with valid random hex object names, then validate with Rust. `Unlink` stops tracking the folder and does not delete remote files.

### B. Single-file encrypted backup (`.pxbackup`) — including Dropbox on Android

The official Dropbox Android app generally does **not** expose a Storage Access Framework folder tree, so linked cloud folders may not list Dropbox. For Dropbox (and any cloud app with a share/save flow), use the single-file encrypted backup:

- Format: a standard ZIP archive containing only `vault.pxl`, `state/root.pxr`, `nodes/*.pxd`, `objects/*.pxf`. All entries are already encrypted/authenticated vault files. There is no plaintext manifest and no password inside.
- **Save backup file…** creates the `.pxbackup` through the system create-document picker.
- **Share to app…** creates the `.pxbackup` in app cache and opens Android's share sheet (via a read-only `FileProvider` URI with temporary permission). Choose **Dropbox** to upload the encrypted file to Dropbox. No broad storage permission or Dropbox login inside PixlGuard is needed.
- Restore from Dropbox later: save/download the `.pxbackup` file to the device (for example to Downloads), then choose **Open existing vault → Backup file (.pxbackup)** (Welcome or Dashboard) and pick the file.
- Import safety: the Kotlin bridge extracts only whitelisted entry names (`vault.pxl`, `state/root.pxr`, `nodes/<32 hex>.pxd`, `objects/<32 hex>.pxf`), rejects duplicates/unknown entries, enforces an entry-count cap, writes into app-private staging, and then the Rust core validates the vault before it is moved into private vault storage. The archive is never extracted over an existing vault; a restore replaces a local copy only via the linked-cloud restore flow after validation.
- Both single-file export modes lock the vault first for a consistent committed snapshot.

### Android caveats

- **App-private working copy:** vaults on Android live in private storage, so uninstalling PixlGuard or clearing app data removes them. Keep an uploaded cloud copy or exported backup.
- **Single-writer discipline (encrypted mirror):** upload and restore are explicit; encrypted vault snapshots are never merged. If two devices edit between syncs, one side's un-uploaded changes are lost on restore/overwrite. (Since 0.1.8, **Dropbox live folder sync** is a separate feature that syncs one normal Dropbox folder with one vault folder two-way while PixlGuard is open — see `docs/cloud-accounts.md` → Live folder sync. It uploads plaintext files to Dropbox.)
- **Provider dependence:** linked folders require a provider that supports SAF tree access and write/create operations. If a provider is missing from the folder picker or denies writes, use the `.pxbackup` workflow.
- **Sharing on emulators:** an AOSP emulator image with no share-target apps shows "No apps can perform this action" in the Android share sheet; on a normal device with Dropbox installed, Dropbox appears as a share target.
- **Old cloud versions:** the version-history caveat for password changes applies equally to cloud backups of `vault.pxl`.

## What is not included

- No Dropbox/Google Drive/OneDrive OAuth or network API integration; PixlGuard itself makes no network connections.
- No automatic background sync/merge between devices.
- No custom domain or web upload portal.

## Quick decision guide

| Situation | Use |
|---|---|
| Windows PC(s) with Dropbox/OneDrive desktop app | Put the `.pixlguard` vault folder directly in the synced folder |
| Android + provider with SAF folder support | **Link cloud folder** → Upload / Restore |
| Android + Dropbox app (no SAF folder tree) | **Share to app…** `.pxbackup` to Dropbox; restore from downloaded file via **Open existing vault → Backup file** |
| Offline transfer | **Export backup folder…** / `.pxbackup` save to SD card or Downloads |
