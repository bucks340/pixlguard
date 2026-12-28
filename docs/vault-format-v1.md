# PixlGuard Vault Format — Version 1

Status: implemented and tested (application version 0.1.0)

Display name: **QuillSeal-256** (see [`quillseal.md`](quillseal.md)) — PixlGuard's name for the cryptographic suite specified below. The name is branding only: it does not change the wire format, identifiers or primitives, and makes no audit claim.

This document specifies `pixlguard-vault` format version **1**. All multi-byte integers are **big-endian** unless stated otherwise. All identifiers are random 128-bit values encoded as **32 lowercase hexadecimal characters**.

## 1. Cryptographic suite

Suite identifier: `xchacha20poly1305` (metadata/config string) / numeric `0x01` (binary records).

| Function | Primitive | Crate |
|---|---|---|
| Password KDF | Argon2id v1.3 | `argon2 0.5.3` |
| KDF output length | 32 bytes | |
| Subkey derivation | HKDF-SHA256, 32-byte output | `hkdf 0.12.4`, `sha2 0.10.9` |
| Authenticated encryption | XChaCha20-Poly1305, 24-byte nonce, 16-byte tag | `chacha20poly1305 0.10.1` |
| Randomness | OS CSPRNG | `getrandom 0.2` |

No cryptographic primitive is implemented in PixlGuard; only standard constructions are composed with explicit domain separation and authenticated associated data.

### 1.1 Canonical associated-data encoding

`encode_aad(domain, parts)`:

```text
u64_be(len(domain)) || domain || u64_be(len(parts)) ||
for each part: u64_be(len(part)) || part
```

The encoding is unambiguous and is **not** a cryptographic construction by itself.

### 1.2 Domain strings

```text
Vault key wrap:     "pixlguard/vault-key/v1"
Root state record:  "pixlguard/root-state/v1"
Directory node:     "pixlguard/dir-node/v1"
File header:        "pixlguard/file-header/v1"
File chunk:         "pixlguard/file-chunk/v1"

HKDF info labels:
  state key:        "pixlguard/v1/state-key"
  directory key:    "pixlguard/v1/directory-key"
  file root key:    "pixlguard/v1/file-root-key"
  per-file key:     "pixlguard/v1/file"
  file header key:  "pixlguard/v1/file-header"
  file chunk key:   "pixlguard/v1/file-chunks"
```

## 2. Directory layout

```text
<Vault>/
├── vault.pxl                 JSON public config + wrapped master key
├── state/
│   └── root.pxr              sealed RootState (the single commit point)
├── nodes/
│   └── <physical-id>.pxd     sealed directory node records
├── objects/
│   └── <file-id>.pxf         encrypted streaming file objects
├── .lock                     empty advisory lock file (.lock is excluded from backups)
└── .tmp/                     temporary files, ignored by readers; may be cleaned on demand
```

All object file names are random identifiers unrelated to plaintext names. The plaintext directory hierarchy is stored only inside sealed records; physical storage is flat.

## 3. Vault configuration — `vault.pxl`

UTF-8 JSON, maximum 64 KiB. Example field names:

```json
{
  "format": "pixlguard-vault",
  "version": 1,
  "vault_id": "<32 hex>",
  "created_at_ms": 1798483200000,
  "suite": "xchacha20poly1305",
  "kdf": {
    "algorithm": "argon2id",
    "salt": "<base64, 32 bytes>",
    "m_cost_kib": 65536,
    "t_cost": 3,
    "p_cost": 4
  },
  "wrapped_master_key": {
    "nonce": "<base64, 24 bytes>",
    "ciphertext": "<base64, 48 bytes = 32-byte master key || 16-byte tag>"
  }
}
```

Rules:

- `format` must equal `pixlguard-vault`; `version` other than 1 → `UNSUPPORTED_VERSION` (if parseable).
- `suite` must be `xchacha20poly1305`.
- Salt is 32 random bytes on write; accepted decoded length is 16–64 bytes.
- Argon2id parameter bounds enforced on read and write:
  - `m_cost_kib`: 19,456 … 262,144 (19 MiB … 256 MiB)
  - `t_cost`: 2 … 10
  - `p_cost`: 1 … 8
- New vaults always use the default 65,536 KiB / 3 / 4. Tests use the minimum valid bounds.
- Wrapped-key nonce is 24 random bytes; ciphertext must be exactly 48 bytes.

### 3.1 Key-wrap AAD

```text
encode_aad("pixlguard/vault-key/v1", [
  "pixlguard-vault",              // UTF-8
  u16(1),                          // format version
  "xchacha20poly1305",            // UTF-8
  vault_id (ASCII bytes),
  "argon2id",
  salt (raw bytes),
  u32(m_cost_kib), u32(t_cost), u32(p_cost)
])
```

The KEK is `Argon2id(password, salt, m_cost_kib, t_cost, p_cost, 32)`. `wrapped_master_key.ciphertext = XChaCha20-Poly1305(KEK, nonce, master_key, aad)`.

Because parameters are bound by AAD, modifying KDF parameters causes unwrap authentication failure. An unwrap authentication failure is reported as `INVALID_PASSWORD`; this cannot distinguish a wrong password from a damaged key envelope without introducing a verification oracle.

### 3.2 Master key and subkeys

- `master_key`: 32 random bytes, unique per vault.
- Subkeys via HKDF-SHA256 with `salt = vault_id.as_bytes()`:
  - `state_key = HKDF(master_key, salt, "pixlguard/v1/state-key")`
  - `node_key = HKDF(master_key, salt, "pixlguard/v1/directory-key")`
  - `file_root_key = HKDF(master_key, salt, "pixlguard/v1/file-root-key")`

### 3.3 Password change

Password change:

1. Verifies the current password by unwrapping the stored envelope and constant-memory comparing with the session's master key.
2. Generates a new 32-byte salt and new wrapped-key nonce.
3. Re-wraps the **same** master key under the new KEK with fresh KDF parameters (defaults).
4. Writes `vault.pxl` via temp file + flush + atomic replace.

File objects, directory nodes, and root state are untouched. If the replace fails, the old config remains valid. The old password stops working after success; no plaintext password is stored.

## 4. Sealed metadata records (`root.pxr`, `.pxd`)

```text
offset size  field
0      4     magic "PXMD"
4      2     format version (u16 = 1)
6      1     suite (0x01)
7      1     flags (0x00)
8      24    nonce (random)
32     N     ciphertext || 16-byte Poly1305 tag (N = plaintext JSON size)
```

Decoded plaintext must not exceed 32 MiB. JSON payloads are parsed with bounded structural validation.

### 4.1 AAD

Root state:

```text
encode_aad("pixlguard/root-state/v1", [u16(1), u8(1), vault_id])
```

Directory node (physical object ID):

```text
encode_aad("pixlguard/dir-node/v1", [u16(1), u8(1), vault_id, physical_object_id])
```

Nonces are random 24-byte values for every written metadata record. Metadata keys are unique per vault and records are few writes per commit; 192-bit random nonces avoid collision concerns.

### 4.2 `RootState` JSON

```json
{
  "generation": 7,
  "root_dir_id": "<stable logical root ID>",
  "root_object_id": "<physical node object ID of committed root>",
  "created_at_ms": 1798483200000,
  "updated_at_ms": 1798483500000
}
```

- `root_dir_id` is the logical root folder ID and **never changes**.
- `root_object_id` points to the physical root node in `nodes/`.
- `generation` increments by one per commit and is client-visible metadata (not a trusted anti-rollback counter; see threat model).

### 4.3 `DirNode` JSON

```json
{
  "id": "<logical directory ID>",
  "entries": [
    {
      "id": "<file object ID or stable logical folder ID>",
      "object_id": "<physical .pxd object ID; present only for folders>",
      "name": "Report.txt",
      "kind": "file",
      "size": 12345,
      "created_at_ms": 1798483200000,
      "modified_at_ms": 1798483500000
    }
  ]
}
```

- `kind`: `"file"` or `"folder"`.
- For files: `id` is the file object ID (matches `objects/<id>.pxf`), `size` is plaintext bytes, `object_id` absent.
- For folders: `id` is a stable logical directory ID, `size` is 0, `object_id` names the physical node record currently holding the folder's contents.
- Decoded node validation:
  - `id` is a valid 32-hex ID and must equal the logical ID through which the node was reached.
  - At most 100,000 entries per directory.
  - Unique IDs and unique case-folded names (`to_lowercase`) within the directory.
  - Portable name rules (see §4.4).
  - Folder entries must have `size == 0` and a valid `object_id`; file entries must not have `object_id`.

Tree-level validation while loading: every referenced folder node exists, each logical folder has at most one parent, root has no parent, all nodes are reachable from root, no cycles, depth ≤ 128, nodes ≤ 500,000. Any failure aborts unlock with `VAULT_CORRUPT`.

### 4.4 Portable entry names

PixlGuard uses one cross-platform namespace so exports are usable everywhere:

- UTF-8, 1–255 bytes, not `.` or `..`.
- No control characters `< 0x20` or `0x7f`.
- Forbidden: `/ \ < > : " | ? *`.
- Cannot end with `.` or space.
- Windows reserved base names are rejected: `CON`, `PRN`, `AUX`, `NUL`, `COM1..COM9`, `LPT1..LPT9` (base is before the first dot, trimmed of trailing spaces/dots).
- Uniqueness is case-insensitive on the Unicode lowercase form.
- Imports sanitize foreign names (forbidden/control characters → `_`, trim trailing dots/spaces, handle reserved names, truncate safely). User-entered create/rename names are rejected with a clear error instead of silently modified.
- Duplicate names are resolved by `"name (2).ext"` (files preserve the final extension; folders append `" (2)"`), staying within 255 bytes.

## 5. Copy-on-write commit algorithm

The committed state is the tuple `(RootState, reachable physical nodes, reachable file objects)`. Old physical node objects are never mutated.

For a metadata mutation (create/rename/delete/move/import/commit streamed file):

1. Clone the in-memory tree and apply entry changes to the overlay. Remove overwritten/deleted folder subtrees from the overlay, collecting their file IDs and physical node IDs for post-commit deletion.
2. Validate overlay (single rooted tree, all folder references present, names/IDs unique).
3. Compute the set of dirty logical directories = changed directories and all their ancestors up to the root.
4. Sort dirty directories by depth descending. For each:
   - Build its new `DirNode` with `id` = unchanged logical ID and entries where child folder `object_id` values are updated to the freshly allocated physical IDs of already-rewritten dirty children.
   - Allocate a fresh random physical object ID not used as any logical ID/current physical ID/new physical ID.
   - Encode/seal the record with AAD bound to the new physical ID and write `nodes/<new-physical-id>.pxd` atomically via `.tmp/`.
5. Build `RootState` with `generation + 1`, unchanged logical `root_dir_id`, `root_object_id` = new physical root object ID, `updated_at_ms = now`. Seal and atomically replace `state/root.pxr`.
6. If any step before root replacement fails, delete newly written node files and return error; the previous committed root still references only old objects.
7. After root replacement succeeds, switch in-memory state to the committed tree, then best-effort delete old physical node objects of dirty dirs and removed file objects/node IDs.

External readers should consider a vault committed only when `state/root.pxr` parses/authenticates.

### 5.1 Interrupted operations and orphans

- Import objects/nodes written before a commit that never happened are unreachable **orphans**.
- Old objects whose post-commit deletion failed are also orphans.
- Orphan objects are never referenced by the committed tree. `IntegrityReport` counts well-formed unreferenced `.pxd`/`.pxf` files and they do **not** make the vault unhealthy.
- Explicit cleanup (`cleanup_orphans`) first loads/validates the entire committed tree; if that fails it refuses to delete anything. It then deletes reachable-unreferenced valid-ID `.pxd`/`.pxf` files and everything inside `.tmp/`. Unknown files and all reachable objects are left alone.

## 6. Encrypted file object format (`.pxf`)

A file object is immutable once committed and is referenced by its random file ID.

```text
object = object_header (68 bytes) || chunk_0 || chunk_1 || ... || chunk_{n-1}
```

### 6.1 Per-file key schedule

```text
file_id        = 32 ASCII hex chars (file object identifier)
file_key       = HKDF-SHA256(file_root_key, salt = file_id.as_bytes(), info = "pixlguard/v1/file")
header_key     = HKDF-SHA256(file_key,     salt = file_id.as_bytes(), info = "pixlguard/v1/file-header")
chunk_key      = HKDF-SHA256(file_key,     salt = file_id.as_bytes(), info = "pixlguard/v1/file-chunks")
```

All files have unique random 128-bit IDs, so per-file keys are unique with overwhelming probability. Header and chunk keys are independent.

### 6.2 Header

```text
prefix:
  magic        6 bytes   "PXLGF1"
  suite        1 byte    0x01
  flags        1 byte    0x00
  nonce       24 bytes   all zero
  sealed      36 bytes   XChaCha20-Poly1305(header_key, nonce=0, header_payload, header_aad)

header_payload (20 bytes):
  chunk_size      u32   1,048,576 (1 MiB); other values are rejected
  plaintext_size  u64
  chunk_count     u64   = ceil(plaintext_size / chunk_size); 0 for empty files
```

Header AAD:

```text
encode_aad("pixlguard/file-header/v1", [
  u16(1), u8(1), vault_id, file_id
])
```

The header nonce is zero because `header_key` is unique per file and used exactly once for the header. Header fields are authenticated; changing any header byte fails either prefix validation or AEAD authentication.

### 6.3 Chunks

- Chunks are stored consecutively with **no length prefix**.
- For `i < chunk_count - 1`, plaintext length is `chunk_size` (1 MiB); ciphertext length is `plaintext_len + 16`.
- The final chunk plaintext length is `plaintext_size - (chunk_count - 1) * chunk_size` (1 … chunk_size); ciphertext length = +16.
- `chunk_count == 0` for empty files; object is exactly the 68-byte header.
- Chunk nonce for index `i`:

```text
16 zero bytes || u64_be(i)
```

`chunk_key` is unique per file and `i` is unique per chunk, so nonces never repeat.

Chunk AAD:

```text
encode_aad("pixlguard/file-chunk/v1", [
  u16(1), u8(1), vault_id, file_id,
  u64(chunk_index),
  u64(chunk_count),
  u32(chunk_size),
  u64(plaintext_size),
  u64(chunk_plaintext_len)
])
```

### 6.4 Decryption and integrity checks

A reader must:

1. Validate prefix magic/suite/flags and decrypt/validate the header.
2. Read exactly `chunk_count` chunks with computed lengths.
3. Authenticate each chunk with AAD above before exposing its plaintext.
4. Read one additional byte: it must be EOF. Trailing data → corrupt.
5. Confirm total plaintext length equals `plaintext_size`.

Detected attacks:

- Modified header or header field → header AEAD failure.
- Modified chunk → chunk AEAD failure.
- Reordered chunks → chunk index in AAD/nonce mismatch.
- Removed chunk → next index mismatch or truncation.
- Duplicated chunk → index/nonce/AAD mismatch.
- Truncated or appended data → short read or trailing-data error.
- Chunk/file swapped from another file or vault → different per-file key and AAD.
- Directory metadata size mismatch → integrity verifier reports `MetadataMismatch`.

The format does not pad to hide plaintext length; approximate file size and count of objects are visible to someone who can observe the vault directory.

### 6.5 Object size

```text
encrypted_size = 68 + plaintext_size + chunk_count * 16
```

No plaintext, file names, or MIME types appear in any object header.

## 7. Streaming semantics and memory

- Encryption holds at most one 1 MiB plaintext chunk buffer (zeroized after use) plus I/O buffers (256 KiB default on path operations).
- Decryption holds at most one verified 1 MiB plaintext buffer (zeroized on drop), plus I/O buffers.
- Whole files are never loaded into RAM.
- Large files are tested with multi-chunk content; each chunk is independently authenticated, and all chunks are bound to the same header parameters.

## 8. Versioning and compatibility

- `vault.pxl.version`, metadata record version, and file header version are `1`.
- Unknown format version in config → `UNSUPPORTED_VERSION`.
- Unknown metadata magic/version/flags/suite → `VAULT_CORRUPT` or `UNSUPPORTED_VERSION` as appropriate.
- Unknown file prefix/suite/flags → `VAULT_CORRUPT`.
- KDF/cipher suite identifiers are stored so v2 can introduce new suites without ambiguity.
- A committed format fixture and tests guard against accidental breaking changes.

## 9. On-disk visible metadata (not hidden by this format)

An observer of the vault directory can see: file system modification times, total number/size of `.pxd`/`.pxf` files, approximate plaintext sizes (ciphertext lengths), commit frequency, and access patterns. The vault configuration exposes KDF salt/parameters, vault ID, and creation timestamp. The format does **not** hide that a vault exists or how large it is.

## 10. Test coverage map

- Crypto: roundtrips, tamper detection, nonce uniqueness, KDF bounds, HKDF separation, wrap/unwrap with wrong KEK/AAD, redacted Debug, canonical AAD.
- File engine: size formula, boundary sizes, multi-chunk roundtrips, header/payload tamper at many offsets, reorder, remove, duplicate, truncate, append, wrong vault/file ID/key, growing/shrinking source, cancellation, progress, empty/large files, plaintext absence.
- Metadata: encrypted node/root roundtrips, AAD binding to physical ID/vault, no plaintext names in ciphertext, name validation/sanitization/unique names.
- Vault integration: lifecycle, wrong passwords, duplicate create, busy locks, storage confidentiality scan, imports/exports (files/folders), conflict policies, no silent overwrite, streaming imports/exports, tamper detection in all layers, orphan handling/cleanup, cancellation cleanup, auto-lock, multiple vaults, password change, folder move/search, export staging cleanup, format fixture compatibility.
