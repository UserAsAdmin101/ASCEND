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

/**
 * What the Android back button should do. The drawer is not a history entry, so
 * without this the button would leave the app while the menu was still open.
 */
export function backAction(state: { menuOpen: boolean; canGoBack: boolean }): 'close-menu' | 'go-back' | 'exit' {
  if (state.menuOpen) return 'close-menu'
  return state.canGoBack ? 'go-back' : 'exit'
}
