import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { setSetting } from '../../src/database/settings'

let n = 0
let db: AscendDB
let repos: Repos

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
  db = new AscendDB(`test-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('soft delete', () => {
  it('hides deleted rows, keeps them stored, and restores them', async () => {
    const m = await repos.missions.create(newMission('Subnetting drill'))
    await repos.missions.softDelete(m.id)

    expect(await repos.missions.list()).toHaveLength(0)
    expect(await repos.missions.forDate('2026-11-16')).toHaveLength(0)
    expect(await repos.missions.list({ includeDeleted: true })).toHaveLength(1)
    expect(await repos.missions.listDeleted()).toHaveLength(1)

    await repos.missions.restore(m.id)
    expect(await repos.missions.list()).toHaveLength(1)
    expect((await repos.missions.get(m.id))?.deletedAt).toBeNull()
  })
  it('purge physically removes a row', async () => {
    const m = await repos.missions.create(newMission('x'))
    await repos.missions.purge(m.id)
    expect(await repos.missions.list({ includeDeleted: true })).toHaveLength(0)
  })
  it('sets completedAt only when completed', async () => {
    const m = await repos.missions.create(newMission('x'))
    await repos.missions.setStatus(m.id, 'completed')
    expect((await repos.missions.get(m.id))?.completedAt).not.toBeNull()
    await repos.missions.setStatus(m.id, 'planned')
    expect((await repos.missions.get(m.id))?.completedAt).toBeNull()
  })
})

describe('backup and restore', () => {
  it('round-trips data including soft-deleted rows and records versions', async () => {
    const a = await repos.missions.create(newMission('keep'))
    const b = await repos.missions.create(newMission('trashed'))
    await repos.missions.softDelete(b.id)
    await setSetting(db, 'displayName', 'Test')

    const backup = await createBackup(db)
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION)
    expect(backup.appVersion).toBe(__APP_VERSION__)
    expect(backup.counts.missions).toBe(2)

    const parsed = JSON.parse(JSON.stringify(backup))
    const result = await validateBackup(parsed, db)
    expect(result.ok).toBe(true)

    await repos.missions.purge(a.id)
    await repos.missions.create(newMission('added after backup'))
    await restoreBackup(db, parsed)

    const all = await repos.missions.list({ includeDeleted: true })
    expect(all.map((m) => m.title).sort()).toEqual(['keep', 'trashed'])
    expect(await repos.missions.listDeleted()).toHaveLength(1)
    expect((await db.settings.get('displayName'))?.value).toBe('Test')
  })
  it('rejects tampered, newer-schema and non-backup files', async () => {
    await repos.missions.create(newMission('x'))
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))

    const tampered = structuredClone(backup)
    tampered.tables.missions[0].title = 'changed'
    expect((await validateBackup(tampered, db)).ok).toBe(false)

    const newer = { ...structuredClone(backup), schemaVersion: SCHEMA_VERSION + 1 }
    const res = await validateBackup(newer, db)
    expect(res.ok).toBe(false)

    expect((await validateBackup({ hello: 'world' }, db)).ok).toBe(false)
  })
})
