import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createRepos } from '../../src/database/repositories'
import { createBackup, validateBackup, restoreBackup } from '../../src/services/backup/backup'
import { searchAll } from '../../src/services/search'

describe('schema migration 1 -> 2', () => {
  it('keeps every existing record and adds the Knowledge tables', async () => {
    // A database exactly as released in V0.1-V0.3 (schema version 1, written with plain Dexie).
    const v1 = new Dexie('mig-fixture')
    v1.version(1).stores({
      settings: 'key',
      categories: 'id, type',
      missions: 'id, scheduledDate, status, skillId, categoryId',
      skills: 'id, categoryId',
    })
    await v1.table('missions').add({
      id: 'm1',
      title: 'Old mission',
      scheduledDate: '2026-11-16',
      status: 'completed',
      createdAt: 'a',
      updatedAt: 'a',
      deletedAt: null,
    })
    await v1.table('settings').put({ key: 'displayName', value: 'Asha' })
    v1.close()

    const db = new AscendDB('mig-fixture')
    await db.open()
    expect(db.verno).toBe(SCHEMA_VERSION)
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(2)
    expect((await db.missions.get('m1'))?.title).toBe('Old mission')
    expect((await db.settings.get('displayName'))?.value).toBe('Asha')
    expect(await db.resources.count()).toBe(0)
    await createRepos(db).resources.create({
      title: 'New',
      description: '',
      type: 'website',
      url: '',
      categoryId: null,
      difficulty: 'beginner',
      status: 'to_learn',
      rating: 0,
      bookmarked: false,
      progressPct: 0,
    })
    expect(await db.resources.count()).toBe(1)
  })

  it('restores a schema-1 backup into the current schema', async () => {
    const db = new AscendDB('mig-backup')
    await db.open()
    const current = await createBackup(db)
    const old = JSON.parse(JSON.stringify(current)) as typeof current
    old.schemaVersion = 1
    for (const t of [
      'resources',
      'resourceNotes',
      'resourceSkills',
      'resourceMilestones',
      'readingLists',
      'readingListItems',
    ])
      delete old.tables[t]
    // recompute checksum the way an old app would have produced it
    const bytes = new TextEncoder().encode(JSON.stringify(old.tables))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    old.checksum = 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    const result = await validateBackup(old, db)
    expect(result.ok).toBe(true)
    if (result.ok) await restoreBackup(db, result.backup)
  })
})

describe('global search', () => {
  it('finds active records across modules and ignores deleted ones', async () => {
    const db = new AscendDB('search-1')
    await db.open()
    const r = createRepos(db)
    await r.skills.create({
      name: 'Subnetting',
      categoryId: null,
      currentLevel: 1,
      targetLevel: 5,
      status: 'not_started',
    })
    const res = await r.resources.create({
      title: 'Subnetting cheat sheet',
      description: '',
      type: 'pdf',
      url: '',
      categoryId: null,
      difficulty: 'beginner',
      status: 'to_learn',
      rating: 0,
      bookmarked: false,
      progressPct: 0,
    })
    const gone = await r.resources.create({
      title: 'Subnetting old',
      description: '',
      type: 'pdf',
      url: '',
      categoryId: null,
      difficulty: 'beginner',
      status: 'to_learn',
      rating: 0,
      bookmarked: false,
      progressPct: 0,
    })
    await r.resources.softDelete(gone.id)
    await r.resourceNotes.create({ resourceId: res.id, content: 'Remember the magic number trick' })
    const hits = await searchAll(db, 'subnet', '2026-11-17')
    expect(hits.map((h) => h.kind).sort()).toEqual(['Resource', 'Skill'])
    expect((await searchAll(db, 'magic', '2026-11-17')).map((h) => h.label)).toEqual(['Subnetting cheat sheet'])
    expect(await searchAll(db, 's', '2026-11-17')).toEqual([])
  })
})
