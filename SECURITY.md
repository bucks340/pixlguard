# Security Policy

PixlGuard is **pre-audit software**. Version 0.1.0 is a free public beta (until 5 February 2027, 23:59:59 UTC) and has **not** yet had an independent third-party security audit. Please read the threat model before relying on it for high-risk work.

## Supported versions

| Version | Supported |
|---|---|
| `0.1.0-beta.1` (public beta) | Yes — security fixes, if any, ship as a new beta build |
| Any older build or a build from another source | No |

## Reporting a vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Use GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab and choose **Report a vulnerability** — or go directly to <https://github.com/bucks340/pixlguard/security/advisories/new>.
2. Describe the issue, the affected version and platform, reproduction steps, and impact.

Please include:

- Affected version (for example `0.1.0-beta.1`) and platform (Windows 11, or Android version and device/emulator).
- Whether the vault was locked, unlocked, or in the middle of an import, export, cloud-folder or backup operation.
- A proof of concept or crash log if you have one. **Never send real vault passwords or real vault contents** — use a test vault.

What to expect:

- This is a small independent project; reports are handled on a best-effort basis.
- We aim to acknowledge valid reports and agree on a disclosure timeline with you.
- There is no bug bounty.
- Please allow a reasonable window for a fix before public disclosure.

## Scope

In scope:

- The Rust cryptography, vault format and tree implementation, and the Flutter Rust Bridge boundary.
- Vault storage, key handling, password changes, integrity verification, auto-lock, streaming imports/exports.
- Android SAF/Kotlin bridges (`MainActivity.kt`, `.pxbackup` archive handling, FileProvider, cloud-folder mirroring, whitelist checks).
- Windows/Android app lifecycle, the local SQLite metadata database, and release build/signing configuration.

Out of scope or known limitations (not vulnerabilities):

- The beta expiry date is a local clock check, **not tamper-proof DRM** (see `docs/threat-model.md`).
- Windows beta builds are not code-signed yet, so SmartScreen warnings are expected.
- Password recovery is impossible by design.
- Multi-device concurrent edits and automatic cloud-conflict merging are unsupported.
- Malware, keyloggers, a compromised operating system, memory forensics, or someone using an already-unlocked device are outside the threat model.
- Reports about modified or repackaged APKs/builds, or about the earlier private-preview builds.

## Safe harbour

We will not pursue legal action against researchers who report findings in good faith, avoid privacy violations and data destruction, and only test against vaults and data they own or have explicit permission to test.

## More information

- Security dossier: <https://pixlguard.infinitepixelworks.workers.dev/security>
- Threat model: [`docs/threat-model.md`](docs/threat-model.md)
- Internal self-review: [`docs/security-review.md`](docs/security-review.md)
- Verification matrix: [`docs/verification.md`](docs/verification.md)
