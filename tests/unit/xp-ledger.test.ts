import { describe, expect, it } from 'vitest'
import type { XpEvent } from '../../src/database/schema'
import { XP_RULE_VERSION, sumXp, xpDedupeKey } from '../../src/services/xpLedger'

const base = {
  ruleVersion: XP_RULE_VERSION,
  sourceType: 'mission' as const,
  sourceId: 'mis-1',
  occurredAt: '2026-12-18T10:00:00.000Z',
  reversalOf: null,
  note: '',
  createdAt: '2026-12-18T10:00:00.000Z',
  updatedAt: '2026-12-18T10:00:00.000Z',
  deletedAt: null,
}

const event = (over: Partial<XpEvent>): XpEvent => ({
  id: 'xp-1',
  amount: 25,
  reason: 'mission_completed',
  dedupeKey: 'mission_completed:mission:mis-1',
  ...base,
  ...over,
})

describe('XP ledger rules', () => {
  it('sums live rows only and counts a reversal as a negative row', () => {
    const award = event({ id: 'a', amount: 25 })
    const reversal = event({
      id: 'b',
      amount: -25,
      reason: 'reversal',
      reversalOf: 'a',
      dedupeKey: 'reversal:a',
    })
    const manual = event({
      id: 'c',
      amount: -5,
      reason: 'manual_adjustment',
      sourceType: null,
      sourceId: null,
      dedupeKey: 'manual:c',
    })
    const trashed = event({ id: 'd', amount: 10, deletedAt: '2026-12-18T11:00:00.000Z' })

    expect(sumXp([])).toBe(0)
    expect(sumXp([award])).toBe(25)
    expect(sumXp([award, reversal])).toBe(0)
    expect(sumXp([award, reversal, manual, trashed])).toBe(-5)
  })

  it('keeps one dedupe key per reason and source record', () => {
    const key = xpDedupeKey({ reason: 'mission_completed', sourceType: 'mission', sourceId: 'mis-1' })
    expect(key).toBe('mission_completed:mission:mis-1')
    expect(xpDedupeKey({ reason: 'mission_completed', sourceType: 'mission', sourceId: 'mis-1' })).toBe(key)
    expect(xpDedupeKey({ reason: 'mission_completed', sourceType: 'mission', sourceId: 'mis-2' })).not.toBe(key)
    expect(xpDedupeKey({ reason: 'assessment', sourceType: 'skillAssessment', sourceId: 'mis-1' })).not.toBe(key)
    expect(xpDedupeKey({ reason: 'mission_completed', sourceType: 'habitLog', sourceId: 'mis-1' })).not.toBe(key)
    expect(xpDedupeKey({ reason: 'manual_adjustment' })).toBe('manual_adjustment:none:none')
  })
})
