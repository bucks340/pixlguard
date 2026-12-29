# macOS (beta)

PixlGuard's Rust core and Flutter UI include a **macOS** target alongside Windows and Android. macOS is built and tested on **GitHub Actions macOS runners** (no Mac is required for the maintainer); the resulting build is an **unsigned / ad-hoc signed universal beta** until an Apple Developer ID certificate + notarization are configured.

## Status (0.1.17 beta)

- **Included:** native macOS runner (`apps/pixlguard_flutter/macos`), Rust core built for macOS via Cargokit (`rust_builder/macos/rust_lib_pixlguard.podspec`), universal **x86_64 + arm64** app bundle, SQLite FFI on macOS, window setup/close-to-lock via `window_manager`, native macOS traffic-light title bar, `file_selector` open/save dialogs, drag-and-drop import, encrypted vaults in user-chosen folders, cloud accounts with tokens in the **macOS Keychain** (`MainFlutterWindow.swift` native channel, `MacOsKeychainStore`), Dropbox live folder sync, encrypted `.pxbackup` and folder backups, **Touch ID quick unlock**, an **in-app updater** (Settings → Updates), and a **styled disk image installer (.dmg)** with a drag-to-Applications layout (0.1.15, kept in 0.1.16 and 0.1.17). **0.1.16** removed the four decorative corner crop marks from the macOS app UI (the paper backdrop and the DMG artwork are unchanged). **0.1.17** fixes the shared `AppDialog` keyboard layout on Android phones (compact spacing, scrollable header + body, focused-field reveal); desktop/macOS dialog spacing and typography are unchanged.
- **DMG installer (0.1.15, kept in 0.1.16/0.1.17):** `PixlGuard-0.1.17-macos-universal.dmg` opens as a Finder window with a custom PixlGuard paper/ink background, the PixlGuard app icon on the left, an **Applications** drop link on the right, a pixel arrow and drag instructions, and a themed volume icon built from the app icon. Drag **PixlGuard** onto **Applications**, eject the disk image and launch. The DMG contains the same ad-hoc signed universal `PixlGuard.app` as the ZIP. In CI, `dmgbuild` (Python `ds_store`/`mac_alias`) generates the `.DS_Store`, window bounds, icon positions, HiDPI background (`.background.tiff`) and `.VolumeIcon.icns` headlessly — no Finder AppleScript is required; `build_dmg.sh` still has a plain `hdiutil` fallback if `dmgbuild` is unavailable.
- **Touch ID quick unlock (0.1.14):** after a vault is unlocked with its password, PixlGuard can store the password in the login Keychain in an item protected by Touch ID (`SecAccessControlCreateWithFlags(.biometryCurrentSet, kSecAttrAccessibleWhenUnlockedThisDeviceOnly)`), after a confirming Touch ID check. The Unlock screen then offers **Unlock with Touch ID** and auto-prompts once when opened; **Security & integrity → Touch ID** shows status and disables it. Password changes and vault deletion delete the item. The item is invalidated when enrolled fingerprints change; because the beta app is only ad-hoc signed, replacing the app may make macOS treat it as a different app for Keychain ACLs, so Touch ID (and cloud tokens) may need re-enabling or reconnecting after an update until stable Developer ID signing is added.
- **In-app updates (0.1.14):** **Settings → Updates** checks `GET /api/updates/macos` (configured by `MACOS_UPDATE_MANIFEST` in `website/wrangler.jsonc`), downloads the official universal **ZIP** (the DMG is a manual installer asset and is not used by the updater) with progress and verifies its size + SHA-256 in Dart and again in Swift (`CryptoKit`). Swift then preflights the archive: the ZIP must be inside the app's temporary directory, extracted `PixlGuard.app` must have bundle ID `com.infinitepixelworks.pixlguard` and build number matching the manifest, and the app must live in a writable, non-translocated folder (for example `/Applications`). It unpacks with `/usr/bin/ditto` into a hidden `.pixlguard-update-*` folder next to the app, launches a detached `/bin/sh` helper that waits for PixlGuard to exit, moves the old bundle aside, moves the new bundle into place, clears `com.apple.quarantine` and reopens the app. On permission/location errors it explains the requirement and the Dart layer keeps the verified ZIP for a retry.
- **Not included on macOS (0.1.17 beta):** App Store distribution / App Sandbox, Apple Developer ID signing + notarization, a Windows-style custom caption bar (macOS keeps its native title bar).
- **Requirements:** macOS 12.0 or later (Xcode deployment target). The release app is universal: `lipo -info` on the `macos-15` workflow build reports `x86_64 arm64`, and Cargokit compiles `rust/crates/bridge` for both `x86_64-apple-darwin` and `aarch64-apple-darwin`. Touch ID requires a Mac with Touch ID; Windows Hello is Windows-only.

## Build & test with GitHub Actions (no Mac needed)

Workflow: [`.github/workflows/macos.yml`](../.github/workflows/macos.yml)

- **Triggers:** push to `main` in the private source repo (`bucks340/pixlguard-app`), or manual **workflow_dispatch**; docs/website/README-only pushes are ignored.
- **Runner:** `macos-15` (GitHub-hosted Apple silicon macOS with Xcode + CocoaPods).
- **Steps:** checkout → install Rust stable with `aarch64-apple-darwin` + `x86_64-apple-darwin` targets → `cargo test --workspace` → `flutter config --no-enable-swift-package-manager` + `flutter pub get` → `flutter analyze` + `flutter test` → `flutter build macos --release` → install `dmgbuild` in a temp venv (best effort) → `lipo -info` / `codesign -dv` inspection, `ditto` ZIP, `build_dmg.sh` (dmgbuild DMG), `hdiutil verify`, read-only DMG mount checks, SHA-256 files → upload artifact **PixlGuard-macos-unsigned**.
- **Artifacts:** the workflow produces `PixlGuard-macos-<version>-universal-unsigned.zip` and `PixlGuard-macos-<version>-universal.dmg` with `.sha256` files; they are attached to the public GitHub release as `PixlGuard-<version>-macos-universal-unsigned.zip` and `PixlGuard-<version>-macos-universal.dmg` (0.1.17: DMG 28,125,696 bytes, SHA-256 `40c4bb76eec597de6fe04882da97e76c614163e283c695cf8f6c2959bcd63bad`; ZIP 27,408,938 bytes, SHA-256 `feb2053e41f0c1be025837550d123b3469aef75c932ac529e267717656bc7668`). The run summary shows archive sizes, SHA-256s, architecture and DMG contents. The verified CI build produced an ad-hoc signed universal `PixlGuard.app` (bundle ID `com.infinitepixelworks.pixlguard`, Mach-O `x86_64 arm64`).
- **Cost:** private repos include 2,000 Actions minutes/month on the free plan; macOS runners count at 10× (about 200 macOS minutes/month — several builds).

## Installing the unsigned beta on a Mac

1. Download `PixlGuard-0.1.17-macos-universal.dmg` from the public [v0.1.17 release](https://github.com/bucks340/pixlguard/releases/tag/v0.1.17) (or download the `PixlGuard-macos-unsigned` artifact from the private workflow run), and verify its SHA-256 against `SHA256SUMS.txt`.
2. Open the disk image. Drag **PixlGuard** onto the **Applications** shortcut, then eject the PixlGuard disk image. (Alternatively download `PixlGuard-0.1.17-macos-universal-unsigned.zip`, unzip it and move `PixlGuard.app` to Applications.)
3. Because the app is only ad-hoc signed, Gatekeeper warns on first launch:
   - **Right-click → Open** and confirm **Open**, or
   - run `xattr -cr /Applications/PixlGuard.app` once in Terminal.
4. Keep `PixlGuard.app` in a folder you can write to (such as Applications) so in-app updates can replace the bundle. If the app runs from a translocated temporary location (for example straight from Downloads with quarantine), the updater refuses and asks you to move it. (Running from the DMG directly is not supported — drag it to Applications first.)
5. The app stores its library database/preferences under the app support directory (`~/Library/Application Support/com.infinitepixelworks.pixlguard/`). Vault folders stay wherever the user chooses; the app is **not sandboxed** so chosen folders remain accessible across restarts (direct-download build, not Mac App Store).
6. Uninstall by deleting the app; vault folders and app support data are not removed automatically.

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
# Optional: styled DMG locally (requires dmgbuild; falls back to hdiutil if absent)
pip3 install --user dmgbuild   # or brew install dmgbuild
bash macos/dmg/build_dmg.sh build/macos/Build/Products/Release/PixlGuard.app PixlGuard.dmg
```

Requirements: macOS 12+, Xcode with command-line tools, CocoaPods (`brew install cocoapods`), Rust via `rustup`, and Flutter 3.50.4 (stable). `flutter build macos --release` runs CocoaPods; the Rust builder compiles `rust/crates/bridge` through Cargokit inside the Xcode build phase. Swift Package Manager is disabled in CI so every Darwin plugin uses its CocoaPods podspec (Cargokit is a CocoaPods FFI plugin).

## Signing & notarization (future)

Unsigned beta builds are fine for testers but show Gatekeeper warnings, and ad-hoc signing means Keychain ACLs/Touch ID items are tied to the changing ad-hoc signature across updates. For a normal download:

1. Join the **Apple Developer Program** (~$99/year; no Mac required to enroll).
2. Create a **Developer ID Application** certificate (can be generated with OpenSSL and uploaded to the Apple Developer portal, or via Xcode on a Mac), export a `.p12`, and store it + password in GitHub Actions secrets.
3. In the workflow: set `CODE_SIGN_IDENTITY="Developer ID Application"` / `DEVELOPMENT_TEAM=...` (the tool supports `FLUTTER_XCODE_*` environment overrides), sign with hardened runtime, package/sign the DMG (or notarize the ZIP/DMG), and submit with `xcrun notarytool submit --wait` + `xcrun stapler staple`. A stable Developer ID also gives Keychain items a stable code requirement across updates.
4. Optionally re-enable App Sandbox with security-scoped bookmarks for user-chosen vault folders before any Mac App Store distribution.

## Implementation notes

| Area | Where | Notes |
|---|---|---|
| macOS runner | `apps/pixlguard_flutter/macos/` | Flutter Xcode project; `Runner/Configs/AppInfo.xcconfig` (`PRODUCT_NAME = PixlGuard`, `PRODUCT_MODULE_NAME = Runner` to keep nib/tests module resolution, bundle `com.infinitepixelworks.pixlguard`), icons rendered from `assets/brand/pixlguard-mark.svg`, `MainMenu.xib`/`Info.plist` titled PixlGuard. Entitlements: App Sandbox **off**, `network.client` on; debug adds JIT/network server. |
| Keychain cloud token store | `macos/Runner/MainFlutterWindow.swift`, `lib/core/cloud/cloud_security.dart` | Native `FlutterMethodChannel` `com.infinitepixelworks.pixlguard/cloud` (`storeSecret`/`loadSecret`/`deleteSecret`) using Security framework generic passwords, service `com.infinitepixelworks.pixlguard.cloud`. Tokens never enter SQLite. Read failures return `null` (reconnect), write/delete failures raise `CloudSecretException`. |
| Touch ID quick unlock | `MainFlutterWindow.swift`, `lib/core/security/biometric_service.dart` | Native `FlutterMethodChannel` `com.infinitepixelworks.pixlguard/biometric` (`status`/`isEnrolled`/`enable`/`unlock`/`disable`/`offerDismissed`/`dismissOffer`). Uses `LAContext` + `LocalAuthentication` for availability/prompts and Security-framework generic passwords (service `com.infinitepixelworks.pixlguard.biometric`) with `.biometryCurrentSet` access control; unlock uses `kSecUseAuthenticationContext` with `LAContext.localizedReason`. Dismissed offers live in `UserDefaults`. |
| In-app updater | `MainFlutterWindow.swift`, `lib/core/update/update_service.dart`, `lib/features/settings/settings_screen.dart` | Native `FlutterMethodChannel` `com.infinitepixelworks.pixlguard/update` (`installMacOsUpdate`). Dart verifies the ZIP size + SHA-256 first, then Swift re-verifies with `CryptoKit`, checks zip path under `NSTemporaryDirectory`, extracts with `ditto`, validates bundle ID + `CFBundleVersion`, and launches a detached `/bin/sh` swap helper. After success Dart locks vaults and quits so the helper can replace the app and reopen it. Manifest endpoint `GET /api/updates/macos` (`MACOS_UPDATE_MANIFEST`, `zip_url`). |
| Desktop crop marks (0.1.16) | `lib/core/widgets/app_page.dart`, `lib/features/welcome/welcome_screen.dart`, `test/backdrop_layout_test.dart` | `CropMarks` are not rendered when `Platform.isWindows || Platform.isMacOS`; Android keeps them on wide layouts. The full-bleed `PaperBackdrop` is unchanged; the DMG background artwork is unchanged. |
| Dialog keyboard layout (0.1.17) | `lib/core/widgets/app_dialog.dart`, `test/dialog_keyboard_test.dart` | On compact phone viewports the shared dialog uses compact spacing/type and scrolls its header + body above pinned actions; when the keyboard opens or focus moves it centers the focused field in the scroll area (`Scrollable.ensureVisible`). Does not change desktop dialog spacing; no Rust/vault/updater changes. |
| DMG installer | `macos/dmg/build_dmg.sh`, `macos/dmg/dmgbuild_settings.py`, `macos/dmg/background.png` + `background@2x.png`, `.github/workflows/macos.yml` | `build_dmg.sh` builds a volume icon from `AppIcon.appiconset` with `iconutil`, then prefers `dmgbuild` with window bounds 660×420, icon positions `{170,200}`/`{490,200}`, background artwork, `Applications -> /Applications` symlink, custom volume icon, compressed UDZO format. If `dmgbuild` is unavailable it falls back to `hdiutil` + best-effort Finder AppleScript. CI installs `dmgbuild` in a temp venv, verifies with `hdiutil verify`, mounts read-only and asserts `PixlGuard.app`, `Applications`, background artwork (`.background.*`) and checks `.DS_Store`/`.VolumeIcon.icns`. The DMG is a manual installer only; the updater manifest still points to the ZIP. |
| Browser launch | `cloud_security.dart` | `Process.start('open', [url])` on macOS. |
| Rust core | `rust_builder/macos/rust_lib_pixlguard.podspec`, `rust_builder/cargokit/build_pod.sh` | Cargokit builds `rust/crates/bridge` for Xcode `ARCHS` (both Apple targets) into a static lib, which the pod target force-loads into `rust_lib_pixlguard.framework`; `flutter_rust_bridge` opens `rust_lib_pixlguard.framework/rust_lib_pixlguard` from the app bundle. The podspec resolves its real plugin directory first (CocoaPods loads plugins through `macos/Flutter/ephemeral/.symlinks/plugins/...`) before walking four levels up to the repo-root `rust/crates/bridge`; `build_pod.sh` accepts an absolute manifest path. |
| SQLite | `lib/data/database/app_database.dart` | `sqflite_common_ffi` initialised on Windows, macOS and Linux. |
| Window lifecycle | `lib/main.dart`, `lib/app/pixlguard_app.dart` | On Windows and macOS: `window_manager` initialise, 1280×820 default size, 900×620 minimum, centre, show, `setPreventClose(true)` after DB open, `WindowListener` close/minimise handling (lock vaults on close/minimise). macOS keeps its native title bar; Windows hides it for the seamless custom caption overlay. |
| File pickers / drag-drop | `lib/data/platform/platform_file_service.dart` | `file_selector_macos` + `desktop_drop` macOS implementations are included by CocoaPods automatically; `getApplicationDocumentsDirectory()/PixlGuard` is the default vault parent. |
| Transitions | `lib/core/theme/app_theme.dart` | `TargetPlatform.macOS` uses `PaperPageTransitionsBuilder` like Windows/Android. |
| Conflicts / sync-folder notices | `lib/features/vaults/unlock_screen.dart`, `vault_details_screen.dart` | Desktop conflict-copy scan enabled on macOS too. Desktop vault details order: Password 02, Touch ID/Windows Hello 03, synced-folder check 04, Cloud sync 05, Integrity 06. |
| Missing `.tmp` folder fix | `rust/crates/vault/src/fs_ops.rs`, `streaming.rs` | Existing vaults copied or synced between machines may lack the empty `.tmp` directory; imports now create it before writing temp objects (found when the committed golden fixture ran in a fresh CI checkout). |

## Verification status

- **0.1.17 (CI):** `.github/workflows/macos.yml` built the release on `macos-15` successfully in run **52537404944** (commit `a1c2d7b`): Rust workspace tests passed (52), `flutter analyze` clean, 93 Flutter tests passed (including the 4 new real-font phone dialog keyboard regression tests), `flutter build macos --release` produced `PixlGuard.app` (bundle `com.infinitepixelworks.pixlguard`, `lipo -info`: **x86_64 arm64** universal, ad-hoc signed, `TeamIdentifier=not set`). The workflow built and verified `PixlGuard-macos-0.1.17-universal.dmg` (28,125,696 bytes, SHA-256 `40c4bb76eec597de6fe04882da97e76c614163e283c695cf8f6c2959bcd63bad`) and `PixlGuard-macos-0.1.17-universal-unsigned.zip` (27,408,938 bytes, SHA-256 `feb2053e41f0c1be025837550d123b3469aef75c932ac529e267717656bc7668`); the DMG layout/assets/checks are unchanged from 0.1.15 (`.DS_Store`, `.background.tiff`, `.VolumeIcon.icns` present). See `docs/verification.md` §30.
- **Local (Windows):** `flutter analyze` clean and the full 93-test Flutter suite passed (4 new dialog keyboard tests at phone/landscape/large-text sizes; backdrop tests assert no `CropMarks` on Windows/macOS hosts); `cargo test --workspace` passes 52 tests; website `npm test` passes 18 tests. Windows release/APK rebuilt at 0.1.17+21; the Android 15 emulator release-APK run exercised the delete-vault dialog with the keyboard shown; the final 0.1.17 setup was installed over the real installed 0.1.16 (single 0.1.17 uninstall entry, shortcuts updated, payload matches the portable ZIP).
- **Not yet verified:** opening the DMG in Finder on a physical Mac (CI verified the image and its hidden layout/background/icon files via a read-only mount), Touch ID prompts, Keychain ACL behavior, Gatekeeper click-through, or the in-app update swap/relaunch on a physical Mac (the maintainer has no Mac). Windows Hello prompt behavior on a Windows device with PIN/biometrics configured is also not exercised by the maintainer.
- **Not yet supported:** signed/notarized macOS release and App Store sandbox.
