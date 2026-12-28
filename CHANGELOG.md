# Changelog

All notable public releases of PixlGuard. The application source is currently private; this repository hosts release assets, documentation, the website source and the issue tracker.

## v0.1.0-beta.2 — 28 December 2026

**Free public beta — 28 December 2026 until 5 February 2027, 23:59:59 UTC.**

Build 2 of the free public beta. Same features as beta 1, with PixlGuard's encryption suite now named **QuillSeal-256**.

### What's new in beta 2

- **QuillSeal-256 naming** across the app: vault cards, the Explorer status bar, Create vault, Security & integrity (“Cipher suite”) and Settings → About now show **QuillSeal-256** alongside the standard primitives (XChaCha20-Poly1305 · Argon2id · HKDF-SHA256).
- Build metadata bumped to build 2 (`0.1.0+2`; Android `versionCode` 2) so beta 2 installs as an in-place upgrade over beta 1 — it is signed with the same permanent Android release key.
- **No vault format or cryptographic changes:** the on-disk format stays `pixlguard-vault` v1 and existing beta 1 vaults open unchanged.

### About the name

QuillSeal-256 is PixlGuard's name for a construction built from standard, independently designed primitives — Argon2id v1.3 (password KDF), HKDF-SHA256 (domain-separated subkeys) and XChaCha20-Poly1305 (key wrapping, metadata and 1 MiB authenticated file chunks). It is **not** a new cipher, and it has **not** been independently audited yet.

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
