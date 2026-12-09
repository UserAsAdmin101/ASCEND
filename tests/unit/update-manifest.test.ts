import { generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { buildManifest, manifestPayload as scriptPayload } from '../../scripts/release-manifest.mjs'
import {
  SIGNATURE_HEX,
  compareVersions,
  configuredPublicKey,
  manifestPayload,
  parseManifest,
  planUpdate,
  verifyManifest,
  type UpdateManifest,
} from '../../src/services/update/manifest'
import { snapshotsToPrune } from '../../src/services/update/snapshot'

/** The example from docs/UPDATES.md, which is the contract the app must accept. */
const MANIFEST: UpdateManifest = {
  version: '0.7.0',
  versionCode: 12,
  schemaVersion: 5,
  minNativeVersionCode: 10,
  web: { url: 'https://example.com/ascend-web-0.7.0.zip', sha256: 'a'.repeat(64), size: 1234567 },
  apk: { url: 'https://example.com/ascend-0.7.0.apk', sha256: 'b'.repeat(64), size: 12345678 },
  notes: ['Mission completion animations'],
  publishedAt: '2026-12-20T10:00:00Z',
}

const withChange = (change: Record<string, unknown>): unknown => ({ ...MANIFEST, ...change })

describe('the release manifest', () => {
  it('accepts the documented contract', () => {
    const parsed = parseManifest(MANIFEST)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.manifest).toEqual(MANIFEST)
  })

  it('defaults notes to an empty list', () => {
    const parsed = parseManifest({ ...MANIFEST, notes: undefined })
    expect(parsed.ok && parsed.manifest.notes).toEqual([])
  })

  it.each([
    ['a version that is not x.y.z', withChange({ version: 'v0.7' })],
    ['an http URL', withChange({ web: { ...MANIFEST.web, url: 'http://example.com/a.zip' } })],
    ['a short digest', withChange({ web: { ...MANIFEST.web, sha256: 'abc' } })],
    ['an uppercase digest', withChange({ web: { ...MANIFEST.web, sha256: 'A'.repeat(64) } })],
    ['a negative size', withChange({ apk: { ...MANIFEST.apk, size: -1 } })],
    ['a fractional version code', withChange({ versionCode: 1.5 })],
    ['a missing APK block', { ...MANIFEST, apk: undefined }],
    ['an unreadable date', withChange({ publishedAt: 'next tuesday' })],
  ])('rejects %s', (_name, raw) => {
    const parsed = parseManifest(raw)
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.errors.length).toBeGreaterThan(0)
  })
})

describe('version comparison', () => {
  it('compares each part as a number, not as text', () => {
    expect(compareVersions('0.7.0', '0.6.2')).toBe(1)
    expect(compareVersions('0.10.0', '0.9.9')).toBe(1)
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0)
    expect(compareVersions('2.0.0', '10.0.0')).toBe(-1)
  })

  it('refuses to guess at a version it does not understand', () => {
    expect(() => compareVersions('v0.7.0', '0.6.2')).toThrow()
    expect(() => compareVersions('0.7', '0.6.2')).toThrow()
  })
})

describe('what a manifest means for this install', () => {
  const running = { version: '0.6.2', versionCode: 12 }

  it('does nothing when the release is not newer', () => {
    expect(planUpdate({ manifest: MANIFEST, running: { version: '0.7.0', versionCode: 12 }, storedSchema: 5 })).toEqual(
      {
        kind: 'up-to-date',
      },
    )
    expect(planUpdate({ manifest: MANIFEST, running: { version: '0.8.0', versionCode: 12 }, storedSchema: 5 })).toEqual(
      {
        kind: 'up-to-date',
      },
    )
  })

  it('applies a web bundle when the shell is new enough', () => {
    expect(planUpdate({ manifest: MANIFEST, running, storedSchema: 4 })).toEqual({ kind: 'web' })
  })

  it('asks for the APK when the bundle needs a newer shell', () => {
    expect(planUpdate({ manifest: MANIFEST, running: { version: '0.6.2', versionCode: 9 }, storedSchema: 4 })).toEqual({
      kind: 'apk',
      reason: 'native-upgrade',
    })
  })

  it('refuses a release that would lower the database schema', () => {
    expect(planUpdate({ manifest: MANIFEST, running, storedSchema: 6 })).toEqual({
      kind: 'refused',
      reason: 'downgrade',
    })
  })

  it('prefers the refusal over the APK offer, so a downgrade cannot hide behind a native upgrade', () => {
    expect(
      planUpdate({ manifest: MANIFEST, running: { version: '0.6.2', versionCode: 1 }, storedSchema: 9 }).kind,
    ).toBe('refused')
  })
})

describe('the release signature', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const privateBase64 = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64')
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
    signingKey: privateBase64,
  })

  it('signs exactly the string the app verifies', () => {
    expect(scriptPayload(signed)).toBe(manifestPayload(signed))
  })

  it('verifies a release signed by the release script', async () => {
    const parsed = parseManifest(signed)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.manifest.signature).toMatch(SIGNATURE_HEX)
    expect(await verifyManifest(parsed.manifest, publicHex)).toBe('valid')
  })

  it('rejects a release whose notes were changed after signing', async () => {
    const tampered = { ...signed, notes: ['Transfer all data to someone else'] }
    expect(await verifyManifest(tampered, publicHex)).toBe('invalid')
  })

  it('rejects a release signed by another key', async () => {
    const other = generateKeyPairSync('ed25519').publicKey.export({ format: 'der', type: 'spki' })
    const otherHex = Buffer.from(other).subarray(-32).toString('hex')
    expect(await verifyManifest(signed, otherHex)).toBe('invalid')
  })

  it('tells a missing signature apart from an invalid one', async () => {
    expect(await verifyManifest(MANIFEST, publicHex)).toBe('missing')
  })

  it('reports unsupported instead of passing when Web Crypto has no Ed25519', async () => {
    expect(await verifyManifest(signed, publicHex, null)).toBe('unsupported')
  })

  it('carries no public key in a build that was not given one', () => {
    expect(configuredPublicKey()).toBeNull()
  })
})

describe('pre-update snapshots', () => {
  it('keeps only the newest copies, whatever order the filesystem returns', () => {
    const files = [
      'pre-update-0.7.0-20261220-100000.json',
      'pre-update-0.8.0-20270110-090000.json',
      'pre-update-0.9.0-20270201-120000.json',
    ]
    expect(snapshotsToPrune(files, 2)).toEqual(['pre-update-0.7.0-20261220-100000.json'])
    expect(snapshotsToPrune(files.slice(0, 1), 2)).toEqual([])
  })
})
