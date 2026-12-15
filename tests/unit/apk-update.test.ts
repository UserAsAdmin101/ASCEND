import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Tier B of the update system: download the APK into the app cache, check its
 * SHA-256, then hand it to Android's installer. The first real run on a phone
 * failed with ENOENT because `Filesystem.downloadFile` does not create the
 * `updates` folder on Android; these tests keep the folder call in front of it.
 */

const mocked = vi.hoisted(() => {
  const calls: string[] = []
  const state = { mkdirFails: false, badDigest: false }
  return {
    calls,
    state,
    mkdir: vi.fn(async () => {
      calls.push('mkdir')
      if (state.mkdirFails) throw new Error('Directory exists')
    }),
    downloadFile: vi.fn(async () => {
      calls.push('download')
    }),
    readFile: vi.fn(async () => ({
      // base64 of "apk-bytes", or of "other-apk" when the digest must not match
      data: state.badDigest ? 'b3RoZXItYXBr' : 'YXBrLWJ5dGVz',
    })),
    deleteFile: vi.fn(async () => {
      calls.push('delete')
    }),
    install: vi.fn(async () => {
      calls.push('install')
    }),
  }
})

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: {
    mkdir: mocked.mkdir,
    downloadFile: mocked.downloadFile,
    readFile: mocked.readFile,
    deleteFile: mocked.deleteFile,
  },
}))

vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({ install: mocked.install }),
}))

vi.mock('../../src/lib/platform', () => ({ isNativeApp: () => true }))

import { AscendDB } from '../../src/database/db'
import { setSetting } from '../../src/database/settings'
import { UPDATE_KEYS, installApkUpdate } from '../../src/services/update'

const APK_URL = 'https://example.com/ascend-0.7.6.apk'
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

let n = 0
async function databaseWithApk(): Promise<AscendDB> {
  const db = new AscendDB(`apk-update-${++n}`)
  await db.open()
  await setSetting(db, UPDATE_KEYS.apk, {
    version: '0.7.6',
    versionCode: 10,
    notes: [],
    url: APK_URL,
    sha256: sha256('apk-bytes'),
    size: 9,
  })
  return db
}

beforeEach(() => {
  mocked.calls.length = 0
  mocked.state.mkdirFails = false
  mocked.state.badDigest = false
  vi.clearAllMocks()
})

describe('APK update', () => {
  it('creates the updates folder before the download, then installs the checked file', async () => {
    const db = await databaseWithApk()
    const result = await installApkUpdate(db)
    expect(result).toBe('started')
    expect(mocked.calls).toEqual(['mkdir', 'download', 'install'])
    expect(mocked.mkdir).toHaveBeenCalledWith({ path: 'updates', directory: 'CACHE', recursive: true })
    expect(mocked.downloadFile).toHaveBeenCalledWith({
      url: APK_URL,
      path: 'updates/ascend-0.7.6.apk',
      directory: 'CACHE',
      recursive: true,
    })
    expect(mocked.install).toHaveBeenCalledWith({ path: 'updates/ascend-0.7.6.apk' })
  })

  it('still downloads when the folder is already there', async () => {
    mocked.state.mkdirFails = true
    const db = await databaseWithApk()
    expect(await installApkUpdate(db)).toBe('started')
    expect(mocked.calls).toEqual(['mkdir', 'download', 'install'])
  })

  it('deletes the file and does not open the installer when the digest is wrong', async () => {
    mocked.state.badDigest = true
    const db = await databaseWithApk()
    expect(await installApkUpdate(db)).toBe('failed')
    expect(mocked.calls).toContain('delete')
    expect(mocked.calls).not.toContain('install')
  })
})
