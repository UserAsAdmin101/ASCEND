import { isNativeApp } from '../../lib/platform'

/**
 * The native side of the updater, behind one interface so the service can be
 * tested with a fake. Every import here is dynamic: the web build never loads
 * the updater plugin, and `pnpm typecheck` does not need the plugin's globals.
 */

export interface UpdaterBridge {
  current(): Promise<{ bundle: { id: string; version: string }; native: string }>
  download(options: { url: string; version: string; checksum?: string }): Promise<{ id: string; version: string }>
  next(options: { id: string }): Promise<{ id: string; version: string }>
  set(options: { id: string }): Promise<void>
  notifyAppReady(): Promise<unknown>
  reset(options?: { toLastSuccessful?: boolean }): Promise<void>
}

export async function loadUpdater(): Promise<UpdaterBridge | null> {
  if (!isNativeApp()) return null
  const { CapacitorUpdater } = await import('@capgo/capacitor-updater')
  // Capacitor plugins come back as a Proxy that answers every property with a
  // function. Returning that proxy from an async function makes `await` treat it
  // as a thenable and call a "then" method the plugin does not have
  // ("CapacitorUpdater.then() is not implemented on android"). A plain object of
  // closures has no `then`, and it also keeps the surface the service uses small.
  return {
    current: () => CapacitorUpdater.current(),
    download: (options) => CapacitorUpdater.download(options),
    next: (options) => CapacitorUpdater.next(options),
    set: (options) => CapacitorUpdater.set(options),
    notifyAppReady: () => CapacitorUpdater.notifyAppReady(),
    reset: (options) => CapacitorUpdater.reset(options),
  }
}

/** The installed shell's own version, which is what `minNativeVersionCode` is compared with. */
export async function loadAppIdentity(): Promise<{ version: string; versionCode: number } | null> {
  if (!isNativeApp()) return null
  const { App } = await import('@capacitor/app')
  const info = await App.getInfo()
  const code = Number.parseInt(info.build ?? '', 10)
  return { version: info.version || __APP_VERSION__, versionCode: Number.isFinite(code) ? code : 0 }
}

/**
 * A plain `GET` that runs in native code, not in the WebView. The page is served
 * from `https://localhost`, so a fetch to github.com is cross-origin, and GitHub
 * sends no `Access-Control-Allow-Origin` header: the WebView rejects it with
 * "Failed to fetch" before the app sees an answer. A native request has no such
 * rule. `CapacitorHttp` ships inside `@capacitor/core`; nothing new is added.
 */
export interface HttpBridge {
  get(options: {
    url: string
    responseType: 'text'
    connectTimeout?: number
    readTimeout?: number
  }): Promise<{ status: number; data: unknown }>
}

export async function loadHttp(): Promise<HttpBridge | null> {
  if (!isNativeApp()) return null
  const { CapacitorHttp } = await import('@capacitor/core')
  return { get: (options) => CapacitorHttp.get(options) }
}

export interface ApkInstallerPlugin {
  install(options: { path: string }): Promise<void>
}

/** The small in-app plugin in `android/app/src/main/java/app/ascend/desktop/ApkInstallerPlugin.java`. */
export async function loadApkInstaller(): Promise<ApkInstallerPlugin | null> {
  if (!isNativeApp()) return null
  const { registerPlugin } = await import('@capacitor/core')
  const plugin = registerPlugin<ApkInstallerPlugin>('ApkInstaller')
  // Same reason as loadUpdater: never hand the plugin Proxy to `await`.
  return { install: (options) => plugin.install(options) }
}
