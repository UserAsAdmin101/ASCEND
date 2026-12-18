import { describe, expect, it } from 'vitest'
import { buildDailyPlan, cleanDailyPlan, missionEstimate, planAcceptedIds } from '../../src/services/dailyPlan'
import type { Mission } from '../../src/database/schema'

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
  scheduledDate: '2026-12-18',
  status: 'planned',
  priority: 'medium',
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})

const TODAY = '2026-12-18'

describe('daily plan state', () => {
  it('accepts a saved plan for today and drops duplicates and bad ids', () => {
    expect(cleanDailyPlan({ date: TODAY, accepted: ['a', 'a', '', 5, 'b'] }, TODAY)).toEqual({
      date: TODAY,
      accepted: ['a', 'b'],
    })
  })

  it('ignores a plan from another day or damaged data', () => {
    expect(cleanDailyPlan({ date: '2026-12-17', accepted: ['a'] }, TODAY)).toEqual({ date: TODAY, accepted: [] })
    expect(cleanDailyPlan(null, TODAY)).toEqual({ date: TODAY, accepted: [] })
    expect(cleanDailyPlan({ date: TODAY, accepted: 'a' }, TODAY)).toEqual({ date: TODAY, accepted: [] })
    expect(planAcceptedIds({ date: '2026-12-17', accepted: ['a'] }, TODAY)).toEqual([])
  })
})

describe('daily plan summary', () => {
  it('keeps committed work apart from suggested work still waiting for a decision', () => {
    const inProgress = m('ip', { status: 'in_progress', estimateMin: 45 })
    const accepted = m('accepted', { estimateMin: 20 })
    const waiting = m('waiting', { estimateMin: 30 })
    const notSuggested = m('other', { estimateMin: 15 })
    const plan = buildDailyPlan({
      missions: [inProgress, accepted, waiting, notSuggested],
      suggested: [accepted, waiting],
      accepted: ['accepted'],
    })
    expect(plan.committed.map((x) => x.id).sort()).toEqual(['accepted', 'ip'])
    expect(plan.proposed.map((x) => x.id)).toEqual(['waiting'])
    expect(plan.committedMin).toBe(65)
    expect(plan.proposedMin).toBe(30)
    expect(plan.totalMin).toBe(95)
    expect(plan.confirmed).toBe(false)
  })

  it('is confirmed when committed work exists and nothing is left to accept', () => {
    const plan = buildDailyPlan({
      missions: [m('a', { estimateMin: 30 })],
      suggested: [m('a', { estimateMin: 30 })],
      accepted: ['a'],
    })
    expect(plan.proposed).toEqual([])
    expect(plan.totalMin).toBe(30)
    expect(plan.confirmed).toBe(true)
  })

  it('is not confirmed when nothing is open, and counts completed missions separately', () => {
    const done = m('done', { status: 'completed', completedAt: TODAY })
    const empty = buildDailyPlan({ missions: [], suggested: [], accepted: [] })
    expect(empty).toMatchObject({ committed: [], proposed: [], totalMin: 0, confirmed: false, completedCount: 0 })

    const withDone = buildDailyPlan({ missions: [done], suggested: [], accepted: [] })
    expect(withDone).toMatchObject({ committed: [], proposed: [], totalMin: 0, confirmed: false, completedCount: 1 })
  })

  it('ignores trashed missions and uses the default estimate when none is set', () => {
    const trashed = m('trash', { deletedAt: '2026-12-18T00:00:00.000Z' })
    const noEstimate = m('no-est', { estimateMin: null })
    const plan = buildDailyPlan({
      missions: [trashed, noEstimate],
      suggested: [trashed, noEstimate],
      accepted: ['trash'],
    })
    expect(plan.committed).toEqual([])
    expect(plan.proposed.map((x) => x.id)).toEqual(['no-est'])
    expect(plan.proposedMin).toBe(25)
    expect(missionEstimate(noEstimate)).toBe(25)
    expect(missionEstimate(m('ten', { estimateMin: 10 }))).toBe(10)
  })

  it('drops a suggested mission once it is skipped or completed', () => {
    const skipped = m('skipped', { status: 'skipped' })
    const done = m('done', { status: 'completed', completedAt: TODAY })
    const plan = buildDailyPlan({
      missions: [skipped, done],
      suggested: [skipped, done],
      accepted: [],
    })
    expect(plan.proposed).toEqual([])
    expect(plan.committed).toEqual([])
    expect(plan.completedCount).toBe(1)
  })
})
