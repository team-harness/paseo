# Android

## App variants and EAS profiles

`APP_VARIANT` and `PASEO_ANDROID_NIGHTLY` drive variants in `packages/app/app.config.js`:

| Variant       | App name      | Package ID              | Firebase config secret         |
| ------------- | ------------- | ----------------------- | ------------------------------ |
| `production`  | Paseo         | `com.teamharness.paseo` | `GOOGLE_SERVICES_FILE_PROD`    |
| `development` | Paseo Debug   | `sh.paseo.debug`        | `GOOGLE_SERVICES_FILE_DEBUG`   |
| `nightly`     | Paseo Nightly | `sh.paseo.nightly`      | `GOOGLE_SERVICES_FILE_NIGHTLY` |

Set `PASEO_ANDROID_NIGHTLY=1` (as the `nightly-apk` EAS profile does) for the side-by-side Nightly build.

EAS profiles in `packages/app/eas.json`: `development`, `production`, `production-apk`, `nightly-apk`, and `nightly-ios`.

## Version codes

`packages/app/native-release-version.js` is the single source of truth for native and F-Droid version-code math. Do not re-derive these numbers elsewhere.

- Base formula: `major * 1_000_000 + minor * 1_000 + patch` (ignores prerelease metadata on Android).
- iOS reserves 1,000 slots per version (`versionCode * 1_000 + slot`): beta `N` uses `N`, stable uses `999`. Minor `999` is reserved for iOS Nightly (`0.999.0`).
- Nightly builds (`X.Y.Z-nightly.YYYYMMDD.N`, `1 <= N <= 99`) use `YYYYMMDDNN` on both platforms.
- Do not re-enable EAS remote version counters or Android `autoIncrement`; F-Droid needs build numbers in the repo.

## Local toolchain and emulator loopback

Pin `android-sdk 21.0` in `.tool-versions`, not `latest`. The mise plugin's `latest` resolved to an ancient `1.0` bundle whose `sdkmanager` predates `emulator`.

The Android emulator does not share host loopback (`localhost` is the emulator itself). Point both Metro and the daemon at `10.0.2.2`, or use `adb reverse`:

```bash
REACT_NATIVE_PACKAGER_HOSTNAME=10.0.2.2 \
  EXPO_PUBLIC_LOCAL_DAEMON=10.0.2.2:$PASEO_SERVICE_DAEMON_PORT \
  npm run android
```

Alternative: run `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:$PASEO_SERVICE_DAEMON_PORT tcp:$PASEO_SERVICE_DAEMON_PORT`, then pass `localhost`. Remember `EXPO_PUBLIC_LOCAL_DAEMON` is inlined at Metro bundle time (`npx expo start -c` on change).

## Local release APK

Build a signed production APK from the current checkout without starting an emulator or touching the
Paseo daemon:

```bash
npm run build:android-apk
```

The command uses the macOS system proxy when one is enabled, installs the pinned Java, Android SDK,
NDK, CMake, platform, and build-tools versions, and writes the APK plus its SHA-256 file to
`artifacts/android/`. The toolchain stays under the mise Android SDK, Gradle keeps its dependency and
build caches under `~/.gradle`, and an existing `~/.cache/paseo/android-maven` mirror is preferred over
remote Maven repositories. Before Gradle runs, the build verifies that Metro resolves `jsonc-parser`
through its complete ESM dependency graph; its UMD entry produces an incomplete Android release
bundle. After one connected build has resolved the current dependency set, verify that it can rebuild
without downloads:

```bash
npm run build:android-apk -- --offline
```

Changing Expo, React Native, Gradle plugins, Android tool versions, or native npm dependencies can
require a connected build again. Clearing the SDK, Gradle, or Maven caches also forces downloads.

The first run creates a release keystore and credentials under `packages/app/.secrets/`; keep that
directory private and back it up. Every later build must use the same keystore or Android will reject
an in-place upgrade.

The default command fingerprints the resolved Expo prebuild config, prebuild tool versions, Android
autolinking results, referenced config assets, custom config plugins, and installed React Native
package versions. It reuses `packages/app/android` when that fingerprint matches, while still
rebuilding JavaScript workspace dependencies. A fingerprint change, missing cache metadata, or an
incomplete generated project runs `expo prebuild --clean`, applies release signing, and records the
new fingerprint only after generation succeeds. Ordinary TypeScript and server changes do not
invalidate the native project.

For an emergency retry after only adding a missing dependency to the local cache, bypass the
fingerprint check and preserve the generated native project:

```bash
npm run build:android-apk -- --offline --reuse-native-project
```

Use this only after confirming `packages/app/android` matches the current app config and native
dependencies. It is a forced override; scheduled releases use the default automatic cache check.

The artifact filename gets a `-dirty` suffix when Git reports local changes. A release build may
ignore unrelated untracked files after you inspect `git status --short` and confirm none of them are
app source, configuration, dependencies, or other build inputs:

```bash
npm run build:android-apk -- --offline --ignore-untracked
```

This option never ignores modifications to tracked files. Do not use it when an untracked file can
affect the APK; commit the input or build from a clean checkout instead.

Prerelease package versions use the numeric native app version returned by
`native-release-version.js`: for example, `0.3.0-beta.2` produces Android `versionName` `0.3.0` and
`versionCode` `3000`. The full package version remains in the release filename. The build command
checks all three values before it reports success.

The scheduled release uploads the APK and verifies its public OSS URL through the bucket CNAME
`openweb.bzy.ai` before deleting the local release APK, checksum sidecar, and Gradle APK output.
Aliyun OSS rejects APK downloads through its default bucket endpoint. The cleanup keeps the release
keystore, Android SDK, Gradle/Maven caches, generated native project, and its fingerprint metadata so
the next build does not repeat downloads or clean prebuild without a native input change.

`mise install` only lays down the command-line tools. Install the rest and create an emulator. On Apple Silicon:

```bash
sdkmanager --licenses
sdkmanager "platform-tools" "emulator" "platforms;android-35" "build-tools;35.0.0" \
           "system-images;android-35;google_apis;arm64-v8a"
avdmanager create avd -n paseo -k "system-images;android-35;google_apis;arm64-v8a" -d pixel_7
emulator @paseo     # start it; leave running
```

On an Intel Mac, use the `x86_64` system image:

```bash
sdkmanager --licenses
sdkmanager "platform-tools" "emulator" "platforms;android-35" "build-tools;35.0.0" \
           "system-images;android-35;google_apis;x86_64"
avdmanager create avd -n paseo -k "system-images;android-35;google_apis;x86_64" -d pixel_7
emulator @paseo     # start it; leave running
```

Gradle auto-fetches the platform/build-tools it needs once licenses are accepted, so adjust `android-35` only if it asks for a different level.

## Dogfood APKs and diagnostics

`npm run build:apk` writes `artifacts/paseo-dogfood-universal.apk`; `npm run build:apk:arm64` writes `artifacts/paseo-dogfood-arm64.apk`. Both enable `PASEO_WATCHDOG_BUILD=1` and the React profiling renderer while keeping package ID `com.teamharness.paseo`.

- Collect logs from Files → Downloads → **Paseo diagnostics** (eight rotating `.jsonl` files, ~5 MiB each). Reinstall can orphan older files.
- `android.frame.metrics` uses native `monoMs`; JS events use `jsMonoMs`. Convert using `workspace.switch.press` (`monoMs = jsMonoMs - clockJsMonoMs + clockMonoMs`).
- A heartbeat overdue by more than 500 ms (250 ms interval) logs a stall gap; it bounds unresponsive time rather than naming a blocked stack. `recorder.dropped` means the queue overflowed, so missing events do not prove inactivity.
- Set `PASEO_REACT_PROFILING=0` to disable React commit timings. System trace markers (`perfetto`) require `PASEO_PROFILE_BUILD=1` and do not write Downloads files.

## Native runtime traps

- **Scroll view (`modules/paseo-scroll`):** See [chat-timeline.md](chat-timeline.md) for the timeline corrections. Register the module before React Native core through its Expo config plugin because prebuilt `react-android` ignores Java patches inside `node_modules`.
- **View preallocation (`src/view-preallocation`):** Prevents [react-native#60018](https://github.com/facebook/react-native/issues/60018) by keeping plain `View`s out of the queue. Three things bypass it: view transitions (flag off), `useTraitHiddenOnAndroid`/`enableViewCulling` (both off), and toggling `display: "contents"` on a non-plain component. On React Native upgrades, break on `PreAllocateViewMountItem.execute` and verify `fabricComponentName` is never `RCTView`. Delete once upgraded past [react-native#60019](https://github.com/facebook/react-native/pull/60019).
- **React version lockstep:** Keep `react` and `react-dom` pinned to the exact React version embedded by `react-native-renderer` in the installed `react-native` release. A newer patch can build cleanly and crash on Android startup with `Incompatible React versions`.

## F-Droid source-only builds

`expo prebuild` edits `packages/app/package.json` in place under F-Droid mode, and `--clean` does not undo it. Always build in a disposable clone (`git clone --local --no-hardlinks`), and pass `PASEO_FDROID_BUILD=1` to **install, prebuild, and Gradle**:

```bash
BUILD_DIR="$(mktemp -d)" && git clone --local --no-hardlinks . "$BUILD_DIR" && cd "$BUILD_DIR"
PASEO_FDROID_BUILD=1 npm ci
npm run build:app-deps
cd packages/app
PASEO_FDROID_BUILD=1 APP_VARIANT=production npx expo prebuild --platform android --clean --non-interactive
cd android
PASEO_FDROID_BUILD=1 ./gradlew assembleRelease --no-daemon --max-workers=1 -Dorg.gradle.parallel=false
```

- Keep the Gradle run serial and daemon-free; parallel workers exhaust memory when compiling all Expo modules from source.
- Pass `-PreactNativeArchitectures=<abi>` (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`) for single-ABI builds. The version code becomes `baseVersionCode * 10 + abiSuffix` (`1..4`); F-Droid metadata uses four `VercodeOperation` blocks (`10 * %c + 1` through `4`).
- Keep excluded npm packages (camera, Firebase, dev-client) installed; the F-Droid profile strips only their Android native modules and config plugins.
- Keep `resourceClass: "large"` on EAS `production-apk`; default workers OOM-kill Hermes with exit code 137.

### F-Droid store metadata

F-Droid reads `fastlane/metadata/android/<locale>/` at the repo root (`en` becomes `en-US`). Google Play shares those screenshot symlinks; see [Store screenshots](release.md#store-screenshots).

`npm run fdroid:changelogs` (wired into the npm `version` lifecycle) writes four ABI-coded entries per stable release and aborts if `CHANGELOG.md` lacks the version heading. It must run before tagging because fdroidserver reads metadata from the tag commit. Beta releases are a no-op.

See [release.md](release.md) for EAS store submissions and [release.md#nightly](release.md#nightly) for Android Nightly.
