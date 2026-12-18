import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { deleteRule } from '../../src/database/integrity'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createRepos, type Repos } from '../../src/database/repositories'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import {
  addContextItem,
  confirmContextItem,
  editContextItem,
  suggestContextItems,
} from '../../src/services/contextProfile'
import { searchAll } from '../../src/services/search'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`context-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('personal context record', () => {
  it('keeps the contextItems table added in schema 11', () => {
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(11)
    expect(db.tables.map((t) => t.name)).toContain('contextItems')
  })

  it('saves a user item as confirmed with its dates and source', async () => {
    const item = await addContextItem(
      { kind: 'responsibility', title: '  Family care  ', detail: '  Weekends  ' },
      'user',
      db,
    )
    expect(item).not.toBeNull()
    expect(item).toMatchObject({
      kind: 'responsibility',
      title: 'Family care',
      detail: 'Weekends',
      confirmed: true,
      source: 'user',
    })
    expect(item!.createdAt).toBeTruthy()
    expect(item!.confirmedAt).toBeTruthy()
    expect(await repos.contextItems.list()).toHaveLength(1)
  })

  it('keeps an added inference unconfirmed until the user confirms it', async () => {
    const item = await addContextItem(
      { kind: 'ambition', title: 'Become a network engineer', detail: 'Suggested from your active life goal.' },
      'inferred',
      db,
    )
    expect(item).toMatchObject({ confirmed: false, source: 'inferred', confirmedAt: null })

    expect(await confirmContextItem(item!.id, db)).toBe(true)
    const after = (await repos.contextItems.get(item!.id))!
    expect(after.confirmed).toBe(true)
    expect(after.confirmedAt).toBeTruthy()
    expect(after.source).toBe('inferred')

    // Confirming again does not move the confirmation date.
    await confirmContextItem(item!.id, db)
    expect((await repos.contextItems.get(item!.id))!.confirmedAt).toBe(after.confirmedAt)
  })

  it('rejects a blank title or unknown kind and returns null', async () => {
    expect(await addContextItem({ kind: 'ambition', title: '  ' }, 'user', db)).toBeNull()
    expect(await addContextItem({ kind: 'mood', title: 'Happy' }, 'user', db)).toBeNull()
    expect(await repos.contextItems.list()).toHaveLength(0)
  })

  it('edits the text and kind but keeps source and confirmation', async () => {
    const item = await addContextItem({ kind: 'ambition', title: 'Learn guitar' }, 'inferred', db)
    expect(await editContextItem(item!.id, { kind: 'strength', title: 'Chords', detail: 'Open chords' }, db)).toBe(true)
    const after = (await repos.contextItems.get(item!.id))!
    expect(after).toMatchObject({
      kind: 'strength',
      title: 'Chords',
      detail: 'Open chords',
      confirmed: false,
      source: 'inferred',
    })
    expect(await editContextItem(item!.id, { kind: 'strength', title: '' }, db)).toBe(false)
    expect(await editContextItem('missing', { kind: 'strength', title: 'X' }, db)).toBe(false)
  })

  it('suggests only from life goals and skills, never from sensitive journal or money detail', async () => {
    await repos.strategicGoals.create({
      title: 'Become a network engineer',
      description: 'Private note about salary',
      domain: 'career',
      priority: 'high',
      targetDate: null,
      status: 'active',
      successCriteria: '',
      parentId: null,
    })
    await repos.skills.create({
      name: 'OSPF',
      categoryId: null,
      currentLevel: 5,
      targetLevel: 6,
      status: 'in_progress',
    })
    await repos.journalEntries.create({
      date: '2026-12-17',
      type: 'daily',
      title: 'Health worry',
      content: 'A sensitive journal detail',
      prompts: {},
      tags: [],
    })
    await repos.accounts.create({ name: 'HDFC Bank', type: 'bank', openingBalance: 123456, archived: false, notes: '' })

    const suggestions = suggestContextItems(
      await repos.strategicGoals.list(),
      await repos.skills.list(),
      await repos.contextItems.list(),
    )
    expect(suggestions.map((s) => [s.kind, s.title])).toEqual([
      ['ambition', 'Become a network engineer'],
      ['strength', 'OSPF'],
    ])
    const text = JSON.stringify(suggestions).toLowerCase()
    expect(text).not.toContain('salary')
    expect(text).not.toContain('sensitive')
    expect(text).not.toContain('hdfc')
  })

  it('moves an item to Trash and restores it', async () => {
    const item = await addContextItem({ kind: 'constraint', title: 'Limited evenings' }, 'user', db)
    expect(deleteRule('contextItems')).toBe('allow')

    await repos.contextItems.softDelete(item!.id)
    expect(await repos.contextItems.list()).toHaveLength(0)
    expect(await repos.contextItems.listDeleted()).toHaveLength(1)

    await repos.contextItems.restore(item!.id)
    expect(await repos.contextItems.list()).toHaveLength(1)
    expect((await repos.contextItems.get(item!.id))?.title).toBe('Limited evenings')
  })

  it('survives a backup and restore', async () => {
    const user = await addContextItem({ kind: 'strength', title: 'Troubleshooting' }, 'user', db)
    const inferred = await addContextItem({ kind: 'ambition', title: 'Pass CCNA' }, 'inferred', db)
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))

    const valid = await validateBackup(backup, db)
    expect(valid.ok).toBe(true)

    await repos.contextItems.purge(user!.id)
    await repos.contextItems.purge(inferred!.id)
    await restoreBackup(db, backup)

    const rows = await repos.contextItems.list()
    // Row order follows generated ids, so compare by title.
    expect(rows.map((r) => [r.title, r.source, r.confirmed]).sort()).toEqual([
      ['Pass CCNA', 'inferred', false],
      ['Troubleshooting', 'user', true],
    ])
  })

  it('finds a live context item in search and leaves a trashed one out', async () => {
    const item = await addContextItem({ kind: 'responsibility', title: 'Weekend family care' }, 'user', db)
    let hits = await searchAll(db, 'family care', '2026-12-18')
    expect(hits.map((h) => [h.kind, h.label, h.to])).toContainEqual(['Context', item!.title, '/settings/profile'])

    await repos.contextItems.softDelete(item!.id)
    hits = await searchAll(db, 'family care', '2026-12-18')
    expect(hits).toHaveLength(0)
  })
})
