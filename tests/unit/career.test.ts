import { describe, expect, it } from 'vitest'
import { generateRoadmapQuarters, isHttpUrl, levelBlocker, practiceHours } from '../../src/services/calculations/career'
import type { SkillAssessment, StudySession } from '../../src/database/schema'

const base = { id: 'x', createdAt: '', updatedAt: '', deletedAt: null }

describe('career calculations', () => {
  it('creates 12 contiguous quarters, four per stage', () => {
    const q = generateRoadmapQuarters('2026-12-01')
    expect(q).toHaveLength(12)
    expect(q[0]).toMatchObject({ startDate: '2026-12-01', endDate: '2027-02-28' })
    expect(q[1]!.startDate).toBe('2027-03-01')
    expect(q[11]!.endDate).toBe('2029-11-30')
    expect(q[3]!.title).toContain('Infrastructure')
    expect(q[4]!.title).toContain('Cloud')
    expect(q[8]!.title).toContain('Security')
  })
  it('blocks Job-ready without evidence, ignoring deleted and blank evidence', () => {
    const a = (over: Partial<SkillAssessment>): SkillAssessment => ({
      ...base,
      skillId: 's',
      score: 80,
      evidence: 'Built a VLAN lab',
      date: '2026-11-16',
      ...over,
    })
    expect(levelBlocker(5, [])).toBeNull()
    expect(levelBlocker(6, [])).not.toBeNull()
    expect(levelBlocker(6, [a({ evidence: '  ' }), a({ deletedAt: '2026-11-17T00:00:00Z' })])).not.toBeNull()
    expect(levelBlocker(6, [a({})])).toBeNull()
  })
  it('derives practice hours from study sessions of that skill only', () => {
    const s = (skillId: string, durationSec: number): StudySession => ({
      ...base,
      skillId,
      missionId: null,
      startTime: '',
      endTime: null,
      durationSec,
      notes: '',
    })
    expect(practiceHours('a', [s('a', 5400), s('b', 3600), s('a', 1800)])).toBe(2)
  })
  it('accepts only http(s) links', () => {
    expect(isHttpUrl('https://github.com/x/y')).toBe(true)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('nonsense')).toBe(false)
  })
})
