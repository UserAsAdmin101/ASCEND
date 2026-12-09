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
  return CapacitorUpdater as unknown as UpdaterBridge
}

/** The installed shell's own version, which is what `minNativeVersionCode` is compared with. */
export async function loadAppIdentity(): Promise<{ version: string; versionCode: number } | null> {
  if (!isNativeApp()) return null
  const { App } = await import('@capacitor/app')
  const info = await App.getInfo()
  const code = Number.parseInt(info.build ?? '', 10)
  return { version: info.version || __APP_VERSION__, versionCode: Number.isFinite(code) ? code : 0 }
}

export interface ApkInstallerPlugin {
  install(options: { path: string }): Promise<void>
}

/** The small in-app plugin in `android/app/src/main/java/app/ascend/desktop/ApkInstallerPlugin.java`. */
export async function loadApkInstaller(): Promise<ApkInstallerPlugin | null> {
  if (!isNativeApp()) return null
  const { registerPlugin } = await import('@capacitor/core')
  return registerPlugin<ApkInstallerPlugin>('ApkInstaller')
}
