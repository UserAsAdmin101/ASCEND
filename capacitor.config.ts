import type { CapacitorConfig } from '@capacitor/cli'

/**
 * The Android app is the same Vite build, served from https://localhost inside
 * the app's own WebView. It does not load the Vercel deployment, so the site's
 * access gate plays no part: the app is private because only people with the
 * APK can install it, and the data stays in this device's IndexedDB.
 */
const config: CapacitorConfig = {
  appId: 'app.ascend.desktop',
  appName: 'ASCEND',
  webDir: 'dist',
  android: {
    // Matches the deployed build: no cleartext, no mixed content.
    allowMixedContent: false,
    backgroundColor: '#181611',
  },
  plugins: {
    // Tier A only: every decision (when to check, what is allowed) is made in
    // src/services/update, so no Capgo account or cloud is involved. Rollback is
    // native: if notifyAppReady() is not called within this window, the previous
    // bundle is restored (docs/UPDATES.md).
    CapacitorUpdater: {
      autoUpdate: 'off',
      appReadyTimeout: 15000,
      // The plugin would otherwise post anonymous usage statistics to
      // https://plugin.capgo.app/stats. ASCEND's only network call is its own
      // update check (README), so the endpoint is emptied.
      statsUrl: '',
    },
  },
}

export default config
