import { describe, expect, it } from 'vitest'
import { buildAdaptiveDailyPlan } from '../../src/services/dailyPlan'
import { adviseNextAction } from '../../src/services/planCoach'
import type { Mission } from '../../src/database/schema'
import type { SuggestOptions } from '../../src/services/calculations/missions'

const m = (id: string, over: Partial<Mission> = {}): Mission => ({
  id,
  createdAt: id,
  updatedAt: '',
  deletedAt: null,
  title: id,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  strategicGoalId: null,
  scheduledDate: '2027-01-01',
  status: 'planned',
  priority: 'medium',
  estimateMin: 20,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})
const coach = (
  missions: Mission[],
  availableMin: number,
  accepted: string[] = [],
  options: SuggestOptions = {},
  timer?: { missionId: string; running: boolean },
) => adviseNextAction({ plan: buildAdaptiveDailyPlan({ missions, availableMin, accepted, options }), options, timer })

describe('read-only Plan Coach', () => {
  it('uses an active or paused timer ahead of any new mission even with zero time', () => {
    const running = m('running', { status: 'in_progress' })
    const advice = coach([running, m('new')], 0, [], {}, { missionId: running.id, running: true })
    expect(advice).toMatchObject({ kind: 'timer', mission: running })
    expect(advice.reasons.join(' ')).toContain('No new work is advised')
    expect(coach([m('new')], 30, [], {}, { missionId: 'old', running: false })).toMatchObject({
      kind: 'timer',
      headline: 'Review your paused timer first',
      mission: undefined,
    })
  })
  it('takes an in-progress commitment before a higher priority accepted or proposed mission', () => {
    const missions = [
      m('ongoing', { status: 'in_progress', priority: 'low' }),
      m('accepted', { priority: 'high' }),
      m('proposed', { priority: 'high' }),
    ]
    expect(coach(missions, 60, ['accepted']).mission?.id).toBe('ongoing')
  })
  it('takes accepted work before unaccepted suggestions and uses same ordering within commitments', () => {
    const missions = [
      m('long', { estimateMin: 30, priority: 'high' }),
      m('short', { estimateMin: 10 }),
      m('suggested', { estimateMin: 5, priority: 'high' }),
    ]
    const before = structuredClone(missions)
    expect(coach(missions, 45, ['long', 'short'], { energy: 'low' }).mission?.id).toBe('short')
    expect(coach(missions, 45, ['long', 'short']).mission?.id).toBe('long')
    expect(missions).toEqual(before)
  })
  it('uses the first fitting planner suggestion, explains goal and assumed estimate without accepting it', () => {
    const options = { priorityGoalIds: ['goal'] }
    const missions = [
      m('high', { priority: 'high', estimateMin: 5 }),
      m('goal-mission', { strategicGoalId: 'goal', estimateMin: null }),
    ]
    const plan = buildAdaptiveDailyPlan({ missions, availableMin: 25, accepted: [], options })
    const advice = adviseNextAction({ plan, goals: [{ id: 'goal', title: 'Networking', deletedAt: null }], options })
    expect(advice.mission?.id).toBe('goal-mission')
    expect(advice.reasons.join(' ')).toContain('It is not accepted yet')
    expect(advice.reasons.join(' ')).toContain('default estimate')
    expect(advice.reasons.join(' ')).toContain('Networking')
    expect(plan.committed).toEqual([])
  })
  it('never suggests additional work when over budget or zero minutes are selected', () => {
    expect(coach([m('accepted'), m('new')], 10, ['accepted'])).toMatchObject({
      kind: 'review',
      headline: 'Review your commitments first',
    })
    expect(coach([m('new')], 0)).toMatchObject({ kind: 'rest' })
    expect(coach([m('new')], 10)).toMatchObject({ kind: 'review', headline: 'No mission fits your available time' })
  })
  it('filters completed, skipped, rescheduled and trashed missions', () => {
    const advice = coach(
      [
        m('done', { status: 'completed' }),
        m('skip', { status: 'skipped' }),
        m('moved', { status: 'rescheduled' }),
        m('trash', { deletedAt: '2027-01-01' }),
      ],
      60,
    )
    expect(advice).toMatchObject({ kind: 'rest', headline: 'You have nothing open to do today' })
    expect(advice.mission).toBeUndefined()
  })
  it('uses quiet-hours and deep styles without overriding explicit priority areas', () => {
    const missions = [
      m('short', { estimateMin: 10 }),
      m('long', { estimateMin: 30 }),
      m('goal', { strategicGoalId: 'goal', estimateMin: 20 }),
    ]
    expect(coach(missions, 30, [], { quiet: true }).mission?.id).toBe('short')
    expect(coach(missions, 30, [], { style: 'deep' }).mission?.id).toBe('long')
    expect(coach(missions, 30, [], { quiet: true, priorityGoalIds: ['goal'] }).mission?.id).toBe('goal')
  })
})
