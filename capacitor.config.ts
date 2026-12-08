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
}

export default config
