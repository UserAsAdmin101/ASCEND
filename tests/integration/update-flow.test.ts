import { generateKeyPairSync } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { buildManifest } from '../../scripts/release-manifest.mjs'
import { AscendDB } from '../../src/database/db'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { getSetting, setSetting } from '../../src/database/settings'
import { TIMER_KEY } from '../../src/services/missionActions'
import {
  UPDATE_KEYS,
  allowsDownload,
  applyPendingUpdate,
  bootStage,
  clearSkippedVersion,
  isAppBusy,
  nextCheckAt,
  resetBootState,
  runUpdateCheck,
  settleUpdateAttempt,
  shouldCheck,
  shouldSkipVersion,
  type PendingBundle,
  type SkippedVersion,
} from '../../src/services/update'
import { setJournalUnsaved } from '../../src/services/update/busy'
import type { UpdaterBridge } from '../../src/services/update/native'

/**
 * Tier A end to end, with the network and the native plugin replaced by fakes.
 * The rules under test are the ones that protect data: refuse a downgrade, refuse
 * a bundle whose download did not match its digest, never apply under a running
 * timer, and never tell the native updater a bundle is healthy before the app
 * has actually opened.
 */

const NOW = new Date('2026-12-20T10:00:00.000Z')
const URL = 'https://example.com/ascend/latest.json'
const MANIFEST = {
  version: '0.7.0',
  versionCode: 12,
  schemaVersion: SCHEMA_VERSION,
  minNativeVersionCode: 10,
  web: { url: 'https://example.com/ascend-web-0.7.0.zip', sha256: 'a'.repeat(64), size: 1234 },
  apk: { url: 'https://example.com/ascend-0.7.0.apk', sha256: 'b'.repeat(64), size: 5678 },
  notes: ['Faster update checks'],
  publishedAt: '2026-12-20T09:00:00Z',
}
const RUNNING = { version: '0.6.2', versionCode: 12 }

function fakeUpdater(overrides: Partial<UpdaterBridge> = {}) {
  const calls: string[] = []
  const bridge: UpdaterBridge = {
    current: async () => ({ bundle: { id: 'builtin', version: '0.6.2' }, native: '0.6.2' }),
    download: async (options) => {
      calls.push(`download ${options.version} ${options.checksum ?? ''}`)
      return { id: 'bundle-1', version: options.version }
    },
    next: async ({ id }) => {
      calls.push(`next ${id}`)
      return { id, version: '0.7.0' }
    },
    set: async ({ id }) => {
      calls.push(`set ${id}`)
    },
    notifyAppReady: async () => {
      calls.push('ready')
      return {}
    },
    reset: async () => {
      calls.push('reset')
    },
    ...overrides,
  }
  return { bridge, calls }
}

let counter = 0
async function newDatabase(): Promise<AscendDB> {
  const db = new AscendDB(`test-update-${++counter}`)
  await db.open()
  await setSetting(db, UPDATE_KEYS.url, URL)
  return db
}

const responders = (manifest: unknown = MANIFEST) => ({
  fetcher: async () => (typeof manifest === 'string' ? manifest : JSON.stringify(manifest)),
})

afterEach(() => {
  setJournalUnsaved(false)
  resetBootState()
})

describe('a successful check', () => {
  it('downloads with the manifest digest, queues it, and says so', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater()
    const notes: string[] = []

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      notify: (message) => notes.push(message),
      ...responders(),
    })

    expect(outcome).toEqual({ status: 'ready', version: '0.7.0' })
    expect(calls).toEqual([`download 0.7.0 ${MANIFEST.web.sha256}`, 'next bundle-1'])
    expect(notes[0]).toContain('ASCEND 0.7.0 is ready')

    const pending = await getSetting<PendingBundle | null>(db, UPDATE_KEYS.ready, null)
    expect(pending).toMatchObject({ id: 'bundle-1', version: '0.7.0', schemaVersion: SCHEMA_VERSION })
    expect(await getSetting<string | null>(db, UPDATE_KEYS.lastCheckedAt, null)).toBe(NOW.toISOString())
    expect(await getSetting<{ status: string } | null>(db, UPDATE_KEYS.lastResult, null)).toMatchObject({
      status: 'ready',
      version: '0.7.0',
    })
  })

  it('does not download when the release is not newer', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: { version: '0.7.0', versionCode: 12 },
      now: NOW,
      ...responders(),
    })

    expect(outcome).toEqual({ status: 'up-to-date', version: '0.7.0' })
    expect(calls).toEqual([])
  })

  it('forgets a remembered APK when the check says up to date', async () => {
    const db = await newDatabase()
    const { bridge } = fakeUpdater()
    await setSetting(db, UPDATE_KEYS.apk, {
      version: '0.7.0',
      versionCode: 12,
      notes: [],
      url: MANIFEST.apk.url,
      sha256: MANIFEST.apk.sha256,
      size: MANIFEST.apk.size,
    })

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: { version: '0.7.0', versionCode: 12 },
      now: NOW,
      ...responders(),
    })

    expect(outcome).toEqual({ status: 'up-to-date', version: '0.7.0' })
    expect(await getSetting(db, UPDATE_KEYS.apk, null)).toBeNull()
  })

  it('verifies a signed manifest and refuses an unsigned one once a key is set', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    const publicHex = Buffer.from(publicKey.export({ format: 'der', type: 'spki' }))
      .subarray(-32)
      .toString('hex')
    const signed = buildManifest({
      version: MANIFEST.version,
      versionCode: MANIFEST.versionCode,
      schemaVersion: MANIFEST.schemaVersion,
      minNativeVersionCode: MANIFEST.minNativeVersionCode,
      webUrl: MANIFEST.web.url,
      webSha256: MANIFEST.web.sha256,
      webSize: MANIFEST.web.size,
      apkUrl: MANIFEST.apk.url,
      apkSha256: MANIFEST.apk.sha256,
      apkSize: MANIFEST.apk.size,
      notes: MANIFEST.notes,
      publishedAt: MANIFEST.publishedAt,
      signingKey: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
    })

    const db = await newDatabase()
    const unsigned = fakeUpdater()
    const refused = await runUpdateCheck({
      database: db,
      updater: unsigned.bridge,
      running: RUNNING,
      now: NOW,
      publicKey: publicHex,
      ...responders(),
    })
    expect(refused.status).toBe('failed')
    if (refused.status === 'failed') expect(refused.message).toContain('signature is missing')
    expect(unsigned.calls).toEqual([])

    const verified = fakeUpdater()
    const accepted = await runUpdateCheck({
      database: db,
      updater: verified.bridge,
      running: RUNNING,
      now: NOW,
      publicKey: publicHex,
      force: true,
      ...responders(signed),
    })
    expect(accepted).toEqual({ status: 'ready', version: '0.7.0' })
    expect(verified.calls).toContain('next bundle-1')
  })
})

describe('a bad download changes nothing', () => {
  it('reports a checksum mismatch as a failure and keeps no pending bundle', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater({
      download: async () => {
        throw new Error('checksum mismatch')
      },
    })

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      ...responders(),
    })

    expect(outcome.status).toBe('failed')
    if (outcome.status === 'failed') expect(outcome.message).toContain('checksum mismatch')
    expect(calls).toEqual([])
    expect(await getSetting<PendingBundle | null>(db, UPDATE_KEYS.ready, null)).toBeNull()
  })

  it('retries after an interrupted download, but not before the six-hour window', async () => {
    const db = await newDatabase()
    let attempt = 0
    const { bridge } = fakeUpdater({
      download: async (options) => {
        attempt++
        if (attempt === 1) throw new Error('network lost')
        return { id: 'bundle-1', version: options.version }
      },
    })

    const first = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      ...responders(),
    })
    expect(first.status).toBe('failed')

    const soon = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: new Date(NOW.getTime() + 60 * 60 * 1000),
      fetcher: async () => {
        throw new Error('should not run')
      },
    })
    expect(soon.status).toBe('throttled')

    const later = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: new Date(NOW.getTime() + 7 * 60 * 60 * 1000),
      ...responders(),
    })
    expect(later.status).toBe('ready')
    expect(attempt).toBe(2)
  })
})

describe('the refusals', () => {
  it('never downgrades the database', async () => {
    const db = await newDatabase()
    // The install has already been through schema 7, so a schema 7 manifest is not newer.
    await setSetting(db, 'schemaVersion', 7)
    const { bridge, calls } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      ...responders({ ...MANIFEST, schemaVersion: 7 }),
    })

    expect(outcome).toMatchObject({ status: 'refused', reason: 'downgrade', version: '0.7.0' })
    expect(calls).toEqual([])
    expect(await getSetting<{ status: string } | null>(db, UPDATE_KEYS.lastResult, null)).toMatchObject({
      status: 'refused',
    })
  })

  it('offers the APK instead of a bundle that needs a newer shell', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: { version: '0.6.2', versionCode: 9 },
      now: NOW,
      ...responders(),
    })

    expect(outcome).toEqual({ status: 'needs-apk', version: '0.7.0' })
    expect(calls).toEqual([])
    expect(await getSetting<{ version: string; url: string } | null>(db, UPDATE_KEYS.apk, null)).toMatchObject({
      version: '0.7.0',
      url: MANIFEST.apk.url,
    })
  })

  it('is silent on the web build, which has no updater plugin', async () => {
    const db = await newDatabase()
    expect(await runUpdateCheck({ database: db, updater: null, now: NOW, ...responders() })).toEqual({
      status: 'unsupported',
    })
  })

  it('asks for a release address before it can check', async () => {
    const db = new AscendDB(`test-update-${++counter}`)
    await db.open()
    const { bridge, calls } = fakeUpdater()
    expect(await runUpdateCheck({ database: db, updater: bridge, now: NOW, ...responders() })).toEqual({
      status: 'no-source',
    })
    expect(calls).toEqual([])
  })

  it('reports a malformed release file and a dead server without throwing', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater()

    const malformed = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      ...responders({ ...MANIFEST, version: 'soon' }),
    })
    expect(malformed.status).toBe('failed')

    const offline = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      force: true,
      fetcher: async () => {
        throw new Error('The release server answered 503.')
      },
    })
    expect(offline).toMatchObject({ status: 'failed' })
    expect(calls).toEqual([])
  })
})

describe('when the check may run', () => {
  it('waits six hours between automatic checks, and treats a clock jump as "check now"', () => {
    const hour = 60 * 60 * 1000
    expect(shouldCheck(null, NOW)).toBe(true)
    expect(shouldCheck('not a date', NOW)).toBe(true)
    expect(shouldCheck(new Date(NOW.getTime() - hour).toISOString(), NOW)).toBe(false)
    expect(shouldCheck(new Date(NOW.getTime() - 6 * hour).toISOString(), NOW)).toBe(true)
    // The phone's clock went backwards: do not lock updates out for a year.
    expect(shouldCheck(new Date(NOW.getTime() + 48 * hour).toISOString(), NOW)).toBe(true)
    expect(nextCheckAt(new Date(NOW.getTime() - hour).toISOString())).toBe(
      new Date(NOW.getTime() + 5 * hour).toISOString(),
    )
  })

  it('respects the automatic-update switch, and "Check now" ignores it', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.auto, false)
    const { bridge } = fakeUpdater()

    expect(
      await runUpdateCheck({ database: db, updater: bridge, running: RUNNING, now: NOW, ...responders() }),
    ).toEqual({
      status: 'disabled',
    })
    expect(
      (
        await runUpdateCheck({
          database: db,
          updater: bridge,
          running: RUNNING,
          now: NOW,
          force: true,
          ...responders(),
        })
      ).status,
    ).toBe('ready')
  })

  it('holds the download on a metered connection when Wi-Fi only is on', async () => {
    const db = await newDatabase()
    const { bridge, calls } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      network: { type: 'cellular' },
      ...responders(),
    })
    expect(outcome).toEqual({ status: 'waiting-for-network' })
    expect(calls).toEqual([])

    await setSetting(db, UPDATE_KEYS.wifiOnly, false)
    const allowed = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      force: true,
      network: { type: 'cellular' },
      ...responders(),
    })
    expect(allowed.status).toBe('ready')

    expect(allowsDownload({ type: 'cellular' })).toBe(false)
    expect(allowsDownload({ type: 'wifi' })).toBe(true)
    expect(allowsDownload({ saveData: true })).toBe(false)
    expect(allowsDownload(undefined)).toBe(true)
  })
})

describe('applying the download', () => {
  it('switches now when nothing is in the middle of happening', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, {
      id: 'bundle-1',
      version: '0.7.0',
      notes: [],
      schemaVersion: 5,
      downloadedAt: NOW.toISOString(),
    })
    const { bridge, calls } = fakeUpdater()

    expect(await applyPendingUpdate(db, bridge)).toBe(true)
    expect(calls).toEqual(['set bundle-1'])
  })

  it('keeps a running mission timer and unsaved Journal text', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, {
      id: 'bundle-1',
      version: '0.7.0',
      notes: [],
      schemaVersion: 5,
      downloadedAt: NOW.toISOString(),
    })
    const { bridge, calls } = fakeUpdater()

    await setSetting(db, TIMER_KEY, { missionId: 'mis-1', startedAt: NOW.getTime(), runningSince: NOW.getTime() })
    expect(await isAppBusy(db)).toBe(true)
    expect(await applyPendingUpdate(db, bridge)).toBe(false)
    expect(calls).toEqual([])

    await setSetting(db, TIMER_KEY, null)
    setJournalUnsaved(true)
    expect(await applyPendingUpdate(db, bridge)).toBe(false)
    expect(calls).toEqual([])

    setJournalUnsaved(false)
    expect(await applyPendingUpdate(db, bridge)).toBe(true)
  })
})

describe('a version that rolled back', () => {
  const FAILED: SkippedVersion = { version: '0.7.0', at: NOW.toISOString() }
  const pending = (): PendingBundle => ({
    id: 'bundle-1',
    version: '0.7.0',
    notes: [],
    schemaVersion: 5,
    downloadedAt: NOW.toISOString(),
  })

  it('compares the remembered version, and ignores one that is not a version', () => {
    expect(shouldSkipVersion('0.7.0', FAILED)).toBe(true)
    expect(shouldSkipVersion('0.6.9', FAILED)).toBe(true)
    expect(shouldSkipVersion('0.7.1', FAILED)).toBe(false)
    expect(shouldSkipVersion('0.7.0', null)).toBe(false)
    expect(shouldSkipVersion('0.7.0', { version: 'not a version', at: NOW.toISOString() })).toBe(false)
  })

  it('is not downloaded again on the next launch', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.skipped, FAILED)
    const { bridge, calls } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      force: true,
      ...responders(),
    })

    expect(outcome).toEqual({ status: 'skipped', version: '0.7.0' })
    expect(calls).toEqual([])
    expect(await getSetting<{ status: string } | null>(db, UPDATE_KEYS.lastResult, null)).toMatchObject({
      status: 'skipped',
      version: '0.7.0',
    })
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toEqual(FAILED)
  })

  it('is offered again as soon as a newer release appears', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.skipped, FAILED)
    const { bridge } = fakeUpdater()

    const outcome = await runUpdateCheck({
      database: db,
      updater: bridge,
      running: RUNNING,
      now: NOW,
      ...responders({ ...MANIFEST, version: '0.7.1' }),
    })

    expect(outcome).toEqual({ status: 'ready', version: '0.7.1' })
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toBeNull()
  })

  it('can be cleared by hand, and is then downloaded again', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.skipped, FAILED)
    await clearSkippedVersion(db)
    const { bridge } = fakeUpdater()

    expect(
      await runUpdateCheck({ database: db, updater: bridge, running: RUNNING, now: NOW, force: true, ...responders() }),
    ).toEqual({ status: 'ready', version: '0.7.0' })
  })

  it('is remembered when the queued bundle is not the one that started', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, pending())
    const { bridge } = fakeUpdater()

    expect(await settleUpdateAttempt(db, bridge, NOW)).toEqual(FAILED)
    expect(await getSetting<PendingBundle | null>(db, UPDATE_KEYS.ready, null)).toBeNull()
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toEqual(FAILED)
    expect(await getSetting<{ status: string } | null>(db, UPDATE_KEYS.lastResult, null)).toMatchObject({
      status: 'skipped',
      version: '0.7.0',
    })
  })

  it('forgets the queued bundle once it starts, and remembers nothing', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, pending())
    const { bridge } = fakeUpdater({
      current: async () => ({ bundle: { id: 'bundle-1', version: '0.7.0' }, native: '0.6.2' }),
    })

    expect(await settleUpdateAttempt(db, bridge, NOW)).toBeNull()
    expect(await getSetting<PendingBundle | null>(db, UPDATE_KEYS.ready, null)).toBeNull()
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toBeNull()
  })

  it('keeps the record when the plugin cannot say what is running, and does nothing with no queue', async () => {
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, pending())
    const failing = fakeUpdater({
      current: async () => {
        throw new Error('plugin unavailable')
      },
    })
    expect(await settleUpdateAttempt(db, failing.bridge, NOW)).toBeNull()
    expect(await getSetting<PendingBundle | null>(db, UPDATE_KEYS.ready, null)).toEqual(pending())
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toBeNull()

    const empty = await newDatabase()
    const { bridge, calls } = fakeUpdater()
    expect(await settleUpdateAttempt(empty, bridge, NOW)).toBeNull()
    expect(calls).toEqual([])
  })

  it('is caught by the boot health check', async () => {
    resetBootState()
    const db = await newDatabase()
    await setSetting(db, UPDATE_KEYS.ready, pending())
    const { bridge, calls } = fakeUpdater()

    await bootStage('rendered', bridge, db)
    expect(calls).toEqual([])
    await bootStage('bootstrapped', bridge, db)

    expect(calls).toContain('ready')
    // The boot path stamps the real clock, so only the version is fixed here.
    expect(await getSetting<SkippedVersion | null>(db, UPDATE_KEYS.skipped, null)).toMatchObject({
      version: '0.7.0',
    })
  })
})

describe('the boot health check', () => {
  it('says the bundle is healthy only after the database opened and the shell rendered', async () => {
    resetBootState()
    const { bridge, calls } = fakeUpdater()

    await bootStage('rendered', bridge)
    expect(calls).toEqual([])

    await bootStage('bootstrapped', bridge)
    expect(calls).toEqual(['ready'])

    // Every launch calls it once, not once per stage or per render.
    await bootStage('rendered', bridge)
    expect(calls).toEqual(['ready'])
  })

  it('never calls ready when startup failed, which is what makes the native layer roll back', async () => {
    resetBootState()
    const { bridge, calls } = fakeUpdater()
    // bootstrap() threw, so main.tsx never reports the first stage, and AppShell never mounts.
    await bootStage('rendered', bridge)
    expect(calls).not.toContain('ready')
  })

  it('does nothing on the web, where there is no updater', async () => {
    resetBootState()
    await bootStage('bootstrapped', null)
    await bootStage('rendered', null)
    expect(SCHEMA_VERSION).toBeGreaterThan(0)
  })
})
