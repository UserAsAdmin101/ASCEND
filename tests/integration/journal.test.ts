import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createBackup, validateBackup } from '../../src/services/backup/backup'
import { saveJournalEntry } from '../../src/services/journalActions'
import { searchAll } from '../../src/services/search'

let n = 0
let db: AscendDB
beforeEach(async () => {
  db = new AscendDB(`jr-${++n}`)
  await db.open()
})
const draft = (over = {}) => ({
  type: 'daily' as const,
  key: '2026-11-16',
  title: '',
  content: '',
  prompts: {},
  tags: [],
  ...over,
})

describe('journal saving', () => {
  it('creates one entry per type and period, then updates it instead of duplicating', async () => {
    const a = await saveJournalEntry(draft({ content: 'First thoughts' }), db)
    const b = await saveJournalEntry(draft({ content: 'Edited thoughts', tags: ['lesson', 'lesson'] }), db)
    expect(b!.id).toBe(a!.id)
    expect(await db.journalEntries.count()).toBe(1)
    const row = (await db.journalEntries.toArray())[0]!
    expect(row.content).toBe('Edited thoughts')
    expect(row.tags).toEqual(['lesson'])
    await saveJournalEntry(draft({ type: 'weekly', key: '2026-11-16', content: 'Week review' }), db)
    expect(await db.journalEntries.count()).toBe(2)
  })
  it('does not create blank entries, and moves a cleared entry to Trash instead of deleting it', async () => {
    expect(await saveJournalEntry(draft({ content: '   ', prompts: { learned: ' ' } }), db)).toBeNull()
    expect(await db.journalEntries.count()).toBe(0)
    await saveJournalEntry(draft({ content: 'something' }), db)
    expect(await saveJournalEntry(draft({ content: '' }), db)).toBeNull()
    const rows = await db.journalEntries.toArray()
    expect(rows).toHaveLength(1)
    expect(rows[0]!.deletedAt).not.toBeNull()
    // writing again creates a fresh active entry and keeps the old one in Trash
    await saveJournalEntry(draft({ content: 'again' }), db)
    const all = await db.journalEntries.toArray()
    expect(all.filter((e) => e.deletedAt === null)).toHaveLength(1)
    expect(all).toHaveLength(2)
  })
  it('keeps only prompts that have answers and enforces length limits', async () => {
    await saveJournalEntry(
      draft({ title: 'x'.repeat(300), prompts: { learned: 'VLANs', avoiding: '' }, content: 'y'.repeat(25000) }),
      db,
    )
    const row = (await db.journalEntries.toArray())[0]!
    expect(row.title).toHaveLength(120)
    expect(row.content).toHaveLength(20000)
    expect(row.prompts).toEqual({ learned: 'VLANs' })
  })
  it('is found by global search, but not once moved to Trash', async () => {
    await saveJournalEntry(draft({ content: 'Finished the subnetting worksheet' }), db)
    let hits = await searchAll(db, 'subnetting', '2026-11-17')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ kind: 'Journal', to: '/journal/2026-11-16?type=daily' })
    await saveJournalEntry(draft({ content: '' }), db)
    hits = await searchAll(db, 'subnetting', '2026-11-17')
    expect(hits).toHaveLength(0)
  })
})

describe('schema 4 migration', () => {
  it('upgrades a schema-3 database without losing data', async () => {
    const v3 = new Dexie('jr-mig')
    v3.version(1).stores({ settings: 'key', missions: 'id, scheduledDate, status, skillId, categoryId' })
    v3.version(3).stores({ accounts: 'id' })
    await v3.table('missions').add({
      id: 'm1',
      title: 'Old',
      scheduledDate: '2026-11-16',
      status: 'planned',
      createdAt: 'a',
      updatedAt: 'a',
      deletedAt: null,
    })
    await v3.table('accounts').add({
      id: 'a1',
      name: 'Bank',
      type: 'bank',
      openingBalance: 100,
      archived: false,
      notes: '',
      createdAt: 'a',
      updatedAt: 'a',
      deletedAt: null,
    })
    v3.close()
    const upgraded = new AscendDB('jr-mig')
    await upgraded.open()
    expect(upgraded.verno).toBe(SCHEMA_VERSION)
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(4)
    expect((await upgraded.missions.get('m1'))?.title).toBe('Old')
    expect((await upgraded.accounts.get('a1'))?.name).toBe('Bank')
    expect(await upgraded.journalEntries.count()).toBe(0)
  })
  it('restores a schema-3 backup and includes journal entries in new backups', async () => {
    await saveJournalEntry(draft({ content: 'keep me' }), db)
    const fresh = JSON.parse(JSON.stringify(await createBackup(db)))
    expect(fresh.schemaVersion).toBe(SCHEMA_VERSION)
    expect(fresh.counts.journalEntries).toBe(1)
    const old = structuredClone(fresh)
    old.schemaVersion = 3
    delete old.tables.journalEntries
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(old.tables)))
    old.checksum = 'sha256:' + [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('')
    expect((await validateBackup(old, db)).ok).toBe(true)
  })
})
