# QuillSeal-256 — Encryption Suite Naming

**QuillSeal-256** is PixlGuard's name for its encryption suite: the construction that seals a vault's file contents, file names, folder names, directory tree and key material.

> **What the name is — and is not.** QuillSeal-256 is **branding for an existing construction made of standard, independently designed primitives**. It is **not** a new cipher, not novel cryptography, and not a claim that the suite has been independently audited. The actual primitives are always listed alongside the name on first mention, e.g. *“QuillSeal-256 — XChaCha20-Poly1305 · Argon2id · HKDF-SHA256.”* The on-disk format identifiers (`pixlguard-vault`, format v1, suite `xchacha20poly1305` / `0x01`) are unchanged, so no vault migration is needed and QuillSeal-256 vaults are the same format-v1 vaults as before.

## What QuillSeal-256 covers

| Layer | What QuillSeal-256 uses |
|---|---|
| Password hardening | **Argon2id v1.3** (32-byte random salt; default 64 MiB memory, 3 passes, 4 lanes; bounded 19–256 MiB, 2–10 passes, 1–8 lanes). Derives the key-encryption key (KEK) from your password. |
| Vault master key | A random **256-bit key** per vault from the OS CSPRNG. It — not your password — encrypts the data. |
| Key wrapping | **XChaCha20-Poly1305** with a random 192-bit nonce wraps the master key under the KEK. AAD binds the vault ID and all KDF parameters. Changing the password only re-wraps this key. |
| Subkeys | **HKDF-SHA256**, domain-separated per purpose: file keys, directory-node keys, state, key wrapping. |
| File contents | A 68-byte authenticated header, then **1 MiB XChaCha20-Poly1305 chunks** under a per-file key. Chunk index goes into the nonce; full context (vault, file, chunk, sizes) goes into the AAD; exact EOF and chunk count are checked. |
| File & folder names, tree | Encrypted directory-node records sealed with **XChaCha20-Poly1305**, bound to the vault and physical object ID. Random 128-bit physical object IDs on disk; a copy-on-write tree with one atomic commit to `state/root.pxr`. |

All of this is implemented in the Rust core (`rust/crates/{crypto,metadata,file-engine,vault}`), documented in [`vault-format-v1.md`](vault-format-v1.md) and [`architecture.md`](architecture.md), and summarized in [`threat-model.md`](threat-model.md) and [`security-review.md`](security-review.md). Verify the live specification there rather than relying on the brand name.

## Spelling and usage

- Write **QuillSeal-256** (capital Q, capital S, hyphen, `256`). Use **QuillSeal** when referring to the suite concept (“sealed with QuillSeal”).
- First mention in a screen, page or document: **“QuillSeal-256 — XChaCha20-Poly1305 · Argon2id · HKDF-SHA256”** or a short note that it is a name for those standard primitives. After that, “QuillSeal-256” alone is fine.
- Do **not** call it “the QuillSeal cipher/algorithm”, “military-grade”, “unbreakable”, “audited”, “proprietary encryption” or “our own encryption algorithm”.
- Do **not** rename format identifiers, suite IDs, file extensions (`.pixlguard`, `.pxl`, `.pxr`, `.pxd`, `.pxf`, `.pxbackup`) or Rust crate/type names. The name lives in display strings and documentation only.
- Branding code: `apps/pixlguard_flutter/lib/core/brand/quillseal.dart` holds the canonical display constants (`QuillSeal.name`, `primitives`, `kdf`, `tagline`, `formatId`).

## Where the name appears

**Apps (Windows & Android):**
- Dashboard vault cards: `QuillSeal-256 · Argon2id`
- Explorer status bar (wide layout): `ENCRYPTED IN MEMORY · QUILLSEAL-256`
- Create vault footer: `Protected with QuillSeal-256 · Argon2id + XChaCha20-Poly1305`
- Security & integrity → Vault information: Cipher suite `QuillSeal-256 · XChaCha20-Poly1305 · 256-bit key · 192-bit nonce`; Master password card description.
- Settings → About: `Encryption: QuillSeal-256 · XChaCha20-Poly1305 · HKDF-SHA256`, description “sealed with QuillSeal-256”.
- Welcome / Unlock / other screens: the technical helper texts (Argon2id derivation messages, etc.) stay as they are.

**Website (`/` and `/security`):**
- Landing: hero archive plate (“Cipher: QuillSeal-256”), Rust-core architecture node, security spec table (“Encryption suite”), audit box, FAQ (“What is QuillSeal-256?”), download fine print.
- Security dossier: meta description, design rules, “Passwords and keys” introduction, beta stamp/status.

**Docs:** this file, README, user guide, vault format, architecture, threat model, security self-review, verification matrix, licensing notes.

## Why the name

QuillSeal pairs the paper-and-ink archive look (quills, ledger paper, wax-seal stamps) with the idea of a sealed vault. It follows the release history: beta 1 was the first public build; **beta 2 (v0.1.0-beta.2, build 2)** introduced the QuillSeal-256 naming with no cryptographic or format changes.
