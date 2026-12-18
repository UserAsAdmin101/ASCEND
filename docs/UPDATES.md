# Updates

The Android app updates itself, with no computer in the loop and no paid
service. This document is the whole system: the one-time setup, what a release
does, what the app decides on a phone, and what has not been tested yet.

**THE SIGNING KEY IS THE APP'S IDENTITY. Keep an offline copy of
`ascend-release.jks` and both passwords, and never create a second one.**
Android only installs an update over the existing app when both are signed with
the same key. A different key means an uninstall, which **deletes every record
in the app**. Losing the key is the same as losing the ability to update: the
only way back is an uninstall, and the data comes back only from an encrypted
backup.

## Two tiers

| Tier | What changed | How it arrives | What the user does |
| --- | --- | --- | --- |
| **A. Web bundle** | anything in `src/`, styles, assets | a zip of `dist/`, downloaded in the background, applied on the next cold start | nothing (a toast says it is ready) |
| **B. Full APK** | a plugin, a permission, the Capacitor version | an APK downloaded and handed to Android's installer | one confirmation in the system dialog |

Almost every change is tier A. A release only needs tier B when the native shell
changes; `minNativeVersionCode` in the release file says so, and the app then
refuses the web bundle and offers the APK instead.

When a check finds a new full APK, ASCEND shows an in-app notice with **Download update** and **Later**. Later hides that release's notice; the package remains available in Settings → Updates. If the user enables **Android update notifications** there and grants permission, ASCEND also posts one notification per eligible release. Tapping it opens Updates. This uses the same startup and foreground check, not push or background polling. Neither notice downloads the APK without an explicit tap.

## Where the files live

The release artifacts live in **this repository**, in its own Releases. The
repository is public, so its release assets are readable without a login, and
the workflow publishes with the token every run already has — there is no second
repository and no personal access token to create. A separate public releases
repository is still possible (set the `RELEASES_REPO` variable and a
`RELEASES_TOKEN` secret) if the source should ever go private again.

Why public: an update check that needs a login cannot read a private
repository, and a token inside an APK is not a secret. The artifacts are the
built app, not the source. Do **not** put them on the Vercel deployment: the site
is behind the login gate (docs/DEPLOYMENT.md) and the app cannot fetch through it.

The address the app reads is the GitHub "latest release" shortcut:

    https://github.com/UserAsAdmin101/ASCEND/releases/latest/download/latest.json

`pnpm android:web` compiles this address into the APK as the default
(`scripts/release-url.mjs`), so a new install checks for updates with no URL to
paste. `VITE_UPDATE_MANIFEST_URL` still replaces it at build time, and
Settings → Updates on the phone replaces it for that one install. GitHub serves
the file without a login, follows the redirect to the asset, and gives the
newest non-prerelease release.

## One-time setup

1. **Nothing to create for the artifacts.** Releases go into this repository,
   and the public source is what makes them readable. For a separate releases
   repository instead, create it empty and set the two values named in step 5.

2. **Create the release keystore** on a trusted machine, outside the repository:

       keytool -genkeypair -v -keystore ascend-release.jks -alias ascend \
         -keytype RSA -keysize 4096 -validity 10000

   Keep the file and the passwords offline, in two places. `docs/ANDROID.md` has
   the `android/keystore.properties` format for building locally.

3. **Add repository secrets** (source repository → Settings → Secrets and
   variables → Actions → Secrets):

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | `base64 -w0 ascend-release.jks` |
   | `ANDROID_STORE_PASSWORD` | the keystore password |
   | `ANDROID_KEY_ALIAS` | `ascend` |
   | `ANDROID_KEY_PASSWORD` | the key password |
   | `UPDATE_SIGNING_KEY` | the Ed25519 signing key, base64 PKCS#8 DER (step 4). Required while `UPDATE_PUBLIC_KEY` is set: the release stops without it |
   | `RELEASES_TOKEN` | only for a separate releases repository: a fine-grained token with **Contents: read and write** on it |

4. **Sign the release file** (required once the public key is set). Without a signature the SHA-256 in
   the manifest is the only integrity check, and that manifest comes from the
   same server it describes. With a signature, a compromised host cannot publish
   code the app will run.

       openssl genpkey -algorithm ed25519 -out update-signing.pem
       openssl pkey -in update-signing.pem -outform DER | base64 -w0   # -> UPDATE_SIGNING_KEY
       openssl pkey -in update-signing.pem -pubout -outform DER | tail -c 32 | xxd -p -c 64

   The last line prints 64 hex characters: the public key. Put it in a repository
   **variable** `UPDATE_PUBLIC_KEY`. Release builds compile it into the app
   (`__UPDATE_PUBLIC_KEY__` in `vite.config.ts`), and from then on every manifest
   must be signed or it is refused.

   This key is checked in JavaScript and is **not** the updater plugin's own
   `publicKey` setting in `capacitor.config.ts`; leave that one unset, or the
   plugin will expect RSA-signed checksums nothing else produces. Chrome and
   Android WebView can verify Ed25519 only from version 113. If Settings →
   Updates says the signature is `unsupported`, update Android System WebView or
   build without the key — do not treat it as a pass.

   This repository has the key: created 2026-12-14, public key
   `57588bf31c30edf839368bbef4afc7f1b25b0282bf8786aac9ceb717b40ba36e`,
   private key kept outside the repository at
   `~/.ascend-keys/update-signing-2026-12-14.pem` on the owner's machine. Copy
   it to two offline places. The workflow now stops if the secret is missing, so
   an unsigned release cannot be published by accident.

   Keep `update-signing.pem` as carefully as the keystore: without it, unsigned
   releases can still ship only by building an APK with the key removed, which
   is a new release of the app.

5. **Add repository variables** (same screen, Variables):

   | Variable | Value |
   | --- | --- |
   | `RELEASES_REPO` | optional: `you/ascend-releases`; unset means this repository |
   | `UPDATE_PUBLIC_KEY` | the 64 hex characters from step 4 |
   | `RELEASE_NOTES` | optional: one line per note, shown in Settings → Updates |

To check the pipeline without publishing anything, open **Actions → Release →
Run workflow**. The `dry_run` input is on by default: it runs the same checks,
builds the same zip, APK and `latest.json`, and keeps them as a run artifact
instead of creating a release.

## Publish a release

    pnpm version:bump minor      # raises package.json, versionName and versionCode together
    # edit CHANGELOG.md
    git add -A && git commit -m "0.7.0"
    git tag v0.7.0
    git push origin main --tags

The tag starts `.github/workflows/release.yml`, which runs `pnpm check`, builds
`dist/`, zips it, builds the signed release APK, writes `latest.json`, and
uploads all three files to a release in the releases repository. The workflow
refuses to start if the tag and `package.json` disagree, and refuses a release
without a keystore.

Nothing is published from a tree that does not pass `pnpm check`.

Before the upload, the workflow also opens the built APK on an Android emulator
(`scripts/android-smoke.sh`) and waits for `Current bundle loaded successfully`
in the device log. The app writes that line only after its web bundle calls
`notifyAppReady()`, so an APK that crashes on a phone, as 0.7.0 did, fails the
run before a release exists. A dry run performs the same check and keeps the
emulator screenshot with the other artifacts.

Free tier: GitHub Actions minutes are free for public repositories and capped on
private ones (2,000 minutes a month when this was written). One release is a few
minutes. The releases repository only stores files; its size limit is generous
for APKs. Check GitHub's current limits before relying on a number here.

## `latest.json`

```json
{
  "version": "0.7.0",
  "versionCode": 12,
  "schemaVersion": 5,
  "minNativeVersionCode": 10,
  "web": { "url": "https://.../ascend-web-0.7.0.zip", "sha256": "<hex>", "size": 1234567 },
  "apk": { "url": "https://.../ascend-0.7.0.apk", "sha256": "<hex>", "size": 12345678 },
  "notes": ["Mission completion animations"],
  "publishedAt": "2026-12-20T10:00:00Z",
  "signature": "<optional, 128 hex characters>"
}
```

`scripts/release-manifest.mjs` writes it. The rules the app enforces
(`src/services/update/manifest.ts`):

- every URL must be `https`, every digest a lowercase SHA-256, every version
  `x.y.z`; anything else is rejected without a download;
- `version` must be **newer** than the running app, or nothing happens;
- **`schemaVersion` lower than the database's is refused** — an update never
  downgrades data. (The existing schema guard refuses the opposite case: an old
  page opening a newer database.)
- `minNativeVersionCode` higher than the installed `versionCode` means the web
  bundle needs native code this shell does not have: the bundle is **not**
  applied and the APK is offered instead;
- when `UPDATE_PUBLIC_KEY` is compiled in, the Ed25519 signature over
  `manifestPayload()` must verify. A missing or invalid signature, or a WebView
  with no Ed25519 support, refuses the release.

## What happens on the phone

1. On start (two seconds after the first paint) and whenever the app returns to
   the foreground, the app reads `latest.json`. At most once every six hours;
   `Settings → Updates → Check now` ignores the wait.
2. The request has an 8 second timeout. Failures are silent in the app and named
   only in Settings → Updates. Nothing blocks startup.
3. Level A: `CapacitorUpdater.download()` fetches the zip with the manifest's
   SHA-256, and the native plugin rejects the file if the digest does not match.
   Then `next()` queues it, so it becomes the running bundle on the **next cold
   start** — never under someone mid-task. A toast says it is ready and offers
   "Restart now".
4. The apply is deferred if a mission timer is running or the Journal has
   unsaved text. Those would be lost by a reload.
5. On the next launch the new bundle must call `notifyAppReady()` within 15
   seconds. The app calls it only after `bootstrap()` (database open) **and** the
   shell's first render succeed. If either fails, the call is never made and the
   native layer rolls back to the previous bundle. That is the rollback path.
6. After that healthy launch, the app compares the bundle that is running with
   the one it queued. They differ only if the queued bundle rolled back, so that
   version is remembered and **not downloaded again** until a newer release
   appears. `Settings → Updates` names it, with a **Clear** button that lets the
   next check offer it again.
7. Level B: the APK is downloaded to the app cache, its SHA-256 is checked in
   the app, then Android's installer is opened through `ApkInstallerPlugin`. The
   user confirms once. The first time, Android also sends them to "install
   unknown apps" for ASCEND; the app says so before it starts.

### Permissions this adds

The app declares `REQUEST_INSTALL_PACKAGES` itself. The updater plugin's own
manifest also merges `WAKE_LOCK`, `ACCESS_NETWORK_STATE`, `RECEIVE_BOOT_COMPLETED`
and `FOREGROUND_SERVICE` into the APK; `aapt dump permissions` on the built APK
shows all of them. Nothing else is added, and no runtime permission is
requested.

### Data around a schema change

If the new bundle uses a higher `schemaVersion`, a full backup of the database
is written to the app's private data folder (`ascend-updates/`, the latest two
kept) **before** the download is queued. If a migration throws, Settings →
Updates shows those copies with a Restore button. The copies are not
password-encrypted: the app cannot ask for a password in the middle of an
automatic update, and a key stored beside the file would protect nothing.
Android keeps this folder private to the app, which is the same protection the
live database has (README).

Restoring an update snapshot replaces everything, like any restore, so take a
normal encrypted backup before using it.

## Settings → Updates

Current version and schema, the last check time, the outcome in words (up to
date, downloading, ready to restart, needs full APK, refused, skipped, failed),
the release notes, **Check now**, **Restart now**, **Install APK**, the two
switches (update automatically — on by default; Wi-Fi only — on by default), the
release address, a version that rolled back with a **Clear** button, the saved
pre-update copies, and the privacy note.

## Privacy

The update check is the **only** network request ASCEND makes. It sends no name,
no device identifier, no usage data, no cookies and no custom headers; it only
reads a public file. There is no analytics and no crash reporting.

The web/PWA build does not check for updates at all: `src/pwa/` is unchanged and
the browser keeps its service-worker prompt. `vercel.json`'s `connect-src 'self'`
therefore stays correct, because the deployment never contacts the release host.
Inside the Android app there is no service worker and no CSP header — the shell
comes from the APK itself.

## Manual checklist (on a real phone)

The emulator check in the release workflow covers step 0: the APK starts and
reports itself healthy. The rest still needs a phone; these are the steps that
turn "it builds" into "it works".

1. Install the release-signed APK (the first install must be release-signed; a
   debug-signed install cannot be updated by a release build).
2. Add some data (a mission, an expense, a Journal line).
3. Publish a release that only changes text. Open the app, wait for the toast,
   close it, open it again: the new text is there and the data is intact.
4. Publish a release with a native change and a higher `minNativeVersionCode`:
   Settings → Updates must offer the APK, not a web bundle.
5. Turn on airplane mode and open the app: it opens normally, and Settings →
   Updates says the check failed.
6. Start a mission timer, let an update download, and tap "Restart now": the app
   must refuse and keep the timer.
7. Publish a bundle with a deliberate error before `notifyAppReady()`: the next
   launch must return to the previous version within 15 seconds.
8. Publish a release whose `schemaVersion` is lower than the installed one: the
   app must refuse it and say why.

## What has been verified here, and what has not

Verified on this machine: `pnpm check` passes; `pnpm android:build` finishes with
`BUILD SUCCESSFUL`, so `ApkInstallerPlugin` compiles and registers;
`capacitor.plugins.json` lists `@capgo/capacitor-updater`; `aapt dump permissions`
on `app-debug.apk` shows `REQUEST_INSTALL_PACKAGES`; the APK's
`assets/public` contains the Updates page. The unit and integration tests in
`tests/unit/update-manifest.test.ts` and `tests/integration/update-flow.test.ts`
cover the manifest rules, signature checking, throttling, the download and queue
flow with a fake plugin, the refusals, and the boot-ready gate.

Verified on GitHub: the `Release` workflow publishes on the `v0.7.0` tag (run
48250541943, 2026-12-09). It ran `pnpm check`, built and zipped `dist/`, took the
keystore from the secrets, built the APK, wrote `latest.json`, and published the
release with `ascend-0.7.0.apk` (2,129,554 bytes), `ascend-web-0.7.0.zip`
(756,298 bytes) and `latest.json` (589 bytes). The published manifest names
version 0.7.0, `versionCode` 4, `schemaVersion` 4, and three https download
URLs. An earlier dry run kept the same three files as a run artifact, and that
APK was checked here: `apksigner verify` names the signer `CN=ASCEND` — the
keystore in the secrets, not the debug key — and the APK is `app.ascend.desktop`,
`minSdk 26`, `compileSdk 37`.

The release APK was then installed on an Android 37 emulator. This found two
faults that no desktop check could see, and both are fixed:

- the minified build dropped the classes AndroidX Startup and WorkManager look
  up by name, so the app crashed before its first screen
  (`Unable to get provider androidx.startup.InitializationProvider`,
  `NoSuchMethodException: androidx.work.impl.WorkDatabase_Impl.<init>`).
  `android/app/proguard-rules.pro` keeps them now.
- `notifyAppReady()` never arrived, because awaiting the Capacitor plugin Proxy
  called a `then` method it does not have. `src/services/update/native.ts` now
  returns plain objects instead of the Proxy, and the launch log shows
  `'notifyAppReady()' was called` with `status: "success"`.

The same launch showed the plugin posting anonymous statistics to
`https://plugin.capgo.app/stats`, which the privacy rules do not allow;
`capacitor.config.ts` sets `statsUrl: ''` and the request is gone.

Not verified here: `UPDATE_PUBLIC_KEY` is still unset, so the published manifest
carries no signature and no device has checked one. The emulator launch proves
the app opens and reports itself healthy; the installer dialog, the rollback
timer and the toast still need a real phone, and steps 1–8 above are the proof.
The debug APK is also not the file to hand out: the first install must be
release-signed.
