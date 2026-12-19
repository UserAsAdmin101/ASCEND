import type { AscendDB } from '../../database/db'
import { db as defaultDb } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'
import { getSetting, setSetting } from '../../database/settings'
import { isNativeApp } from '../../lib/platform'
import { TIMER_KEY } from '../missionActions'
import { toast } from '../../stores/toasts'
import { isJournalUnsaved } from './busy'
import { maybePostApkNotification } from './apkNotifications'
import { sameDigest, sha256HexOfBase64 } from './checksum'
import {
  SEMVER,
  compareVersions,
  configuredPublicKey,
  parseManifest,
  planUpdate,
  verifyManifest,
  type RunningApp,
  type UpdateManifest,
} from './manifest'
import { loadApkInstaller, loadAppIdentity, loadHttp, loadUpdater, type UpdaterBridge } from './native'
import { writePreMigrationSnapshot } from './snapshot'

/**
 * The automatic update system, tier A (docs/UPDATES.md).
 *
 * Flow: check `latest.json` when the app starts and when it returns to the
 * foreground, at most once every six hours. If a newer web bundle is allowed,
 * download it (the native plugin verifies its SHA-256 before unpacking), queue
 * it with `next()` so it applies on the following cold start, and say so in a
 * toast with an optional "Restart now". A failure is silent everywhere except
 * Settings → Updates: an update is never a reason the app will not open.
 */

export const UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000
export const FETCH_TIMEOUT_MS = 8000
/** A stored check time further in the future than this is treated as a broken clock. */
const CLOCK_SKEW_MS = 24 * 60 * 60 * 1000

export const UPDATE_KEYS = {
  url: 'updateManifestUrl',
  auto: 'updateAutoCheck',
  wifiOnly: 'updateWifiOnly',
  lastCheckedAt: 'updateLastCheckedAt',
  lastResult: 'updateLastResult',
  ready: 'updateReady',
  apk: 'updateApkAvailable',
  hideBanner: 'updateHideApkBanner',
  apkPromptDismissed: 'updateApkPromptDismissedVersionCode',
  skipped: 'updateSkippedVersion',
} as const

export interface PendingBundle {
  id: string
  version: string
  notes: string[]
  schemaVersion: number
  downloadedAt: string
}

/**
 * A version that was installed and then rolled back, because the app never said
 * the new bundle was healthy. Remembered so it is not downloaded on every
 * launch; a newer release, or the button in Settings, clears it.
 */
export interface SkippedVersion {
  version: string
  at: string
}

export interface AvailableApk {
  version: string
  versionCode: number
  notes: string[]
  url: string
  sha256: string
  size: number
}

export type UpdateOutcome =
  | { status: 'unsupported' }
  | { status: 'disabled' }
  | { status: 'no-source' }
  | { status: 'throttled'; nextAt: string }
  | { status: 'waiting-for-network' }
  | { status: 'up-to-date'; version: string }
  | { status: 'ready'; version: string }
  | { status: 'needs-apk'; version: string }
  | { status: 'refused'; version: string; reason: 'downgrade' }
  | { status: 'skipped'; version: string }
  | { status: 'failed'; message: string }

export type LastResultStatus = 'up-to-date' | 'ready' | 'needs-apk' | 'refused' | 'skipped' | 'failed'

export interface LastResult {
  at: string
  status: LastResultStatus
  version?: string
  message?: string
}

/** Only the latest verified APK check can prompt; ignore current and deferred builds. */
export function apkPromptOffer(
  apk: AvailableApk | null,
  last: LastResult | null,
  running: RunningApp | null,
  dismissedVersionCode: number | null,
): AvailableApk | null {
  if (!apk || !running || last?.status !== 'needs-apk' || last.version !== apk.version) return null
  if (!SEMVER.test(apk.version) || !SEMVER.test(running.version)) return null
  if (
    !Number.isSafeInteger(apk.versionCode) ||
    apk.versionCode <= Math.max(running.versionCode, dismissedVersionCode ?? 0)
  )
    return null
  return compareVersions(apk.version, running.version) > 0 ? apk : null
}

/** The release feed compiled into the build, if the owner set one. Empty means Settings asks for a URL. */
export function defaultManifestUrl(): string {
  const value = import.meta.env.VITE_UPDATE_MANIFEST_URL
  return typeof value === 'string' ? value.trim() : ''
}

export function shouldCheck(lastCheckedAt: string | null, now: Date, intervalMs = UPDATE_INTERVAL_MS): boolean {
  if (!lastCheckedAt) return true
  const last = Date.parse(lastCheckedAt)
  if (Number.isNaN(last)) return true
  const elapsed = now.getTime() - last
  if (elapsed < -CLOCK_SKEW_MS) return true
  return elapsed >= intervalMs
}

export function nextCheckAt(lastCheckedAt: string | null, intervalMs = UPDATE_INTERVAL_MS): string {
  const last = lastCheckedAt ? Date.parse(lastCheckedAt) : Number.NaN
  if (Number.isNaN(last)) return new Date().toISOString()
  return new Date(last + intervalMs).toISOString()
}

/**
 * `navigator.connection` is the only signal available without another plugin.
 * When it says nothing (most Android WebViews), the download is allowed: a
 * misidentified network is a wasted download, but a blocked one is no update.
 */
export function allowsDownload(network: { saveData?: boolean; type?: string } | undefined): boolean {
  if (!network) return true
  if (network.saveData) return false
  return network.type !== 'cellular'
}

/**
 * A release is skipped when it is the remembered failed version or older. A
 * value that is not a version is ignored, so a damaged setting cannot stop
 * every future update.
 */
export function shouldSkipVersion(manifestVersion: string, skipped: SkippedVersion | null): boolean {
  if (!skipped || !SEMVER.test(skipped.version)) return false
  return compareVersions(manifestVersion, skipped.version) <= 0
}

export function readConnection(): { saveData?: boolean; type?: string } | undefined {
  if (typeof navigator === 'undefined') return undefined
  return (navigator as { connection?: { saveData?: boolean; type?: string } }).connection
}

/** The answer of one request, whichever layer made it. */
export function textOfResponse(response: { status: number; data: unknown }): string {
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`The release server answered ${response.status}.`)
  }
  if (typeof response.data === 'string') return response.data
  throw new Error('The release server answered with something that is not text.')
}

/** The only network request ASCEND makes: no identifiers, no custom headers, no credentials. */
export async function fetchText(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<string> {
  // On the phone the page lives at https://localhost, so github.com is another
  // origin and GitHub sends no CORS header: a plain fetch fails with "Failed to
  // fetch" and the check never reaches the release file. Native code has no
  // origin, so the app asks it instead. The web build keeps the plain fetch.
  const http = await loadHttp()
  if (http) {
    const response = await http.get({
      url,
      responseType: 'text',
      connectTimeout: timeoutMs,
      readTimeout: timeoutMs,
    })
    return textOfResponse(response)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
      headers: {},
    })
    if (!response.ok) throw new Error(`The release server answered ${response.status}.`)
    return await response.text()
  } finally {
    clearTimeout(timer)
  }
}

/**
 * A timer that is running or Journal text that is not saved yet means "not now":
 * a web bundle swap reloads the page, which would lose both.
 */
export async function isAppBusy(database: AscendDB): Promise<boolean> {
  if (isJournalUnsaved()) return true
  const timer = (await database.settings.get(TIMER_KEY))?.value as { runningSince?: number | null } | null | undefined
  return timer?.runningSince != null
}

export interface UpdateRun {
  database?: AscendDB
  /** "Check now" in Settings ignores the six-hour wait and the automatic-update switch. */
  force?: boolean
  now?: Date
  fetcher?: (url: string, timeoutMs: number) => Promise<string>
  /** `null` on the web; tests pass a fake. */
  updater?: UpdaterBridge | null
  running?: RunningApp
  storedSchema?: number
  publicKey?: string | null
  snapshot?: (manifest: UpdateManifest) => Promise<string | null>
  notify?: (message: string, options?: Parameters<typeof toast>[1]) => void
  network?: { saveData?: boolean; type?: string }
}

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'The update check failed.'
}

async function record(database: AscendDB, result: LastResult): Promise<void> {
  await setSetting(database, UPDATE_KEYS.lastResult, result)
}

export async function runUpdateCheck(run: UpdateRun = {}): Promise<UpdateOutcome> {
  const database = run.database ?? defaultDb
  const now = run.now ?? new Date()
  const notify = run.notify ?? toast
  const updater = run.updater === undefined ? await loadUpdater() : run.updater
  if (!updater) return { status: 'unsupported' }

  const url = (await getSetting(database, UPDATE_KEYS.url, defaultManifestUrl())).trim()
  if (!url) return { status: 'no-source' }

  if (!run.force && !(await getSetting(database, UPDATE_KEYS.auto, true))) return { status: 'disabled' }

  const lastCheckedAt = await getSetting<string | null>(database, UPDATE_KEYS.lastCheckedAt, null)
  if (!run.force && !shouldCheck(lastCheckedAt, now)) {
    return { status: 'throttled', nextAt: nextCheckAt(lastCheckedAt) }
  }
  // Recorded before the request, so a server that never answers cannot make the
  // app retry on every foreground.
  await setSetting(database, UPDATE_KEYS.lastCheckedAt, now.toISOString())

  let raw: unknown
  try {
    raw = JSON.parse(await (run.fetcher ?? fetchText)(url, FETCH_TIMEOUT_MS))
  } catch (error) {
    const message = messageOf(error)
    await record(database, { at: now.toISOString(), status: 'failed', message })
    return { status: 'failed', message }
  }

  const parsed = parseManifest(raw)
  if (!parsed.ok) {
    const message = `The update file is not valid. ${parsed.errors[0] ?? ''}`.trim()
    await record(database, { at: now.toISOString(), status: 'failed', message })
    return { status: 'failed', message }
  }
  const manifest = parsed.manifest

  const publicKey = (run.publicKey ?? configuredPublicKey() ?? '').trim()
  if (publicKey) {
    const signature = await verifyManifest(manifest, publicKey)
    if (signature !== 'valid') {
      const message = `Update refused: the release signature is ${signature}, so this file was not applied.`
      await record(database, { at: now.toISOString(), status: 'failed', version: manifest.version, message })
      return { status: 'failed', message }
    }
  }

  const running = run.running ?? (await loadAppIdentity()) ?? { version: __APP_VERSION__, versionCode: 0 }

  // A version that was installed and rolled back is not downloaded again on
  // every launch. A newer release clears the memory by itself.
  const skipped = await getSetting<SkippedVersion | null>(database, UPDATE_KEYS.skipped, null)
  if (shouldSkipVersion(manifest.version, skipped) && compareVersions(manifest.version, running.version) > 0) {
    const message = `Version ${skipped!.version} did not start after an update, so it is skipped until a newer release appears. Clear it in Settings → Updates to try it again.`
    await record(database, { at: now.toISOString(), status: 'skipped', version: manifest.version, message })
    return { status: 'skipped', version: manifest.version }
  }
  if (skipped && !shouldSkipVersion(manifest.version, skipped)) await setSetting(database, UPDATE_KEYS.skipped, null)
  const storedSchema =
    run.storedSchema ?? (await getSetting<number>(database, 'schemaVersion', SCHEMA_VERSION)) ?? SCHEMA_VERSION
  const plan = planUpdate({ manifest, running, storedSchema: Math.max(storedSchema, SCHEMA_VERSION) })

  switch (plan.kind) {
    case 'up-to-date':
      // Nothing newer is on offer, so an APK remembered from an earlier check
      // (before this version was installed) must not keep its Install button.
      await setSetting(database, UPDATE_KEYS.apk, null)
      await record(database, { at: now.toISOString(), status: 'up-to-date', version: manifest.version })
      return { status: 'up-to-date', version: manifest.version }

    case 'refused':
      await record(database, {
        at: now.toISOString(),
        status: 'refused',
        version: manifest.version,
        message: `The release uses database schema ${manifest.schemaVersion}, older than this app's ${storedSchema}. A downgrade is never applied.`,
      })
      return { status: 'refused', version: manifest.version, reason: plan.reason }

    case 'apk': {
      // The web bundle would need native code this shell does not have.
      const apk: AvailableApk = {
        version: manifest.version,
        versionCode: manifest.versionCode,
        notes: manifest.notes,
        url: manifest.apk.url,
        sha256: manifest.apk.sha256,
        size: manifest.apk.size,
      }
      await setSetting(database, UPDATE_KEYS.apk, apk)
      await setSetting(database, UPDATE_KEYS.ready, null)
      const result = { at: now.toISOString(), status: 'needs-apk', version: manifest.version } as const
      await record(database, result)
      if (apkPromptOffer(apk, result, running, null)) await maybePostApkNotification(database, apk)
      return { status: 'needs-apk', version: manifest.version }
    }

    case 'web': {
      if (
        (await getSetting(database, UPDATE_KEYS.wifiOnly, true)) &&
        !allowsDownload(run.network ?? readConnection())
      ) {
        return { status: 'waiting-for-network' }
      }

      if (manifest.schemaVersion > Math.max(storedSchema, SCHEMA_VERSION)) {
        try {
          await (run.snapshot ?? ((next: UpdateManifest) => writePreMigrationSnapshot(database, next.version)))(
            manifest,
          )
        } catch {
          // The copy is a safety net, not a gate: a device that cannot write it
          // still gets the update, and the failure is named in Settings.
        }
      }

      try {
        const bundle = await updater.download({
          url: manifest.web.url,
          version: manifest.version,
          checksum: manifest.web.sha256,
        })
        await updater.next({ id: bundle.id })
        const pending: PendingBundle = {
          id: bundle.id,
          version: manifest.version,
          notes: manifest.notes,
          schemaVersion: manifest.schemaVersion,
          downloadedAt: now.toISOString(),
        }
        await setSetting(database, UPDATE_KEYS.ready, pending)
        await setSetting(database, UPDATE_KEYS.apk, null)
        await record(database, { at: now.toISOString(), status: 'ready', version: manifest.version })
        notify(`ASCEND ${manifest.version} is ready. It applies the next time you open the app.`, {
          tone: 'success',
          action: {
            label: 'Restart now',
            run: async () => {
              await applyPendingUpdate(database)
            },
          },
        })
        return { status: 'ready', version: manifest.version }
      } catch (error) {
        const message = `The download failed, so nothing was changed. ${messageOf(error)}`
        await setSetting(database, UPDATE_KEYS.ready, null)
        await record(database, { at: now.toISOString(), status: 'failed', version: manifest.version, message })
        return { status: 'failed', message }
      }
    }
  }
}

/**
 * "Restart now". `set()` reloads the app into the downloaded bundle and never
 * resolves, so nothing after it matters. A running timer or unsaved Journal text
 * means the update waits for the next cold start instead.
 */
export async function applyPendingUpdate(
  database: AscendDB = defaultDb,
  updater?: UpdaterBridge | null,
): Promise<boolean> {
  const pending = await getSetting<PendingBundle | null>(database, UPDATE_KEYS.ready, null)
  if (!pending) return false
  if (await isAppBusy(database)) {
    toast('Finish the running timer or save the Journal first. The update will apply next time you open ASCEND.')
    return false
  }
  const bridge = updater === undefined ? await loadUpdater() : updater
  if (!bridge) return false
  await bridge.set({ id: pending.id })
  return true
}

export type ApkInstallOutcome = 'started' | 'none' | 'unsupported' | 'permission' | 'failed'

export function apkInstallMessage(outcome: ApkInstallOutcome): string {
  switch (outcome) {
    case 'permission':
      return 'Allow ASCEND to install unknown apps in Android Settings, then tap Download update again.'
    case 'started':
      return 'Confirm the update in the Android installer when it opens.'
    case 'none':
      return 'This APK is no longer the update on offer. Check Settings → Updates.'
    case 'unsupported':
      return 'The APK installer is only available in the Android app.'
    case 'failed':
      return 'The update could not be installed. Nothing was changed. Try again from Settings → Updates.'
  }
}

/** Tier B: download the APK, verify its SHA-256, then hand it to Android's installer. */
export async function installApkUpdate(
  database: AscendDB = defaultDb,
  expected?: Pick<AvailableApk, 'version' | 'versionCode' | 'sha256'>,
): Promise<ApkInstallOutcome> {
  const apk = await getSetting<AvailableApk | null>(database, UPDATE_KEYS.apk, null)
  if (
    !apk ||
    (expected &&
      (apk.version !== expected.version || apk.versionCode !== expected.versionCode || apk.sha256 !== expected.sha256))
  )
    return 'none'
  const installer = await loadApkInstaller()
  if (!installer) return 'unsupported'

  const { Directory, Filesystem } = await import('@capacitor/filesystem')
  const folder = 'updates'
  const path = `${folder}/ascend-${apk.version}.apk`
  const remove = () => Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {})
  try {
    // Capacitor Filesystem's downloadFile does not create missing folders on Android,
    // even with recursive: true. The first APK download failed with ENOENT on
    // .../cache/updates/ascend-0.7.6.apk. Make the folder first; an existing folder
    // makes mkdir reject, which is fine.
    await Filesystem.mkdir({ path: folder, directory: Directory.Cache, recursive: true }).catch(() => {})
    await Filesystem.downloadFile({ url: apk.url, path, directory: Directory.Cache, recursive: true })
    const file = await Filesystem.readFile({ path, directory: Directory.Cache })
    if (typeof file.data !== 'string') throw new Error('The downloaded file could not be read.')
    const digest = await sha256HexOfBase64(file.data)
    if (!sameDigest(digest, apk.sha256)) {
      await remove()
      throw new Error('The APK failed its integrity check, so it was deleted and not installed.')
    }
    await installer.install({ path })
    return 'started'
  } catch (error) {
    await remove()
    if (/unknown apps|permission/i.test(messageOf(error))) return 'permission'
    toast(messageOf(error), { tone: 'danger' })
    return 'failed'
  }
}

/**
 * Every launch has to say so, or the native updater treats the bundle as broken
 * and rolls back to the previous one. Two stages are required: the database is
 * open (`bootstrapped`) and the shell rendered (`rendered`). A failure in either
 * therefore leaves the call unmade on purpose, which is what triggers the
 * native rollback (docs/UPDATES.md).
 */
export interface BootState {
  bootstrapped: boolean
  rendered: boolean
}

export function shouldNotifyReady(state: BootState, alreadyNotified: boolean): boolean {
  return state.bootstrapped && state.rendered && !alreadyNotified
}

const boot: BootState = { bootstrapped: false, rendered: false }
let notified = false

/** Test seam: reset the module-level boot state between cases. */
export function resetBootState(): void {
  boot.bootstrapped = false
  boot.rendered = false
  notified = false
}

export async function bootStage(
  stage: keyof BootState,
  updater?: UpdaterBridge | null,
  database: AscendDB = defaultDb,
): Promise<void> {
  boot[stage] = true
  if (!shouldNotifyReady(boot, notified)) return
  notified = true
  try {
    const bridge = updater === undefined ? await loadUpdater() : updater
    await bridge?.notifyAppReady()
    if (bridge) await settleUpdateAttempt(database, bridge)
  } catch {
    // A plugin that cannot answer is not a reason to show an error screen.
    notified = false
  }
}

/**
 * Runs once per launch, after the app has told the native updater it is healthy.
 * A queued bundle becomes the running bundle on the next cold start, so at this
 * point a pending bundle must be the one that is running. If it is not, the
 * update never booted and the native layer went back to the previous bundle:
 * remember that version so it is not downloaded on every launch.
 */
export async function settleUpdateAttempt(
  database: AscendDB,
  updater: UpdaterBridge,
  now: Date = new Date(),
): Promise<SkippedVersion | null> {
  const pending = await getSetting<PendingBundle | null>(database, UPDATE_KEYS.ready, null)
  if (!pending) return null
  let currentId: string | null
  try {
    currentId = (await updater.current())?.bundle?.id ?? null
  } catch {
    // No answer is not proof of a rollback: keep the record and try next launch.
    return null
  }
  if (currentId === pending.id) {
    // The update is running and healthy. Its notes have done their job.
    await setSetting(database, UPDATE_KEYS.ready, null)
    return null
  }
  const skipped: SkippedVersion = { version: pending.version, at: now.toISOString() }
  await setSetting(database, UPDATE_KEYS.skipped, skipped)
  await setSetting(database, UPDATE_KEYS.ready, null)
  await record(database, {
    at: now.toISOString(),
    status: 'skipped',
    version: pending.version,
    message: `Version ${pending.version} did not start, so ASCEND went back to the previous version. It will be skipped until a newer release appears.`,
  })
  return skipped
}

/** "Clear" in Settings → Updates: forget the failed version so the next check may offer it. */
export async function clearSkippedVersion(database: AscendDB = defaultDb): Promise<void> {
  await setSetting(database, UPDATE_KEYS.skipped, null)
}

/**
 * Checks at start-up (after a short pause, so boot is never delayed) and on
 * every return to the foreground. Throttled to once per six hours by the
 * service itself. Returns a function that removes the listener.
 */
export async function startUpdateWatch(database: AscendDB = defaultDb): Promise<() => void> {
  if (!isNativeApp()) return () => {}
  let running = false
  const run = async () => {
    if (running) return
    running = true
    try {
      await runUpdateCheck({ database })
    } catch {
      // Network and plugin failures are reported in Settings, never at boot.
    } finally {
      running = false
    }
  }
  const timer = setTimeout(() => void run(), 2000)
  const { App } = await import('@capacitor/app')
  const listener = await App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) void run()
  })
  return () => {
    clearTimeout(timer)
    void listener.remove()
  }
}
