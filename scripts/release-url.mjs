/**
 * The public release feed (`latest.json`) the Android app reads to update itself
 * (docs/UPDATES.md). It is the GitHub "latest release" shortcut of the public
 * repository: no login, no token, and it always points at the newest release.
 *
 * `scripts/build-web-android.mjs` compiles it into the APK as the default, so a
 * fresh install checks for updates with no URL to paste. Setting
 * `VITE_UPDATE_MANIFEST_URL` still wins, and Settings → Updates can override it
 * on the device.
 */
export const DEFAULT_MANIFEST_URL = 'https://github.com/UserAsAdmin101/ASCEND/releases/latest/download/latest.json'

/** The address to compile in: the given env value if it is set, else the default. */
export function manifestUrl(env = process.env) {
  return (env.VITE_UPDATE_MANIFEST_URL ?? '').trim() || DEFAULT_MANIFEST_URL
}
