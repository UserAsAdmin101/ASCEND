import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { DeleteBlockedError, deleteRule } from '../../src/database/integrity'
import { createRepos, type Repos } from '../../src/database/repositories'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`integrity-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const account = () =>
  repos.accounts.create({ name: 'HDFC Bank', type: 'bank', openingBalance: 0, archived: false, notes: '' })
const expense = (accountId: string) =>
  repos.transactions.create({
    accountId,
    type: 'expense',
    amount: 100,
    date: '2026-12-01',
    categoryId: null,
    paymentMethod: '',
    description: '',
    notes: '',
    recurring: false,
    importBatchId: null,
  })
const quarter = () =>
  repos.quarters.create({
    year: 2026,
    quarter: 4,
    title: 'Q4',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    objectives: '',
    assessmentCriteria: '',
    status: 'active',
  })
const skill = () =>
  repos.skills.create({ name: 'Subnetting', categoryId: null, currentLevel: 2, targetLevel: 4, status: 'in_progress' })

describe('blocked deletes keep live references from breaking', () => {
  it('refuses an account that still has transactions', async () => {
    const a = await account()
    await expense(a.id)
    await expect(repos.accounts.softDelete(a.id)).rejects.toBeInstanceOf(DeleteBlockedError)
    expect((await repos.accounts.get(a.id))?.deletedAt).toBeNull()
  })
  it('allows the account once its transactions are in Trash', async () => {
    const a = await account()
    const t = await expense(a.id)
    await repos.transactions.softDelete(t.id)
    await repos.accounts.softDelete(a.id)
    expect(await repos.accounts.list()).toHaveLength(0)
  })
  it('refuses a quarter that still has milestones, and says why', async () => {
    const q = await quarter()
    await repos.milestones.create({ quarterId: q.id, title: 'Certification', status: 'todo', dueDate: null })
    await expect(repos.quarters.softDelete(q.id)).rejects.toThrow(/still has 1 milestone/)
    expect((await repos.quarters.get(q.id))?.deletedAt).toBeNull()
  })
  it('refuses a skill that still has assessments', async () => {
    const s = await skill()
    await repos.skillAssessments.create({ skillId: s.id, score: 3, evidence: 'Lab notes', date: '2026-11-20' })
    await expect(repos.skills.softDelete(s.id)).rejects.toThrow(/assessment/)
    expect((await repos.skills.get(s.id))?.deletedAt).toBeNull()
  })
  it('still deletes parents whose only children are already deleted', async () => {
    const s = await skill()
    const a = await repos.skillAssessments.create({ skillId: s.id, score: 3, evidence: '', date: '2026-11-20' })
    await repos.skillAssessments.softDelete(a.id)
    await repos.skills.softDelete(s.id)
    expect(await repos.skills.list()).toHaveLength(0)
  })
})

describe('cascaded deletes take their children and bring them back together', () => {
  it('trashes the logs with the habit, and restores exactly those logs', async () => {
    const h = await repos.habits.create({ name: 'Reading', unit: 'minutes', targetPerWeek: 5 })
    const one = await repos.habitLogs.create({ habitId: h.id, date: '2026-12-01', amount: 20, notes: '' })
    const two = await repos.habitLogs.create({ habitId: h.id, date: '2026-12-02', amount: 30, notes: '' })

    await repos.habits.softDelete(h.id)
    expect(await repos.habits.list()).toHaveLength(0)
    expect(await repos.habitLogs.list()).toHaveLength(0)
    expect(await repos.habitLogs.listDeleted()).toHaveLength(2)

    await repos.habits.restore(h.id)
    expect(await repos.habits.list()).toHaveLength(1)
    expect((await repos.habitLogs.list()).map((l) => l.id).sort()).toEqual([one.id, two.id].sort())
  })
  it('leaves a log that was already in Trash in Trash after the habit comes back', async () => {
    const h = await repos.habits.create({ name: 'Reading', unit: 'minutes', targetPerWeek: 5 })
    const gone = await repos.habitLogs.create({ habitId: h.id, date: '2026-11-01', amount: 10, notes: '' })
    await repos.habitLogs.softDelete(gone.id)
    await repos.habitLogs.create({ habitId: h.id, date: '2026-12-02', amount: 30, notes: '' })

    await repos.habits.softDelete(h.id)
    await repos.habits.restore(h.id)

    expect((await repos.habitLogs.get(gone.id))?.deletedAt).not.toBeNull()
    expect(await repos.habitLogs.list()).toHaveLength(1)
  })
  it('keeps two deletes apart when they land in the same millisecond', async () => {
    const h = await repos.habits.create({ name: 'Reading', unit: 'minutes', targetPerWeek: 5 })
    const gone = await repos.habitLogs.create({ habitId: h.id, date: '2026-11-01', amount: 10, notes: '' })

    // A frozen clock makes the two deletes share a millisecond, which is what
    // used to turn them into one group for the restore.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T09:00:00.000Z'))
    try {
      await repos.habitLogs.softDelete(gone.id)
      await repos.habitLogs.create({ habitId: h.id, date: '2026-12-02', amount: 30, notes: '' })
      await repos.habits.softDelete(h.id)
      await repos.habits.restore(h.id)
    } finally {
      vi.useRealTimers()
    }

    expect((await repos.habitLogs.get(gone.id))?.deletedAt).not.toBeNull()
    expect(await repos.habitLogs.list()).toHaveLength(1)
  })

  it('does not touch another habit’s logs', async () => {
    const a = await repos.habits.create({ name: 'Reading', unit: 'minutes', targetPerWeek: 5 })
    const b = await repos.habits.create({ name: 'Walking', unit: 'sessions', targetPerWeek: 3 })
    await repos.habitLogs.create({ habitId: a.id, date: '2026-12-01', amount: 20, notes: '' })
    const kept = await repos.habitLogs.create({ habitId: b.id, date: '2026-12-01', amount: 1, notes: '' })

    await repos.habits.softDelete(a.id)
    expect((await repos.habitLogs.get(kept.id))?.deletedAt).toBeNull()
    expect(await repos.habitLogs.list()).toHaveLength(1)
  })
  it('trashes reading list items with the list', async () => {
    const res = await repos.resources.create({
      title: 'Networking, 5th ed',
      description: '',
      type: 'book',
      url: '',
      categoryId: null,
      difficulty: 'beginner',
      status: 'to_learn',
      rating: 0,
      bookmarked: false,
      progressPct: 0,
    })
    const list = await repos.readingLists.create({ name: 'Q4 reads', description: '' })
    await repos.readingListItems.create({ listId: list.id, resourceId: res.id, position: 0 })

    await repos.readingLists.softDelete(list.id)
    expect(await repos.readingListItems.list()).toHaveLength(0)
    await repos.readingLists.restore(list.id)
    expect(await repos.readingListItems.list()).toHaveLength(1)
    expect((await repos.resources.get(res.id))?.deletedAt).toBeNull()
  })
})

describe('allowed deletes', () => {
  it('keeps generated missions when their template is trashed', async () => {
    const tpl = await repos.missionTemplates.create({
      title: 'Daily drill',
      categoryId: null,
      priority: 'medium',
      estimateMin: 20,
      recurrenceRule: 'daily',
      active: true,
    })
    const generated = await repos.missions.create({
      title: 'Daily drill',
      description: '',
      categoryId: null,
      skillId: null,
      templateId: tpl.id,
      scheduledDate: '2026-12-07',
      status: 'planned',
      priority: 'medium',
      estimateMin: 20,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })

    await repos.missionTemplates.softDelete(tpl.id)
    expect(await repos.missionTemplates.list()).toHaveLength(0)
    expect((await repos.missions.get(generated.id))?.deletedAt).toBeNull()
  })
  it('names the rule for each parent that has one', () => {
    expect(deleteRule('accounts')).toBe('block')
    expect(deleteRule('quarters')).toBe('block')
    expect(deleteRule('skills')).toBe('block')
    expect(deleteRule('habits')).toBe('cascade')
    expect(deleteRule('readingLists')).toBe('cascade')
    expect(deleteRule('missionTemplates')).toBe('allow')
    expect(deleteRule('missions')).toBe('allow')
  })
})
