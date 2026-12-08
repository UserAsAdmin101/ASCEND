/**
 * Plan task A26. The Android app is the same Vite build, so the only thing the
 * code needs to know is whether it is running inside the Capacitor WebView.
 * Capacitor injects this global at start-up; reading it keeps `@capacitor/core`
 * out of the web bundle and out of the Node tests.
 */
interface CapacitorBridge {
  isNativePlatform?: () => boolean
}

export function isNativeApp(): boolean {
  return (globalThis as { Capacitor?: CapacitorBridge }).Capacitor?.isNativePlatform?.() === true
}

export function platformVerb(): 'Save' | 'Download' {
  return isNativeApp() ? 'Save' : 'Download'
}
