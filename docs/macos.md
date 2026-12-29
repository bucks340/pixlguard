# macOS (beta)

PixlGuard's Rust core and Flutter UI include a **macOS** target alongside Windows and Android. macOS is built and tested on **GitHub Actions macOS runners** (no Mac is required for the maintainer); the resulting build is an **unsigned / ad-hoc signed universal beta** until an Apple Developer ID certificate + notarization are configured.

## Status (0.1.13 beta)

- **Included:** native macOS runner (`apps/pixlguard_flutter/macos`), Rust core built for macOS via Cargokit (`rust_builder/macos/rust_lib_pixlguard.podspec`), universal **x86_64 + arm64** app bundle, SQLite FFI on macOS, window setup/close-to-lock via `window_manager`, native macOS traffic-light title bar, `file_selector` open/save dialogs, drag-and-drop import, encrypted vaults in user-chosen folders, cloud accounts with tokens in the **macOS Keychain** (`MainFlutterWindow.swift` native channel, `MacOsKeychainStore`), Dropbox live folder sync, encrypted `.pxbackup` and folder backups.
- **Not included on macOS (0.1.13 beta):** in-app updates (Settings → Updates card is Android/Windows only; download new builds manually), Touch ID / biometric unlock (Android only), Windows-style custom caption bar (macOS keeps its native title bar), App Store distribution / App Sandbox, Apple Developer ID signing + notarization.
- **Requirements:** macOS 12.0 or later (Xcode deployment target). The release app is universal: `lipo -info` on the `macos-15` workflow build reports `x86_64 arm64`, and Cargokit compiles `rust/crates/bridge` for both `x86_64-apple-darwin` and `aarch64-apple-darwin`.

## Build & test with GitHub Actions (no Mac needed)

Workflow: [`.github/workflows/macos.yml`](../.github/workflows/macos.yml)

- **Triggers:** push to `main` in the private source repo (`bucks340/pixlguard-app`), or manual **workflow_dispatch**.
- **Runner:** `macos-15` (GitHub-hosted Apple silicon macOS with Xcode + CocoaPods).
- **Steps:** checkout → install Rust stable with `aarch64-apple-darwin` + `x86_64-apple-darwin` targets → `cargo test --workspace` → `flutter config --no-enable-swift-package-manager` + `flutter pub get` → `flutter analyze` + `flutter test` → `flutter build macos --release` → `lipo -info` / `codesign -dv` inspection, `ditto` ZIP + SHA-256 → upload artifact **PixlGuard-macos-unsigned**.
- **Artifact name:** the workflow ZIP is `PixlGuard-macos-<version>-universal-unsigned.zip` (e.g. `PixlGuard-macos-0.1.13-universal-unsigned.zip`) with a `.sha256` file; it is attached to the public GitHub release as `PixlGuard-<version>-macos-universal-unsigned.zip` (e.g. `PixlGuard-0.1.13-macos-universal-unsigned.zip`, 27,259,059 bytes, SHA-256 `afd008f8b568c14b35a2d89b77d38db3337db88c415de3bc8b355fc1324319f1`). The run summary shows archive size, SHA-256 and architecture. The verified CI build produced an ad-hoc signed universal `PixlGuard.app` (bundle ID `com.infinitepixelworks.pixlguard`, Mach-O `x86_64 arm64`).
- **Cost:** private repos include 2,000 Actions minutes/month on the free plan; macOS runners count at 10× (about 200 macOS minutes/month — several builds).

## Installing the unsigned beta on a Mac

1. Download `PixlGuard-0.1.13-macos-universal-unsigned.zip` from the public [v0.1.13 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.13) (or download the `PixlGuard-macos-unsigned` artifact from the private workflow run), and verify its SHA-256 against `SHA256SUMS.txt`.
2. Unzip it and move `PixlGuard.app` to Applications.
3. Because it is only ad-hoc signed, Gatekeeper warns on first launch:
   - **Right-click → Open** and confirm **Open**, or
   - run `xattr -cr /Applications/PixlGuard.app` once in Terminal.
4. The app stores its library database/preferences under the app support directory (`~/Library/Application Support/com.infinitepixelworks.pixlguard/`). Vault folders stay wherever the user chooses; the app is **not sandboxed** so chosen folders remain accessible across restarts (direct-download build, not Mac App Store).
5. Uninstall by deleting the app; vault folders and app support data are not removed automatically.

## Building locally on a Mac

```bash
# Rust targets (once)
rustup target add aarch64-apple-darwin x86_64-apple-darwin
# Flutter deps + checks
cd apps/pixlguard_flutter
flutter config --no-enable-swift-package-manager
flutter pub get
flutter analyze
flutter test
# Rust tests
cd ../../rust && cargo test --workspace && cd -
# macOS release .app (universal)
flutter build macos --release
open build/macos/Build/Products/Release/PixlGuard.app
```

Requirements: macOS 12+, Xcode with command-line tools, CocoaPods (`brew install cocoapods`), Rust via `rustup`, and Flutter 3.50.4 (stable). `flutter build macos --release` runs CocoaPods; the Rust builder compiles `rust/crates/bridge` through Cargokit inside the Xcode build phase. Swift Package Manager is disabled in CI so every Darwin plugin uses its CocoaPods podspec (Cargokit is a CocoaPods FFI plugin).

## Signing & notarization (future)

Unsigned beta builds are fine for testers but show Gatekeeper warnings. For a normal download:

1. Join the **Apple Developer Program** (~$99/year; no Mac required to enroll).
2. Create a **Developer ID Application** certificate (can be generated with OpenSSL and uploaded to the Apple Developer portal, or via Xcode on a Mac), export a `.p12`, and store it + password in GitHub Actions secrets.
3. In the workflow: set `CODE_SIGN_IDENTITY="Developer ID Application"` / `DEVELOPMENT_TEAM=...` (the tool supports `FLUTTER_XCODE_*` environment overrides), sign with hardened runtime, package a DMG/ZIP, and submit with `xcrun notarytool submit --wait` + `xcrun stapler staple`.
4. Optionally re-enable App Sandbox with security-scoped bookmarks for user-chosen vault folders before any Mac App Store distribution.

## Implementation notes

| Area | Where | Notes |
|---|---|---|
| macOS runner | `apps/pixlguard_flutter/macos/` | Flutter Xcode project; `Runner/Configs/AppInfo.xcconfig` (`PRODUCT_NAME = PixlGuard`, `PRODUCT_MODULE_NAME = Runner` to keep nib/tests module resolution, bundle `com.infinitepixelworks.pixlguard`), icons rendered from `assets/brand/pixlguard-mark.svg`, `MainMenu.xib`/`Info.plist` titled PixlGuard. Entitlements: App Sandbox **off**, `network.client` on; debug adds JIT/network server. |
| Keychain token store | `macos/Runner/MainFlutterWindow.swift`, `lib/core/cloud/cloud_security.dart` | Native `FlutterMethodChannel` `com.infinitepixelworks.pixlguard/cloud` (`storeSecret`/`loadSecret`/`deleteSecret`) using Security framework generic passwords, service `com.infinitepixelworks.pixlguard.cloud`. Tokens never enter SQLite. Read failures return `null` (reconnect), write/delete failures raise `CloudSecretException`. |
| Browser launch | `cloud_security.dart` | `Process.start('open', [url])` on macOS. |
| Rust core | `rust_builder/macos/rust_lib_pixlguard.podspec`, `rust_builder/cargokit/build_pod.sh` | Cargokit builds `rust/crates/bridge` for Xcode `ARCHS` (both Apple targets) into a static lib, which the pod target force-loads into `rust_lib_pixlguard.framework`; `flutter_rust_bridge` opens `rust_lib_pixlguard.framework/rust_lib_pixlguard` from the app bundle. The podspec resolves its real plugin directory first (CocoaPods loads plugins through `macos/Flutter/ephemeral/.symlinks/plugins/...`) before walking four levels up to the repo-root `rust/crates/bridge`; `build_pod.sh` accepts an absolute manifest path. |
| SQLite | `lib/data/database/app_database.dart` | `sqflite_common_ffi` initialised on Windows, macOS and Linux. |
| Window lifecycle | `lib/main.dart`, `lib/app/pixlguard_app.dart` | On Windows and macOS: `window_manager` initialise, 1280×820 default size, 900×620 minimum, centre, show, `setPreventClose(true)` after DB open, `WindowListener` close/minimise handling (lock vaults on close/minimise). macOS keeps its native title bar; Windows hides it for the seamless custom caption overlay. |
| File pickers / drag-drop | `lib/data/platform/platform_file_service.dart` | `file_selector_macos` + `desktop_drop` macOS implementations are included by CocoaPods automatically; `getApplicationDocumentsDirectory()/PixlGuard` is the default vault parent. |
| Transitions | `lib/core/theme/app_theme.dart` | `TargetPlatform.macOS` uses `PaperPageTransitionsBuilder` like Windows/Android. |
| Conflicts / sync-folder notices | `lib/features/vaults/unlock_screen.dart`, `vault_details_screen.dart` | Desktop conflict-copy scan enabled on macOS too. |
| Missing `.tmp` folder fix | `rust/crates/vault/src/fs_ops.rs`, `streaming.rs` | Existing vaults copied or synced between machines may lack the empty `.tmp` directory; imports now create it before writing temp objects (found when the committed golden fixture ran in a fresh CI checkout). |
| Updates | — | No macOS in-app updater yet; Settings → Updates card stays hidden on macOS. The Worker currently publishes Android/Windows manifests only. |

## Verification status

- **0.1.13 (CI):** `.github/workflows/macos.yml` built the release on `macos-15` successfully in run **52516415008** (commit `b750e2e`): Rust workspace tests passed, `flutter analyze` clean, 76 Flutter tests passed, `flutter build macos --release` produced `PixlGuard.app` (bundle `com.infinitepixelworks.pixlguard`, `lipo -info`: **x86_64 arm64** universal, ad-hoc signed, `TeamIdentifier=not set`), and the workflow published `PixlGuard-macos-unsigned` (`PixlGuard-macos-0.1.13-universal-unsigned.zip`, 27,259,059 bytes, SHA-256 `afd008f8b568c14b35a2d89b77d38db3337db88c415de3bc8b355fc1324319f1`). See `docs/verification.md` §26.
- **Local (Windows):** `flutter analyze` clean and the full 76-test Flutter suite passed (including `MacOsKeychainStore` channel round-trip + failure-path tests and macOS page-transition coverage); `cargo test --workspace` passes 52 tests with the fixture `.tmp` directory removed, matching a fresh CI checkout.
- **Not yet verified:** runtime UI and actual launch/click-through on a physical Mac (or a launched CI GUI smoke test) — only compilation, linking, ad-hoc signing, bundle inspection and automated tests are executed in CI.
- **Not yet supported:** signed/notarized macOS release, in-app macOS update, Touch ID, App Store sandbox, Linux/iOS.
