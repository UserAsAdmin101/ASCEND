import { describe, expect, it } from 'vitest'
import {
  cleanContextDraft,
  cleanContextKind,
  itemsOfKind,
  suggestContextItems,
} from '../../src/services/contextProfile'
import type { ContextItem } from '../../src/database/schema'

const item = (id: string, over: Partial<ContextItem> = {}): ContextItem => ({
  id,
  createdAt: id,
  updatedAt: id,
  deletedAt: null,
  kind: 'ambition',
  title: id,
  detail: '',
  confirmed: true,
  source: 'user',
  confirmedAt: '2026-12-10T00:00:00.000Z',
  ...over,
})

describe('context drafts', () => {
  it('accepts a known kind with a trimmed title and detail, and rejects bad input', () => {
    expect(cleanContextDraft({ kind: 'constraint', title: '  Limited evenings  ', detail: '  Two hours  ' })).toEqual({
      kind: 'constraint',
      title: 'Limited evenings',
      detail: 'Two hours',
    })
    expect(cleanContextDraft({ kind: 'constraint', title: '   ' })).toBeNull()
    expect(cleanContextDraft({ kind: 'secret', title: 'Something' })).toBeNull()
    expect(cleanContextDraft(null)).toBeNull()
    expect(cleanContextDraft({ kind: 'ambition', title: 'x'.repeat(200) })?.title).toHaveLength(120)
    expect(cleanContextKind('strength')).toBe('strength')
    expect(cleanContextKind('mood')).toBeNull()
  })
})

describe('context suggestions', () => {
  it('suggests active life goals as ambitions and strong skills as strengths', () => {
    const out = suggestContextItems(
      [
        { title: 'Become a network engineer', status: 'active', deletedAt: null },
        { title: 'Paused goal', status: 'paused', deletedAt: null },
        { title: 'Trashed goal', status: 'active', deletedAt: '2026-12-01T00:00:00.000Z' },
      ],
      [
        { name: 'OSPF', currentLevel: 5, deletedAt: null },
        { name: 'Guitar', currentLevel: 3, deletedAt: null },
        { name: 'Gone skill', currentLevel: 5, deletedAt: '2026-12-01T00:00:00.000Z' },
      ],
      [],
    )
    expect(out).toEqual([
      {
        kind: 'ambition',
        title: 'Become a network engineer',
        detail: 'Suggested from your active life goal.',
        source: 'inferred',
      },
      {
        kind: 'strength',
        title: 'OSPF',
        detail: 'Suggested because your skill level is 4 or higher.',
        source: 'inferred',
      },
    ])
  })

  it('leaves out items that already exist in the same kind, ignoring case and spacing', () => {
    const out = suggestContextItems(
      [{ title: 'Become a network engineer', status: 'active', deletedAt: null }],
      [{ name: 'OSPF', currentLevel: 5, deletedAt: null }],
      [
        { kind: 'ambition', title: ' become a NETWORK engineer ' },
        // Same title in a different kind is not the same item.
        { kind: 'strength', title: 'Become a network engineer' },
      ],
    )
    expect(out.map((s) => [s.kind, s.title])).toEqual([['strength', 'OSPF']])
  })
})

describe('grouping', () => {
  it('returns one kind in added order', () => {
    const list = [
      item('b', { createdAt: '2026-12-02T00:00:00.000Z', kind: 'constraint' }),
      item('a', { createdAt: '2026-12-01T00:00:00.000Z', kind: 'constraint' }),
      item('c', { kind: 'ambition' }),
    ]
    expect(itemsOfKind(list, 'constraint').map((i) => i.id)).toEqual(['a', 'b'])
  })
})
