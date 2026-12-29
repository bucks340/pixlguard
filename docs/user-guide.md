# PixlGuard User Guide

**Privacy. Protected.**

PixlGuard keeps your files inside encrypted vaults on your own device. There are no PixlGuard accounts, servers, or mandatory cloud services; optional cloud features (built-in accounts, live folder sync, backups) are opt-in and described in section 8.

## 0. Public beta (version 0.1.0)

PixlGuard 0.1.0 is a **free public beta**, available from the [GitHub releases page](https://github.com/bucks340/pixlguard/releases) and the [PixlGuard website](https://pixlguard.infinitepixelworks.workers.dev/#download) **until 5 February 2027, 23:59:59 UTC**. Anyone can download it; no account, email address or license key is needed.

- **During the beta** every feature is free and no license checks run. The vault itself stays fully offline: vault operations never make network calls. On Android (beta 3+), the app contacts the update server only when you open Settings (a silent update check) or tap **Check for updates** / **Download & install**; vault contents, file names and keys are never sent.
- **After 5 February 2027, 23:59:59 UTC the beta build becomes read-and-export only.** You can still unlock existing vaults, browse, search, verify integrity, export files and folders, and save/share/export encrypted backups. Creating or importing vaults, changing passwords, creating/renaming/moving/deleting entries, cleaning up unused data, deleting vaults, Android backup-folder linking/upload/restore, connecting cloud accounts, live folder sync (creating pairs, running Sync now, resuming/pausing), and cloud-account linking/upload/restore are disabled (Disconnect remains available).
- Beta builds do not contain a license-key screen. The paid release — planned at **€5 one-time for up to 10 devices per key**, after an independent security audit — will be a separate build. There are no free keys for beta testers.
- Beta expiry is a local system-clock check, not tamper-proof DRM.
- Feedback and bug reports go to [GitHub Issues](https://github.com/bucks340/pixlguard/issues) until the independent audit is complete. Report security issues privately as described in the [security policy](https://github.com/bucks340/pixlguard/blob/main/SECURITY.md).
- The beta has **not** had an independent third-party security audit yet. Keep backups of anything important and do not rely on it for high-risk work.

## 1. First launch

- **Windows:** install PixlGuard with the EXE installer (per-user, no admin rights; Start Menu, optional Desktop shortcut, uninstall via Settings → Apps) or unzip the portable ZIP anywhere and run `pixlguard.exe`. Neither removes your vaults, settings or cloud tokens on uninstall. Both Windows downloads are unsigned during the beta, so SmartScreen may warn — verify the published SHA-256 first.

On first launch you see the Welcome screen. Choose:

- **Create a new vault** to make a new encrypted vault.
- **Open an existing vault** to add a PixlGuard vault folder that already exists (on Android you can also import a single-file `.pxbackup` backup).

## 2. Creating a vault

1. Enter a **vault name** (a display name for your library).
2. Choose a **storage location**:
   - **Windows:** pick a folder (defaults to `Documents\PixlGuard`). PixlGuard creates `<name>.pixlguard` inside it.
   - **Android:** vaults are stored in PixlGuard's private app storage. No storage permissions are needed.
3. Enter a **password** and confirm it. Use at least 8 characters; a long passphrase of several unrelated words is strongest.
4. Select **Create vault**, then unlock the new vault with the password you chose.

> **There is no password recovery.** PixlGuard does not store your password, has no backdoor, and cannot reset it. If you forget it, your files cannot be recovered — not even by Infinitepixelworks.

Creating or unlocking a vault runs Argon2id key derivation on your device, which may take a moment.

## 3. Dashboard

The Dashboard lists all vaults in your library with their status:

- **Locked** — encrypted at rest; select **Unlock** to open.
- **Unlocked** — a key is in memory for this session; select **Open**.

Vault actions (three-dot menu) allow renaming the display name, opening **Security & integrity**, or **Delete vault…** (which unlocks first if needed and opens the delete confirmation). Renaming a vault changes only its library display name, not its folder path inside the vault.

## 4. Vault Explorer

Open an unlocked vault to browse files and folders.

### Add content

- **Import → Import files…** (or `Ctrl+I` on Windows): encrypt and copy selected files into the current folder.
- **Import → Import folder…** (or `Ctrl+Shift+I`): encrypt an entire folder and its contents, including empty subfolders. Symbolic links are not followed.
- **Drag and drop** files or folders onto the Explorer window on Windows.
- **New folder** (`Ctrl+Shift+N`) creates an encrypted folder.

Name conflicts never overwrite silently. When an item with the same name exists, choose:

- **Keep both** — adds a uniquely named copy such as `Report (2).txt` or `Folder (2)`.
- **Replace / Merge & replace** — explicitly overwrites conflicting files; for folders, matching directories are merged and conflicting files inside are replaced. Non-conflicting files remain.
- **Cancel** — nothing changes.

### Browse, search, sort

- Select a folder to open it; use the breadcrumb bar to go back to any parent.
- Type in **Search** to find files and folders by name across the entire vault. Selecting a file result opens its containing folder.
- Click column headings (Windows/wide layouts) to sort by name, type, size, or modified date; the folder toggle groups folders first.

### Manage items

Use the three-dot menu on any row (or right-click on Windows):

- **Open** (folders)
- **Export file… / Export folder…** — decrypt a copy to a location you choose.
- **Move to…** — choose another folder inside the vault. A folder cannot be moved into itself or a subfolder. Conflicts use the same Keep both / Replace prompt.
- **Rename…** — names must be valid on both Windows and Android (for example, no `: / \ ? *`, no trailing dots/spaces, no reserved names such as `CON`).
- **Delete…** — requires confirmation; folders delete everything inside.

Tapping/clicking a file also opens its action menu on desktop.

### Export

- Exporting a file opens a native save dialog on Windows or a document creation dialog on Android. If the destination already exists, Windows asks for explicit confirmation before replacing it; Android's system document picker handles overwrite confirmation.
- Exporting a folder creates a new plaintext folder in the chosen destination. PixlGuard refuses to overwrite an existing folder; choose another location or rename the existing folder.
- **Exported files are no longer protected by PixlGuard.** Store them carefully.

### Lock and auto-lock

- **Lock vault** (sidebar or `Ctrl+L` on Windows) clears keys from memory immediately.
- Vaults lock automatically after inactivity (default 5 minutes; configurable in Settings).
- By default, vaults lock when the app is minimized/backgrounded (Windows) or leaves the foreground (Android). The **Lock when app is backgrounded** control in Settings is an animated slider: the ink track fills blue and the lock shuts on **LOCKED**, or slides back to **STAY OPEN** when turned off.
- Closing the app always locks all vaults.

### Keyboard shortcuts (Windows)

| Shortcut | Action |
|---|---|
| `Ctrl+F` | Focus search |
| `Ctrl+Shift+N` | New folder |
| `Ctrl+I` | Import files |
| `Ctrl+Shift+I` | Import folder |
| `Ctrl+L` | Lock vault |
| `F5` | Refresh current folder |

## 5. Security & integrity

Open **Security & integrity** with the shield button in the Explorer top bar (phones and small windows), the **02 Security & integrity** item in the Explorer sidebar on wide windows, or a vault's ⋯ menu → **Security & integrity** (unlock first if needed). To delete a vault quickly, use a vault's ⋯ menu → **Delete vault…**; the confirmation dialog opens once the vault is unlocked.

- **Vault information** shows vault ID, storage location, dates, format version, encryption suite, KDF parameters, counts, and sizes.
- **Change password** asks for your current password and a new password. Only the key envelope is rewritten atomically; encrypted files are not rewritten.
- **Verify integrity** authenticates every folder node and encrypted file on disk, checks metadata sizes, and reports missing or unreferenced objects. Verification is read-only and can be cancelled.
- **Clean up unused data** appears when unreferenced encrypted leftovers are found (for example after an interrupted operation). Cleanup refuses to run if the committed vault tree is damaged.
- **Cloud & backup** (Android) / **Cloud sync** (Windows) links this vault to a connected Dropbox, Google Drive or OneDrive account and lets you upload/restore its encrypted mirror, or start **Live folder sync…** for two-way plaintext folder sync with Dropbox, Google Drive or OneDrive - see section 8 and `docs/cloud-accounts.md`. In-app setup steps are in **Settings → Cloud accounts**.
- **Delete vault…** permanently deletes the encrypted vault folder and removes it from your library. You must type the vault name to confirm. On phones the typed-confirmation dialog keeps the input field and action buttons visible above the keyboard (0.1.17); if a small screen, landscape orientation or large system text needs more room, the dialog header and body scroll while the action row stays pinned.

## 6. Settings

- **Theme:** System, Dark, or Light.
- **Automatic locking:** 1, 5, 15, 30, or 60 minutes of inactivity. Changing this applies to currently unlocked vaults.
- **Lock when app is backgrounded:** recommended; an animated **LOCKED / STAY OPEN** slider with a sliding chamfered thumb, lock-icon transition and track cross-fade. Turning it off still keeps the inactivity timeout.
- **Updates (Android & Windows):** in-app beta updates. Opening Settings runs a silent check; **Check for updates** runs it on demand. When a newer build exists, the card shows its version and size with **Download & install** and a download progress bar. Android shows its install-permission prompt if needed and opens the package installer; Windows downloads the setup EXE, verifies its SHA-256, runs it silently as a per-user install and reopens PixlGuard on the new build. See section 11.
- **About:** version/build, company, release status (free public beta until 5 February 2027, or read-only after it ends), GitHub Issues feedback address, QuillSeal/format summary, network note (no telemetry; updates on request), badges, and open-source licenses.

## 7. Android notes

- Vaults live in PixlGuard's private app storage, so **uninstalling PixlGuard or clearing its app data deletes them**.
- Open the vault's **Security & integrity → Cloud & backup** page to keep an encrypted copy outside the app:
  - **Choose encrypted backup folder…** (called “Link cloud folder…” in 0.1.7 and earlier) mirrors **only this vault's encrypted files** to a folder chosen in Android's folder picker (for providers such as Google Drive or a local folder that expose folder trees). It is a backup mirror, not an import: files already in that folder are not pulled into the vault. **Upload encrypted copy** locks the vault and pushes a crash-safe snapshot; **Restore from backup folder** locks the vault, validates the backup with the Rust core, and replaces this device's copy; **Unlink** stops tracking it without deleting remote files.
  - **Save backup file…** writes a single encrypted `.pxbackup` archive through the system create-document picker.
  - **Share to app…** opens Android's share sheet so you can send the encrypted `.pxbackup` file to Dropbox or another app.
  - **Export backup folder…** writes an encrypted `.pixlguard` backup folder.
  - All export/share operations lock the vault first so the backup is one committed encrypted snapshot.
- To restore, choose **Open existing vault** on the Welcome or Dashboard screen and pick either **Vault folder** (a `.pixlguard` folder) or **Backup file (.pxbackup)**. PixlGuard copies/stages the encrypted vault into private storage, validates it with Rust, and then lets you unlock it with your password.
- The Dropbox Android app often exposes only single-file sharing, not folder trees. In that case use **Share to app…** to send the `.pxbackup` to Dropbox. To restore later, save/download the file from Dropbox to the device (for example to Downloads), then use **Open existing vault → Backup file (.pxbackup)**.
- Android picks documents and folders using the system Storage Access Framework. No broad storage permissions are requested. Share uses a temporary, read-only FileProvider URI for the encrypted backup file only.
- If a folder import/export is cancelled, newly created items are removed. Files that explicitly replaced existing entries keep their new version during a merged import.
- **Quick unlock** (Android biometrics beta 4+, Touch ID on macOS and Windows Hello on Windows 0.1.14+): after unlocking a vault with its password, you can choose to enable quick unlock for that vault. See section 12.

## 8. Backups, cloud folders and moving vaults

### Windows cloud folders (Dropbox, OneDrive, Google Drive)

- You can create or place a vault folder directly inside a synced cloud folder, for example `C:\Users\<you>\Dropbox\PixlGuard\Personal.pixlguard`.
- The cloud provider receives only encrypted vault files and random object IDs. It never receives plaintext contents, inner file/folder names, or your password.
- PixlGuard shows a notice when a vault is inside a known sync folder and warns before unlocking if conflict copies (such as `root (conflicted copy).pxr`) are found. Unused-data cleanup is disabled while conflict files exist.
- Keep the folder **Available offline**, modify the vault from one device at a time, and wait for the cloud provider to say **Up to date** before opening it on another device. PixlGuard does not merge cloud conflicts.
- See `docs/cloud-sync.md` for details, including the cloud version-history caveat after a password change.

### Built-in cloud accounts (Dropbox, Google Drive, OneDrive — 0.1.3+)

- Connect an account in **Settings → Cloud accounts** (or from a vault: **Security & integrity → Cloud & backup → Choose cloud account…** on Android, **Security & integrity → Cloud sync → Choose cloud account…** on Windows). You need your own OAuth client ID per provider once — see `docs/cloud-accounts.md` for the exact steps and redirect URI (`http://localhost:53682/oauth/callback`). Sign-in opens your system browser; tokens are stored in Android Keystore / Windows DPAPI / macOS Keychain, never in the vault database.
- For a vault on Android, open **Security & integrity → Cloud & backup** (the built-in accounts block is in section 04); on Windows or macOS open **Security & integrity → Cloud sync** (section 05; section 04 is the synced-folder check). Tap **Choose cloud account…**, connect (if needed) and tap **Link this vault**. When you connect from a vault, PixlGuard links and uploads automatically.
- **Upload encrypted copy** locks the vault first and replaces the cloud mirror in a crash-safe order. **Restore from cloud** locks the vault, downloads the encrypted mirror, validates it with the Rust core, and replaces this device’s encrypted copy — upload local changes first. **Unlink** stops tracking the vault without deleting cloud files.
- The working vault always stays local; only encrypted vault files go to the PixlGuard folder in your account. The encrypted mirror is manual and single-writer (no background auto-upload or conflict merge yet).

### Live folder sync (Dropbox 0.1.8+; Google Drive and OneDrive 0.1.19+)

- Keeps **one cloud folder** (Dropbox, Google Drive or OneDrive) and **one folder inside a vault** in two-way sync while PixlGuard is open and that vault is unlocked (about every 15 seconds, when you return to the app, when the vault unlocks, and when you tap **Sync now**). It does not run while PixlGuard is closed or backgrounded; it is not an OS virtual drive yet.
- Open a vault → **Security & integrity → Cloud & backup** (Android) or **Cloud sync** (Windows/macOS) → **Live folder sync…**. Pick the provider chip (Dropbox / Google Drive / OneDrive) — the selected chip fills with solid ink and a high-contrast label in both themes — browse for a cloud folder, pick a vault folder, and tap **Start live sync**.
- **Plaintext warning:** files in the chosen cloud folder are ordinary, unencrypted files in that provider. Files from the vault folder are uploaded **as plaintext**; cloud files are downloaded and encrypted into the vault. Only use folders whose contents you would store unencrypted with that provider.
- **Provider requirements:** Dropbox needs **Full Dropbox** access to browse all folders (App folder apps only see `Apps › PixlGuard`). Google Drive asks for the broad `drive` scope so it can browse My Drive; Google Docs, Sheets, Slides and shortcuts are skipped (reported as unsupported in the sync result); existing Google accounts must reconnect after 0.1.19 to grant `drive`. OneDrive requires the `Files.ReadWrite` delegated permission in your Entra app registration; existing OneDrive accounts must add it and reconnect. The broader Google Drive/OneDrive scopes let PixlGuard see and manage files outside its own mirror folder while connected.
- **Stable folder binding:** Google Drive and OneDrive pairs remember the selected folder id (`remote_folder_id`), so renaming the cloud folder doesn't break the pair; Dropbox pairs use the path. Existing Dropbox pairs keep working.
- **Conflicts keep both copies:** if the same file changed on both sides, the cloud version stays at the original name in the vault and the local version is saved as `<name> (PixlGuard conflict YYYYMMDD-HHMMSS).<ext>` in the vault and uploaded next to the original. A file on one side vs a folder of the same name on the other stops the pass with a message; rename one and sync again.
- **Deletion review (0.1.20):** deleting a file or folder on one side normally deletes it on the other unless the other side changed it since the last sync (then the changed version is kept). A pass that would delete **more than 10 items** or **delete a folder** pauses instead: the pair shows “N deletions pending — Review”, lists a preview of the affected paths and deletes nothing until you confirm. **Review & sync** re-checks both sides before deleting; **Cancel** keeps the pair paused; **Remove** forgets the pair and leaves both sides untouched. **Sync now** prompts the same way when its plan is destructive.
- **Activity and retries (0.1.20):** tap **Activity** on a pair to see up to the last 50 passes (uploaded/downloaded/conflict/deleted/unsupported counts, review notices and errors — no file contents or keys). Rate-limit, provider 5xx and network errors retry automatically after 30 seconds, 1 minute and then every 5 minutes, with a countdown and **Retry now** on the pair card; sign-in errors ask you to reconnect instead.
- **Pause / Resume** toggles automatic runs for a pair; **Remove** forgets the pair. Details and limitations: `docs/cloud-accounts.md` → Live folder sync.

### Backups and moving vaults

- **Windows:** lock the vault, then copy its `.pixlguard` folder (for example to an external drive or encrypted cloud storage). To restore, copy it back and choose **Open existing vault**.
- **Android:** use **Upload encrypted copy** for an encrypted backup folder/account, or **Save/Share backup file** / **Export backup folder**; restore with **Open existing vault** (Vault folder or Backup file).
- Backups contain only encrypted vault files (`vault.pxl`, `state/`, `nodes/`, `objects/`). You need your password to use them.
- The library display names and settings are stored in PixlGuard's local app database and are not included in vault backups. When importing a vault elsewhere, it receives a default display name from the folder.
- Encrypted backups and encrypted cloud mirrors are single-writer: if two devices change the same vault independently, one side must be chosen; encrypted vault files are never merged. Exception: **Live folder sync** performs per-file two-way sync between a Dropbox, Google Drive or OneDrive folder and a vault folder and keeps conflict copies, but only while PixlGuard is open.

## 9. Troubleshooting

| Message / situation | Meaning / action |
|---|---|
| Incorrect password. | The password does not unlock the wrapped vault key, or the key envelope is damaged. Check the password; if it persists, restore from a backup. |
| This vault is already open or in use. | Another PixlGuard window/process has the vault unlocked, or the same vault is already open in this app. Lock it there first. |
| Vault data appears damaged. | Run **Verify integrity** for details. Restore from a backup if objects are missing or fail authentication. |
| Not enough free disk space. | Free space on the vault (import) or destination (export) drive. |
| Operation cancelled. | Temporary/incomplete output is removed. For Android folder imports, replaced files keep their new version. |
| Vault folder could not be found. | The Windows vault folder was moved/deleted. If moved, use Open existing vault on its new location and remove the stale entry from the library. |
| The public beta ended on 5 February 2027. This build is read-and-export only. | The free public beta period is over. You can still unlock, browse, verify and export existing vaults and encrypted backups; creating or changing vaults is disabled until the paid release after the independent audit. |

## 10. Security expectations

**UI note (0.1.18+):** the decorative L-shaped corner crop marks have been removed from every platform, including Android (Windows/macOS since 0.1.16); the paper/midnight backdrop, fibres, grid, ledger rule and layout are otherwise unchanged. The macOS installer DMG from 0.1.15 is unchanged. **Android landscape:** Welcome uses Android on-device wording, Explorer hides desktop keyboard-shortcut hints/tooltips, Create vault waits for you to tap the name field instead of auto-opening the keyboard, and dialogs keep a slim single-line title pinned above the scrollable body and action row while the keyboard is open.

PixlGuard protects vault data at rest. It does not protect against malware, keyloggers, a compromised operating system, memory forensics, or someone using your already-unlocked device. Keep your operating system updated, use full-disk encryption and a screen lock, and lock vaults when you step away. See `docs/threat-model.md`.

PixlGuard calls its encryption suite **QuillSeal** — the name shown in the app (vault cards, Create vault, Security & integrity, Settings → About). It is a name for a construction built from standard primitives — Argon2id (password key derivation), HKDF-SHA256 (subkeys) and XChaCha20-Poly1305 (authenticated encryption) — not a new cipher, and it has not been independently audited yet. See `docs/quillseal.md`.

## 11. Updating PixlGuard

### Android (in-app updates, beta 3 and later)

1. Open **Settings → Updates**. Opening Settings checks the update server silently; **Check for updates** does the same on demand and shows any error.
2. When a newer beta is available, the card shows its version, build number and download size. Tap **Download & install**. The APK downloads inside the app with a progress bar (about 70 MB).
3. If Android has not yet allowed PixlGuard to install updates, the card explains this. Tap **Allow update installs**, enable **Allow from this source** on Android's “Install unknown apps” screen for PixlGuard, press Back, then tap **Install update**. (This permission is only needed once.)
4. PixlGuard verifies the downloaded file's size and SHA-256 before opening Android's package installer. Confirm **Update** in the system dialog (“Do you want to update this app?”). The app restarts as the new build; your vaults, library and settings are kept because every beta is signed with the same permanent release key.
5. If you cancel the system dialog, nothing changes — tap **Install update** again later. A corrupted or tampered download is discarded automatically; tap **Try again** to download it again.

Beta 3 is the first build that contains the updater, so installing beta 3 is a one-time manual download (website or GitHub release). Later builds are delivered in-app. Android needs internet access for these checks/downloads (`INTERNET`) and permission to hand the verified APK to the installer (`REQUEST_INSTALL_PACKAGES`); no vault data is ever sent.

### Windows (in-app updates, 0.1.10 and later)

1. Open **Settings → Updates**. Opening Settings checks the update server silently; **Check for updates** does the same on demand and shows any error.
2. When a newer beta is available, the card shows its version, build number and download size. Tap **Download & install**. The Windows setup EXE (about 13.5 MB) downloads inside the app with a progress bar.
3. PixlGuard verifies the file's size and SHA-256 in Dart, then starts the installer silently as a per-user install (no admin/UAC prompt). The installer closes PixlGuard if it is open, installs the new build and relaunches it automatically. The UI briefly shows “The update installer is running — PixlGuard will close, install the new build and reopen automatically.” Your vaults, library and settings are kept.
4. If you were running the portable ZIP, the updater installs the per-user copy under `%LOCALAPPDATA%\Programs\PixlGuard` and launches that copy; the old portable folder is no longer used and can be deleted.
5. A corrupted or tampered download fails the SHA-256 check, is discarded, and the card offers **Try again**. The Windows app and installer are **unsigned during the beta** — Windows cannot verify the publisher, so the SHA-256 check plus HTTPS is the only integrity gate; see `docs/updates.md` for the trust discussion.
6. The in-app updater first ships in **0.1.10 (build 14)**: older Windows builds/portable ZIPs need a one-time manual update to 0.1.10 (installer or ZIP from the website/GitHub). Later Windows releases are delivered in-app.
7. **Old-build cleanup (0.1.16+):** installing a Windows update now clears the previous build's `pixlguard.exe`, DLLs and `data\` folder from the install directory before copying the new one, silently uninstalls any old registered PixlGuard copies in other folders, removes stale downloaded update files from `%TEMP%\updates`, and deletes the just-run update installer from that cache after Setup exits. Manual installers you downloaded to Downloads are not touched. Vaults, settings and cloud tokens live outside the app folder and are never removed.


### macOS (in-app updates, 0.1.14 and later)

1. Open **Settings → Updates**. Opening Settings checks the update server silently; **Check for updates** does the same on demand and shows any error.
2. When a newer beta is available, the card shows its version, build number and download size. Tap **Download & install**. The universal macOS ZIP (about 27 MB) downloads inside the app with a progress bar.
3. PixlGuard verifies the ZIP's size and SHA-256 in Dart and again natively in Swift, checks the archive contains the expected `PixlGuard.app` (bundle ID and build number), and extracts it with `ditto` into a hidden folder next to the app.
4. The UI briefly shows “The update is being installed — PixlGuard will close, replace the app and reopen automatically.” PixlGuard locks all vaults and quits; a detached helper waits for it to exit, moves the old bundle aside, moves the new bundle into place, clears the quarantine attribute and reopens PixlGuard. Vaults and settings are kept.
5. **The app must be in a folder you can write to** (for example `/Applications` or `~/Applications`) and must not be running from a translocated temporary location. If the folder is not writable, the card explains this, keeps the verified ZIP, and offers **Try again**.
6. A corrupted or tampered download fails the SHA-256 check, is discarded, and the card offers **Try again**. The macOS app is **ad-hoc signed only during the beta** (no Developer ID/notarization), so Gatekeeper warns on first launch and the update's integrity gate is HTTPS + the manifest SHA-256; see `docs/updates.md`. Because ad-hoc signing has no stable team identity, macOS Keychain/Touch ID items may prompt or need re-enabling after an update until Developer ID signing is added.
7. macOS 0.1.13 and earlier have no in-app updater and need one manual update to 0.1.14 (download the ZIP, verify its SHA-256, and replace `PixlGuard.app`).

To update manually instead: close PixlGuard, download the latest installer or portable ZIP from the website or GitHub releases, verify the published SHA-256, and run it (vault folders and the library are separate and unaffected). On macOS, new installs should use the disk image installer: open `PixlGuard-<version>-macos-universal.dmg`, drag **PixlGuard** onto **Applications**, eject the disk image, and launch the app (right-click → Open or `xattr -cr /Applications/PixlGuard.app` once). To update manually from an older macOS build, either drag `PixlGuard` from the DMG onto Applications and choose **Replace**, or unzip the portable ZIP and replace `PixlGuard.app` in Applications; your vault folders and library are separate and unaffected.

## 12. Quick unlock (Android biometrics, Touch ID, Windows Hello)

PixlGuard can unlock a vault with your fingerprint, face or Windows Hello instead of typing its password. It is optional, per vault, and **never replaces your password** — the password always stays the fallback. Quick unlock is available on **Android** (fingerprint/face, beta 4+), **macOS** (Touch ID, 0.1.14+) and **Windows** (Windows Hello — face, fingerprint or PIN, 0.1.14+).

### Enable it

1. Make sure the platform feature is set up: a strong biometric and screen lock on Android, Touch ID with an enrolled fingerprint on a Mac with Touch ID, or Windows Hello (PIN and/or biometrics) in Windows Settings.
2. Unlock the vault once with its password. If quick unlock is available and not yet enabled for that vault, PixlGuard asks **“Enable biometric unlock?”** (Android), **“Enable Touch ID?”** (macOS) or **“Enable Windows Hello?”** (Windows) — choose **Enable** and confirm with the system prompt. Choose **Not now** to stop being asked for that vault.
3. Next time the vault is locked, the Unlock screen shows **Unlock with biometrics** (Android), **Unlock with Touch ID** (macOS) or **Unlock with Windows Hello** (Windows), and prompts automatically once when the screen opens. After successful verification the password is passed to the same Rust unlock (Argon2id + XChaCha20-Poly1305) and the vault opens. If you cancel the prompt, type your password as usual.

### How it is protected

- **Android:** the vault password is stored **encrypted with AES-256-GCM** under a key that lives in **Android Keystore** and requires a strong biometric for every use. The key is invalidated if you enroll new biometrics.
- **macOS:** the vault password is stored in your login **Keychain** in a generic-password item (service `com.infinitepixelworks.pixlguard.biometric`) protected by Touch ID (`biometryCurrentSet`), so it is invalidated when your enrolled fingerprints change. Touch ID checks are handled by macOS LocalAuthentication; PixlGuard never sees biometric data.
- **Windows:** Windows Hello (face, fingerprint or PIN) is verified by Windows through `UserConsentVerifier`. Only after Windows says **Verified** does PixlGuard decrypt the vault password from a file encrypted with **Windows DPAPI** for your user account (`%LOCALAPPDATA%\Infinitepixelworks\PixlGuard\hello`). The DPAPI blob itself is not hardware-bound to Windows Hello — the Hello prompt is the gate — so this is a convenience feature rather than protection against malware already running as your Windows user.
- No vault master key leaves the Rust core, and the vault format is unchanged.
- You can see the status and turn it off under **Security & integrity → Biometric unlock / Touch ID / Windows Hello** (section 03 on Android; also section 03 on Windows/macOS). The button label is **Disable biometric unlock**, **Disable Touch ID** or **Disable Windows Hello**.
- Changing the vault password turns quick unlock off (re-enable it after your next password unlock). If the stored password ever stops working, PixlGuard forgets it and asks for the vault password.
- Deleting the vault removes its stored quick-unlock data. On Windows and macOS desktop vault details, quick unlock is section 03, synced-folder check is 04 (when present), Cloud sync is 05 and Integrity is 06.

### Limitations

- **macOS:** Touch ID requires a Mac with Touch ID. The beta app is ad-hoc signed only, so replacing the app during an update may cause macOS to treat it as a different app for Keychain access; Touch ID (and cloud tokens) may need re-enabling or reconnecting after an update until Developer ID signing is added.
- **Windows:** Windows Hello can use face, fingerprint or PIN depending on what is configured in Windows. The stored password blob is DPAPI-protected and gated by the Hello prompt, not by a Hello-bound hardware key. Windows builds are unsigned during beta.
- **Android:** needs Android 8.0+ with an enrolled strong biometric (Class 3). Devices with only weak face unlock fall back to password. Anyone who knows your device PIN/pattern and can add a fingerprint could enroll their own biometric; the Keystore key is invalidated when new biometrics are added, so biometric unlock must then be re-enabled with the vault password.
- Quick unlock is a convenience. Your vault password remains the root secret and is still required if quick unlock fails, is locked out, or is unavailable. The physical prompts on Android, macOS and Windows have not all been exercised by the maintainer on real hardware; see `docs/verification.md` §27.
