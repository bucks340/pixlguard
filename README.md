# PixlGuard

**Privacy. Protected.** — an offline encrypted vault for Windows and Android, built by **Infinitepixelworks**.

> ### Free public beta
> **28 December 2026 → 5 February 2027, 23:59:59 UTC.** Anyone can download and use PixlGuard 0.1.0 beta for free (current build: **beta 2**). No account, no license key, no email. **After 5 February 2027 the beta build becomes read-and-export only.**

This repository is the public home of the PixlGuard beta: release downloads, release notes, documentation, the website source, and the issue tracker. The application source code (Rust core + Flutter apps) is currently private.

- **Website:** <https://pixlguard.infinitepixelworks.workers.dev>
- **Download:** [v0.1.0-beta.2 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.0-beta.2) (beta 1 remains available under its own tag)
- **License & devices:** <https://pixlguard.infinitepixelworks.workers.dev/license> — checkout and device management are built but **not on sale yet** (opens only after the independent security audit)
- **Bug reports & feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues)
- **Security reports:** privately, per [`SECURITY.md`](SECURITY.md) — never a public issue

---

## Download the free beta (v0.1.0-beta.2)

Beta 2 (build 2) introduces the **QuillSeal-256** encryption-suite naming in the app; nothing about the vault format or cryptography changed. Beta 1 remains available under its own tag.

| Platform | File | Size | SHA-256 |
|---|---|---|---|
| Windows 10/11 x64 | [`PixlGuard-0.1.0-beta.2-windows-x64.zip`](https://github.com/bucks340/pixlguard/releases/download/v0.1.0-beta.2/PixlGuard-0.1.0-beta.2-windows-x64.zip) | 15.8 MB | `7e40936e09f38b24722afdc916db71b61f879f2f135b3ae2e6dd80daba10f2ab` |
| Android 8.0+ (API 26+) | [`PixlGuard-0.1.0-beta.2-android.apk`](https://github.com/bucks340/pixlguard/releases/download/v0.1.0-beta.2/PixlGuard-0.1.0-beta.2-android.apk) | 70.9 MB | `f524380a3f810c1b305eedb03b6fe1b661c1554e85a05e583e930644c96266e1` |

Reference checksums: [`SHA256SUMS.txt`](https://github.com/bucks340/pixlguard/releases/download/v0.1.0-beta.2/SHA256SUMS.txt)

Verify the Windows download before running it:

```powershell
certutil -hashfile PixlGuard-0.1.0-beta.2-windows-x64.zip SHA256
```

or on Linux/macOS with the checksum file: `sha256sum -c SHA256SUMS.txt`.

### Windows notes

- Portable ZIP: unzip anywhere and run `pixlguard.exe`. No installer and no admin rights. Vaults are stored in folders you choose (default `Documents\PixlGuard`).
- **Not code-signed yet:** SmartScreen may warn because there is no paid Windows code-signing certificate. Verify the SHA-256 above, then choose **More info → Run anyway**.

### Android notes

- Direct APK, not on Google Play. Android will ask you to allow installing from your browser or file manager.
- **Signed with the permanent PixlGuard release key** — certificate SHA-256 `349303c425d0a650d87e501616d0fd0e072178180c5b266e58127c5a54b34f21`. Beta 2 is `versionCode` 2 signed with the same key, so it installs in place over beta 1; future versions will use the same key too.
- Vaults live in app-private storage. Export an encrypted backup (`.pxbackup` or backup folder) before uninstalling or clearing app data.

---

## What PixlGuard is

PixlGuard encrypts file contents, file names, folder names, and directory structure on your device before anything reaches disk. It has no accounts, servers, subscriptions, cloud sync, telemetry, or network features.

- **QuillSeal-256 encryption suite** — PixlGuard's name for its Argon2id v1.3 + HKDF-SHA256 + XChaCha20-Poly1305 construction, with a copy-on-write encrypted tree, atomic `state/root.pxr` commits and 1 MiB authenticated streaming chunks. The name is branding for those standard primitives, not a new cipher, and it has not been independently audited yet — see [`docs/quillseal.md`](docs/quillseal.md). Keys never leave Rust.
- **Flutter UI** — hand-built paper-and-ink design system with dark and light themes; SQLite stores only the local vault library and preferences.
- **Cloud folders & backups** — on Windows, vault folders can live inside Dropbox/OneDrive/Google Drive with conflict-copy warnings; on Android, link a SAF cloud folder for encrypted upload/restore, or save/share a single-file `.pxbackup` backup (for example to Dropbox).

## Beta terms

| | During beta (until 5 Feb 2027, 23:59:59 UTC) | After beta ends | After paid launch |
|---|---|---|---|
| Price | Free | Beta builds stay free to use read-only | **€5 one-time** (planned) |
| License key | Not needed | No license-key screen in beta builds | 1 key per purchase, up to **10 devices** across Windows + Android |
| What works | Everything | Unlock, browse, search, verify, export, encrypted backups | Everything |
| New downloads | Open to anyone | Paused until the paid release | Paid release |
| Beta tester rewards | — | — | **No free keys for testers** |

- The paid release is planned **only after an independent security audit is complete**, with **Litecoin** payment straight to the developer's wallet. The checkout page (`/license`) and license activation API already exist in the website Worker (receiving wallet configured) but are switched off (`SALES_OPEN=false`) until the audit and app-side license entry are ready.
- Beta expiry is a **local clock check, not tamper-proof DRM**. It exists so the official beta build cannot remain an unlimited free copy.
- The app itself stays **100% offline** in both phases: no license checks, telemetry or network calls are added for the beta.

## Verification at a glance

- 52 Rust tests and 26 Flutter tests pass; `cargo fmt`, `cargo clippy -D warnings` and `flutter analyze` are clean. The licensing Worker has 15 unit tests, a 177-check end-to-end test and a headless-browser checkout test.
- Beta 2 Windows release build and Android release APK built from the same source; the APK (`versionCode` 2) signature was verified with `apksigner` (APK Signature Scheme v2, same permanent release certificate as beta 1).
- Android 15 (API 35) emulator checks covered SAF file/folder streaming, encrypted folder backup, `.pxbackup` save/share/import, full restore after reinstall, cloud-folder link/upload/restore, background auto-lock, and release `FLAG_SECURE`.
- **Not independently audited yet.** See [`docs/security-review.md`](docs/security-review.md) and [`docs/verification.md`](docs/verification.md) for exactly what was and was not verified.

## Repository contents

| Path | Contents |
|---|---|
| [`docs/quillseal.md`](docs/quillseal.md) | **QuillSeal-256** naming: what the name covers, spelling/usage rules, where it appears |
| [`docs/user-guide.md`](docs/user-guide.md) | How to use PixlGuard, including beta behaviour and cloud/backup workflows |
| [`docs/cloud-sync.md`](docs/cloud-sync.md) | Dropbox, OneDrive, Google Drive and Android backup guidance |
| [`docs/threat-model.md`](docs/threat-model.md) | Security objectives, adversaries, assumptions and limitations |
| [`docs/architecture.md`](docs/architecture.md) | Rust core, Flutter UI and bridge design |
| [`docs/vault-format-v1.md`](docs/vault-format-v1.md) | `pixlguard-vault` v1 on-disk format |
| [`docs/licensing.md`](docs/licensing.md) | Litecoin checkout & license activation backend (Worker + D1), configuration and test results |
| [`docs/security-review.md`](docs/security-review.md) | Internal self-review (not a third-party audit) |
| [`docs/verification.md`](docs/verification.md) | Executed test, build and runtime verification matrix |
| [`website/`](website/) | Source of the Cloudflare-hosted site, dossier, license page and licensing Worker (`src/`, `migrations/`, `test/`) |
| [`SECURITY.md`](SECURITY.md) | Private vulnerability reporting policy |
| [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) | Bug report and feature request forms |

## Feedback and security

- **Bugs and feature requests:** [GitHub Issues](https://github.com/bucks340/pixlguard/issues). Issues stay open as the feedback channel until the independent audit is complete.
- **Security vulnerabilities:** use GitHub's private vulnerability reporting — see [`SECURITY.md`](SECURITY.md). Please do **not** open a public issue for a vulnerability.

## License and ownership

© 2026 Infinitepixelworks. All rights reserved. PixlGuard application source is not published in this repository. Third-party open-source components remain under their own licenses; the list is available inside the app under **Settings → About → Open-source licenses**.
