import { describe, expect, it } from 'vitest'
import { EMPTY_FILTER, filterResources, sortResources } from '../../src/services/calculations/knowledge'
import { habitWeekTotal } from '../../src/services/calculations/habits'
import { syncLinks } from '../../src/services/links'
import type { HabitLog, ReadingListItem, Resource, ResourceSkill } from '../../src/database/schema'

const base = { updatedAt: '', deletedAt: null }
const res = (id: string, over: Partial<Resource> = {}): Resource => ({
  ...base,
  id,
  createdAt: id,
  title: `Res ${id}`,
  description: '',
  type: 'website',
  url: '',
  categoryId: null,
  difficulty: 'beginner',
  status: 'to_learn',
  rating: 0,
  bookmarked: false,
  progressPct: 0,
  ...over,
})
const none = { skillLinks: [] as ResourceSkill[], listItems: [] as ReadingListItem[] }

describe('resource filters', () => {
  const list = [
    res('a', { type: 'video', rating: 5 }),
    res('b', { status: 'archived' }),
    res('c', { bookmarked: true, status: 'completed' }),
    res('d', { deletedAt: 'x' }),
  ]
  it('hides archived and deleted by default', () => {
    expect(filterResources(list, EMPTY_FILTER, none).map((r) => r.id)).toEqual(['a', 'c'])
    expect(filterResources(list, { ...EMPTY_FILTER, status: 'all' }, none).map((r) => r.id)).toEqual(['a', 'b', 'c'])
    expect(filterResources(list, { ...EMPTY_FILTER, status: 'archived' }, none).map((r) => r.id)).toEqual(['b'])
  })
  it('filters by title, type, bookmark, skill link and reading list', () => {
    expect(filterResources(list, { ...EMPTY_FILTER, query: 'res c' }, none).map((r) => r.id)).toEqual(['c'])
    expect(filterResources(list, { ...EMPTY_FILTER, type: 'video' }, none).map((r) => r.id)).toEqual(['a'])
    expect(filterResources(list, { ...EMPTY_FILTER, bookmarkedOnly: true }, none).map((r) => r.id)).toEqual(['c'])
    const skillLinks: ResourceSkill[] = [
      { ...base, id: 'l1', createdAt: '', resourceId: 'c', skillId: 's1' },
      { ...base, id: 'l2', createdAt: '', resourceId: 'a', skillId: 's1', deletedAt: 'x' },
    ]
    expect(filterResources(list, { ...EMPTY_FILTER, skillId: 's1' }, { ...none, skillLinks }).map((r) => r.id)).toEqual(
      ['c'],
    )
    const listItems: ReadingListItem[] = [
      { ...base, id: 'i', createdAt: '', listId: 'L', resourceId: 'a', position: 0 },
    ]
    expect(filterResources(list, { ...EMPTY_FILTER, listId: 'L' }, { ...none, listItems }).map((r) => r.id)).toEqual([
      'a',
    ])
  })
  it('sorts', () => {
    const l = [res('a', { status: 'completed', rating: 2 }), res('b', { status: 'in_progress', rating: 5 })]
    expect(sortResources(l, 'status')[0]!.id).toBe('b')
    expect(sortResources(l, 'rating')[0]!.id).toBe('b')
    expect(sortResources(l, 'recent')[0]!.id).toBe('b')
  })
})

describe('habit week totals', () => {
  it("sums only this habit's undeleted logs inside the week", () => {
    const log = (habitId: string, date: string, amount: number, deletedAt: string | null = null): HabitLog => ({
      ...base,
      id: date + habitId + amount,
      createdAt: '',
      habitId,
      date,
      amount,
      notes: '',
      deletedAt,
    })
    const logs = [
      log('h', '2026-11-16', 30),
      log('h', '2026-11-18', 20),
      log('h', '2026-11-15', 99),
      log('x', '2026-11-17', 50),
      log('h', '2026-11-17', 40, 't'),
    ]
    expect(habitWeekTotal(logs, 'h', '2026-11-18', 1)).toBe(50)
    expect(habitWeekTotal(logs, 'h', '2026-11-18', 0)).toBe(149)
  })
})

describe('syncLinks', () => {
  it('creates, restores and soft-deletes to match the wanted set', async () => {
    const rows = [
      { ...base, id: '1', createdAt: '', t: 'keep' },
      { ...base, id: '2', createdAt: '', t: 'drop' },
      { ...base, id: '3', createdAt: '', t: 'back', deletedAt: 'x' },
    ]
    const calls: string[] = []
    await syncLinks({
      rows,
      targetOf: (r) => r.t,
      wanted: ['keep', 'back', 'new'],
      create: async (t) => {
        calls.push(`create ${t}`)
      },
      softDelete: async (id) => {
        calls.push(`delete ${id}`)
      },
      restore: async (id) => {
        calls.push(`restore ${id}`)
      },
    })
    expect(calls.sort()).toEqual(['create new', 'delete 2', 'restore 3'])
  })
})
