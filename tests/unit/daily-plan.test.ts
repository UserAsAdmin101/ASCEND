import { describe, expect, it } from 'vitest'
import {
  buildAdaptiveDailyPlan,
  buildDailyPlan,
  cleanDailyPlan,
  missionEstimate,
  planAcceptedIds,
} from '../../src/services/dailyPlan'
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

describe('adaptive daily plan', () => {
  it('reserves accepted work before proposing more missions, without duplicate commitments', () => {
    const accepted = m('accepted', { estimateMin: 20, priority: 'low' })
    const fit = m('fit', { estimateMin: 10 })
    const tooLong = m('long', { estimateMin: 25, priority: 'high' })
    const plan = buildAdaptiveDailyPlan({
      missions: [accepted, fit, tooLong],
      availableMin: 30,
      accepted: ['accepted', 'accepted'],
    })
    expect(plan.committed).toEqual([accepted])
    expect(plan.proposed).toEqual([fit])
    expect(plan).toMatchObject({
      committedMin: 20,
      proposedMin: 10,
      totalMin: 30,
      budgetMin: 30,
      remainingMin: 10,
      unusedMin: 0,
      overBudgetMin: 0,
      noFit: false,
    })
  })

  it('reserves in-progress work even without an acceptance and keeps commitments when the budget shrinks', () => {
    const accepted = m('accepted', { estimateMin: 20 })
    const running = m('running', { status: 'in_progress', estimateMin: 10 })
    const candidate = m('next', { estimateMin: 10 })
    const missions = [accepted, running, candidate]
    const input = { missions, accepted: ['accepted'] }
    expect(buildAdaptiveDailyPlan({ ...input, availableMin: 40 }).proposed).toEqual([candidate])
    const squeezed = buildAdaptiveDailyPlan({ ...input, availableMin: 15 })
    expect(squeezed.committed).toEqual([accepted, running])
    expect(squeezed.proposed).toEqual([])
    expect(squeezed).toMatchObject({
      budgetMin: 15,
      remainingMin: 0,
      unusedMin: 0,
      overBudgetMin: 15,
      totalMin: 30,
      noFit: true,
    })
    expect(buildAdaptiveDailyPlan({ ...input, availableMin: 30 }).proposed).toEqual([])
    expect(missions).toEqual([accepted, running, candidate])
    expect(input.accepted).toEqual(['accepted'])
  })

  it('never offers an oversized fallback, including for a tiny or invalid budget', () => {
    const missions = [m('long', { estimateMin: 20 })]
    for (const availableMin of [0, -15, NaN, Infinity, -Infinity, 1, 19.9]) {
      const plan = buildAdaptiveDailyPlan({ missions, availableMin, accepted: [] })
      expect(plan.proposed).toEqual([])
      expect(plan.totalMin).toBe(0)
      expect(plan.noFit).toBe(true)
      expect(plan.remainingMin).toBe(Number.isFinite(availableMin) ? Math.max(0, Math.floor(availableMin)) : 0)
    }
    expect(buildAdaptiveDailyPlan({ missions, availableMin: 20.9, accepted: [] }).totalMin).toBe(20)
  })

  it('ignores completed, skipped, trashed and rescheduled work even when accepted', () => {
    const candidate = m('candidate', { estimateMin: null })
    const completed = m('completed', { status: 'completed' })
    const skipped = m('skipped', { status: 'skipped' })
    const trashed = m('trashed', { deletedAt: TODAY })
    const rescheduled = m('rescheduled', { status: 'rescheduled' })
    const plan = buildAdaptiveDailyPlan({
      missions: [candidate, completed, skipped, trashed, rescheduled],
      availableMin: 30,
      accepted: ['completed', 'skipped', 'trashed', 'rescheduled', 'missing'],
    })
    expect(plan.committed).toEqual([])
    expect(plan.proposed).toEqual([candidate])
    expect(plan).toMatchObject({ remainingMin: 30, unusedMin: 5, overBudgetMin: 0, totalMin: 25, completedCount: 1 })
  })

  it('distinguishes no open work from work that cannot fit', () => {
    const empty = buildAdaptiveDailyPlan({ missions: [], availableMin: 30, accepted: [] })
    expect(empty).toMatchObject({ noFit: false, confirmed: false, remainingMin: 30, unusedMin: 30 })
    const candidate = m('long')
    const plan = buildAdaptiveDailyPlan({ missions: [candidate], availableMin: 10, accepted: [] })
    expect(plan).toMatchObject({ noFit: true, confirmed: false, remainingMin: 10, unusedMin: 10 })
  })

  it('preserves planning style, energy, quiet hours and priority-area ordering within the remaining budget', () => {
    const accepted = m('accepted', { estimateMin: 20 })
    const short = m('quick', { estimateMin: 10, priority: 'low' })
    const long = m('deep', { estimateMin: 25, priority: 'high' })
    const priorityArea = m('priority', { estimateMin: 25, priority: 'low', strategicGoalId: 'career' })
    const input = { missions: [accepted, short, long, priorityArea], availableMin: 45, accepted: ['accepted'] }
    expect(buildAdaptiveDailyPlan(input).proposed).toEqual([long])
    expect(buildAdaptiveDailyPlan({ ...input, options: { style: 'deep' } }).proposed).toEqual([long])
    expect(buildAdaptiveDailyPlan({ ...input, options: { style: 'quick' } }).proposed).toEqual([short])
    expect(buildAdaptiveDailyPlan({ ...input, options: { energy: 'low' } }).proposed).toEqual([short])
    expect(buildAdaptiveDailyPlan({ ...input, options: { quiet: true } }).proposed).toEqual([short])
    expect(
      buildAdaptiveDailyPlan({ ...input, options: { priorityGoalIds: ['career'], energy: 'low' } }).proposed,
    ).toEqual([priorityArea])
  })
})
