# The Android app

ASCEND also ships as a sideloaded Android app. It is the same build as the web
app, packaged with [Capacitor](https://capacitorjs.com): the APK contains the
`dist/` output and runs it in the device's own WebView, from `https://localhost`.
Nothing is fetched from the Vercel deployment, so the deployment's login gate
plays no part. Access is "whoever has the APK", and the data stays in that
phone's IndexedDB.

- `capacitor.config.ts` — app id, name, `webDir: 'dist'`
- `android/` — the native project (committed; build output is ignored)
- `src/lib/platform.ts` — `isNativeApp()`, the only platform branch in the app
- `src/services/backup/nativeExport.ts` — the share-sheet export
- `scripts/generate-android-icons.mjs` — launcher, adaptive icon and splashes

## What the app does differently from the browser

|                | Web                       | Android app                                                                 |
| -------------- | ------------------------- | --------------------------------------------------------------------------- |
| Service worker | registered, update prompt | **not registered and not shipped**: `pnpm android:web` builds `dist/` without `sw.js`, and the Android build deletes any copy `cap sync` left from an older build. The APK ships the shell, so a new version is a new install |
| Backup export | browser download | written to the app cache, handed to the **share sheet** (Files, Drive, …), and only counted when the target is named |
| Backup import  | file picker               | file picker, same code                                                      |
| Back button    | browser history           | hardware/gesture back closes the menu drawer, then goes back in the router, then exits the app |
| Deletion       | clearing site data        | uninstalling the app deletes its data; keep a backup                        |

### When a backup counts

Android's share sheet tells the plugin which app received the file, rejects when the sheet is dismissed, and reports neither when the app went to the background mid-share. So a backup is recorded only after a browser download or a share that named its target. A dismissed sheet, or one ASCEND cannot confirm, records nothing: the Backup page says which happened, deletes the cache copy, and offers "I saved the file" for the unconfirmed case. A restore is refused while its encrypted safety copy has not been confirmed as leaving the app — otherwise restoring could destroy the only copy of the data.

Both installs keep their **own** database. Moving data between the phone and a
computer is the encrypted backup: Settings → Backup and restore → Save, then
restore it on the other device.

## What to install to build the APK

This machine now has what it needs: JDK 21 at
`C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot`, Android Studio's SDK at
`%LOCALAPPDATA%\Android\Sdk`, and Gradle 9.8.2 through the wrapper. The SDK did
not ship `platforms` or `build-tools`; Android Gradle Plugin fetched them on the
first build, because `licenses/android-sdk-license` was already accepted.

For a machine starting from nothing, Android Studio is the shortest path
because it brings the SDK manager, an emulator and a JDK 21 together.

1. **JDK 21** (required by Capacitor 9 / AGP 8). Android Studio bundles JBR 21;
   standalone, run `winget install --id Microsoft.OpenJDK.21` and set `JAVA_HOME`
   to that install.
2. **Android SDK** — either `winget install --id Google.AndroidStudio` and use its
   SDK Manager, or the command-line tools, then:

       sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"
       sdkmanager --licenses

   The project's `android/variables.gradle` asks for `compileSdk 37`,
   `targetSdk 37`, `minSdk 26` (Android 8). Gradle itself is not installed
   separately: `android/gradlew.bat` downloads the wrapper's version.

3. Point the build at the SDK — either `ANDROID_HOME`, or a file
   `android/local.properties` containing:

       sdk.dir=C\:\\Users\\<you>\\AppData\\Local\\Android\\Sdk

   Forward slashes work too and are harder to get wrong in a shell
   (`sdk.dir=C:/Users/<you>/AppData/Local/Android/Sdk`). Single backslashes are
   read as escapes and end up as `C:Users<you>AppData…`, which fails with
   `IOException: The filename, directory name, or volume label syntax is
   incorrect`.

## Build and install

    pnpm install
    pnpm android:sync      # pnpm android:web + cap sync android
    pnpm android:build     # ... + gradlew assembleDebug
    adb install -r android/app/build/outputs/apk/debug/app-debug.apk

`pnpm android:web` is the web build with `BUILD_TARGET=android`: it skips the
service worker and stops if a worker file still lands in `dist/`. A service
worker inside the APK has nothing to fetch — the shell is already on the phone —
and its cache would sit between the native update and the page.

### From a fresh shell

Two machine-level pieces have to be in place once per machine, or Gradle stops
before it compiles anything:

    # Git Bash. Already set as a user variable on this machine.
    export JAVA_HOME="/c/Program Files/Microsoft/jdk-21.0.13.103-hotspot"

    # Git Bash once: android/local.properties is gitignored. cygpath -m gives the
    # forward-slash form this file needs.
    printf 'sdk.dir=%s\n' "$(cygpath -m "$LOCALAPPDATA")/Android/Sdk" > android/local.properties

A new PowerShell or Git Bash window inherits `JAVA_HOME` from the user
environment, so with the one-time `setx JAVA_HOME "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"`
(or Settings → System → Advanced → Environment Variables) `pnpm android:build`
runs without any prefix. `java` itself is not on `PATH`; only Gradle needs
`JAVA_HOME`. `pnpm android:open` opens the project in Android Studio instead,
where you can pick a device and press Run.

Use Git Bash or cmd for these commands. A default PowerShell execution policy
refuses `pnpm.ps1` ("running scripts is disabled on this system"); either allow
local scripts for your user (`Set-ExecutionPolicy -Scope CurrentUser
RemoteSigned`) or call `pnpm.cmd`.

`pnpm android:build` runs the wrapper through `scripts/build-android.mjs`: a
package script cannot `cd android && gradlew.bat` portably, because cmd does not
search the current directory for commands here and sh cannot run a `.bat`. Any web change needs `pnpm android:sync` (or
Android Studio's Run, which syncs) before it appears in the app.

The debug APK is signed with this machine's debug key and installs on any device
with "Install unknown apps" allowed. That is all a personal sideload needs.

## Release APK for other people

A release APK needs your own keystore. Create it once, outside the repository,
and keep it with its passwords: an app signed with a different key cannot update
an installed one, so losing it means everyone has to uninstall first.

    keytool -genkeypair -v -keystore ascend-release.jks -alias ascend \
      -keyalg RSA -keysize 4096 -validity 10000

Then `android/keystore.properties`, which is gitignored and must never be
committed:

    storeFile=ascend-release.jks
    storePassword=…
    keyAlias=ascend
    keyPassword=…

`storeFile` resolves against `android/`, so put the `.jks` there (also ignored by
`*.jks`) or give an absolute path. With that file present,
`android/app/build.gradle` wires it as `signingConfigs.release` and
`buildTypes.release` uses it; without it, debug builds still work and the release
command stops before Gradle instead of leaving an unsigned APK that looks done:

    pnpm android:release     # build + sync + assembleRelease

The result is `android/app/build/outputs/apk/release/app-release.apk`, signed and
installable on any phone. Send it however you like (Drive, WhatsApp); the
recipient allows "Install unknown apps" for the app they open it with.

## Bump the version before every hand-out

Android refuses to install an APK whose `versionCode` is not higher than the
installed one (`INSTALL_FAILED_VERSION_DOWNGRADE`), and `versionName` is what
people see in the app info screen. Both live in `android/app/build.gradle`:

- `versionCode` — a whole number. **+1 for every APK you hand out**, including a
  rebuild that only changes the web bundle.
- `versionName` — keep it in step with `version` in `package.json`, which is what
  the web build, `__APP_VERSION__` and every backup file (`appVersion`) use.

Raising only `versionName` is not enough; only `versionCode` decides whether an
install is an upgrade.

Do not edit the two files by hand — one command raises all three numbers and
refuses to move backwards:

    pnpm version:bump patch     # 0.6.0 -> 0.6.1
    pnpm version:bump minor     # 0.6.0 -> 0.7.0
    pnpm version:bump 0.7.2     # explicit

It bumps `versionCode` by one and sets `versionName` and `package.json`'s
`version` to the same value, reporting any drift it had to correct. Commit what
it wrote before building.

`android/keystore.properties` is checked at configure time: if it exists but
`storeFile`, `storePassword`, `keyAlias` or `keyPassword` is missing or blank, the
build stops with that key named instead of failing inside signing.

## Before the first install

- The application id is `app.ascend.desktop` (in `capacitor.config.ts` and
  `android/app/build.gradle`). Change it before you install if you mind the name;
  afterwards it is the app's identity and cannot change without a reinstall.
- App version: `android/app/build.gradle` sets `versionName "0.6.0"` and
  `versionCode 1`. See "Bump the version before every hand-out" above.
- `android:allowBackup` is `false`, so Google's own backup never lifts the
  database off the device. ASCEND's encrypted backup is the way to move it.

## What was verified, and what was not

The debug APK builds here: `./gradlew assembleDebug` finishes in about three
minutes after the first download, and `aapt dump badging` confirms
`app.ascend.desktop`, version 0.6.0 (code 1), `minSdk 26`, `targetSdk 37`, the
adaptive launcher icon, and the current web bundle inside `assets/public`
(including the share hand-off messages). `apksigner` confirms it is signed with
the local Android Debug key, which is what a sideload needs.

The back-button decision is a pure function (`backAction` in
`src/lib/platform.ts`: drawer open → close it, otherwise history, otherwise
exit), covered by unit tests; the listener that feeds it is native-only.

Release signing is wired but unexercised: no keystore exists in this repository.
What was checked is that the module still builds without
`android/keystore.properties`, that a placeholder one is read and used (Gradle
reaches signing and stops at the missing keystore file), and that
`pnpm android:release` refuses to start without that file.

It has **not been launched**: no phone and no emulator were attached. The share
sheet, the hardware back button, the launch splash and the on-device reminder
are still unobserved, so `pnpm android:build` succeeding is not evidence that
they behave — only that the app is packaged correctly.
