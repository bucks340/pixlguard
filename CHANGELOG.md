# Changelog

All notable public releases of PixlGuard. The application source is currently private; this repository hosts release assets, documentation, the website source and the issue tracker.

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
