import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import {
  BackupCryptoError,
  PBKDF2_ITERATIONS,
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
} from '../../src/services/backup/encryption'
import { backupFrom, fixtureAt } from '../helpers/fixtures'

let n = 0
let db: AscendDB
let repos: Repos

/** The lowest count the app accepts: keeps these tests fast without weakening the real default. */
const ITERATIONS = { iterations: 100_000 }
const PASSWORD = 'subnetting-drill'

const newMission = (title: string) => ({
  title,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  scheduledDate: '2026-11-16',
  status: 'planned' as const,
  priority: 'medium' as const,
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
})

beforeEach(async () => {
  db = new AscendDB(`test-encrypted-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const sealed = async () => {
  const backup = await createBackup(db)
  const file = await encryptBackup(backup, PASSWORD, ITERATIONS)
  return JSON.parse(JSON.stringify(file)) as typeof file
}

describe('encrypted backup', () => {
  it('seals the data, leaves no readable records, and opens with the password', async () => {
    await repos.missions.create(newMission('Subnetting drill'))
    const file = await sealed()

    expect(isEncryptedBackup(file)).toBe(true)
    expect(file.encrypted).toBe(true)
    expect(JSON.stringify(file)).not.toContain('Subnetting drill')
    expect(JSON.stringify(file)).not.toContain(PASSWORD)
    expect(Object.keys(file)).not.toContain('tables')

    const opened = await decryptBackup(file, PASSWORD)
    expect(opened.schemaVersion).toBe(SCHEMA_VERSION)
    expect(opened.tables['missions']).toHaveLength(1)
    expect(opened.tables['missions']?.[0]?.title).toBe('Subnetting drill')
    expect((await validateBackup(opened, db)).ok).toBe(true)
  })

  it('uses at least 600 000 PBKDF2 iterations by default', () => {
    expect(PBKDF2_ITERATIONS).toBeGreaterThanOrEqual(600_000)
  })

  it('refuses the wrong password without revealing whether the file was damaged', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    await expect(decryptBackup(file, 'not-the-password')).rejects.toThrow(BackupCryptoError)
    await expect(decryptBackup(file, 'not-the-password')).rejects.toThrow(/Wrong password/)
  })

  it('refuses a single flipped character in the ciphertext', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    const middle = Math.floor(file.ciphertext.length / 2)
    const flipped = file.ciphertext[middle] === 'A' ? 'B' : 'A'
    const tampered = {
      ...file,
      ciphertext: file.ciphertext.slice(0, middle) + flipped + file.ciphertext.slice(middle + 1),
    }
    await expect(decryptBackup(tampered, PASSWORD)).rejects.toThrow(/Wrong password/)
  })

  it('refuses a truncated file', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    const truncated = { ...file, ciphertext: file.ciphertext.slice(0, file.ciphertext.length - 24) }
    await expect(decryptBackup(truncated, PASSWORD)).rejects.toThrow(/Wrong password/)

    const missingIv = { ...file, cipher: { name: 'AES-GCM', iv: '' } }
    await expect(decryptBackup(missingIv, PASSWORD)).rejects.toThrow(/damaged/)
  })

  it('refuses a header edited after sealing', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    const downgraded = { ...file, schemaVersion: 1 }
    await expect(decryptBackup(downgraded, PASSWORD)).rejects.toThrow(/Wrong password/)
  })

  it('refuses iteration counts outside the supported range', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    await expect(decryptBackup({ ...file, kdf: { ...file.kdf, iterations: 1000 } }, PASSWORD)).rejects.toThrow(
      /does not support/,
    )
    await expect(decryptBackup({ ...file, kdf: { ...file.kdf, iterations: 50_000_000 } }, PASSWORD)).rejects.toThrow(
      /does not support/,
    )
  })

  it('refuses something that is not an encrypted envelope', async () => {
    await expect(decryptBackup({ hello: 'world' }, PASSWORD)).rejects.toThrow(/not an ASCEND encrypted backup/)
    await expect(decryptBackup('nope', PASSWORD)).rejects.toThrow(BackupCryptoError)
  })

  it('tells a plaintext validator to unlock the file first', async () => {
    await repos.missions.create(newMission('x'))
    const file = await sealed()
    const result = await validateBackup(file, db)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toMatch(/password-protected/)
  })

  it('restores an encrypted backup written by an older schema', async () => {
    const file = await encryptBackup(await backupFrom(fixtureAt(3)), PASSWORD, ITERATIONS)
    const opened = await decryptBackup(JSON.parse(JSON.stringify(file)), PASSWORD)

    const result = await validateBackup(opened, db)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.schemaVersion).toBe(3)
    expect(result.backup.counts.missions).toBeGreaterThan(0)

    await restoreBackup(db, result.backup)
    const missions = await repos.missions.list({ includeDeleted: true })
    expect(missions.length).toBe(result.backup.counts.missions)
  })

  it('leaves existing data untouched when a file cannot be opened', async () => {
    await repos.missions.create(newMission('keep me'))
    const file = await sealed()
    await expect(decryptBackup(file, 'wrong-password')).rejects.toThrow(BackupCryptoError)

    const missions = await repos.missions.list()
    expect(missions.map((m) => m.title)).toEqual(['keep me'])
  })

  it('refuses to seal a password that is too short', async () => {
    const backup = await createBackup(db)
    await expect(encryptBackup(backup, 'short', ITERATIONS)).rejects.toThrow(/too short/)
  })
})
