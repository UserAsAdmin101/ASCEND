import { describe, expect, it } from 'vitest'
import {
  generateRoadmapQuarters,
  isHttpUrl,
  levelBlocker,
  lifeGoalProgress,
  practiceHours,
} from '../../src/services/calculations/career'
import type { Mission, SkillAssessment, StudySession } from '../../src/database/schema'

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
  it('summarises linked missions done and active linked career and finance goals', () => {
    const mission = (strategicGoalId: string | null, status: Mission['status'], deletedAt: string | null = null) => ({
      strategicGoalId,
      status,
      deletedAt,
    })
    const progress = lifeGoalProgress('g1', {
      missions: [
        mission('g1', 'completed'),
        mission('g1', 'planned'),
        mission('g1', 'completed', '2026-12-01T00:00:00Z'),
        mission('g2', 'completed'),
        mission(null, 'completed'),
      ],
      links: [
        { strategicGoalId: 'g1', targetType: 'career', targetId: 'c1', deletedAt: null },
        { strategicGoalId: 'g1', targetType: 'career', targetId: 'c2', deletedAt: null },
        { strategicGoalId: 'g1', targetType: 'financial', targetId: 'f1', deletedAt: null },
        { strategicGoalId: 'g1', targetType: 'financial', targetId: 'f-missing', deletedAt: null },
        { strategicGoalId: 'g1', targetType: 'career', targetId: 'c3', deletedAt: '2026-12-01T00:00:00Z' },
        { strategicGoalId: 'g2', targetType: 'career', targetId: 'c4', deletedAt: null },
      ],
      careerGoals: [
        { id: 'c1', title: 'Network engineer role', status: 'active', deletedAt: null },
        { id: 'c2', title: 'Old role goal', status: 'achieved', deletedAt: null },
        { id: 'c4', title: 'Other goal', status: 'active', deletedAt: null },
      ],
      financialGoals: [
        { id: 'f1', title: 'Emergency fund', deletedAt: null },
        { id: 'f-missing', title: 'Gone', deletedAt: '2026-12-01T00:00:00Z' },
      ],
    })
    expect(progress).toMatchObject({ missionsDone: 1, missionsTotal: 2, percent: 50 })
    expect(progress.activeGoals).toEqual([
      { id: 'c1', title: 'Network engineer role', kind: 'career', active: true, status: 'active' },
      { id: 'f1', title: 'Emergency fund', kind: 'finance', active: true },
    ])
    expect(progress.inactiveGoals).toEqual([
      { id: 'c2', title: 'Old role goal', kind: 'career', active: false, status: 'achieved' },
      { id: 'f-missing', title: 'Goal in Trash', kind: 'finance', active: false },
    ])
  })
  it('reports zero progress when no missions are linked', () => {
    const progress = lifeGoalProgress('g1', { missions: [], links: [], careerGoals: [], financialGoals: [] })
    expect(progress).toEqual({ missionsDone: 0, missionsTotal: 0, percent: 0, activeGoals: [], inactiveGoals: [] })
  })
})
