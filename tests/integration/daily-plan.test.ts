import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { getSetting, setSetting } from '../../src/database/settings'
import {
  acceptPlanMission,
  buildDailyPlan,
  buildAdaptiveDailyPlan,
  confirmDailyPlan,
  planAcceptedIds,
  reopenDailyPlan,
} from '../../src/services/dailyPlan'
import { skipMission } from '../../src/services/missionActions'
import { suggestMissions } from '../../src/services/calculations/missions'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`daily-plan-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const TODAY = '2026-12-18'

const mission = (title: string, over: Record<string, unknown> = {}) =>
  repos.missions.create({
    title,
    description: '',
    categoryId: null,
    skillId: null,
    templateId: null,
    strategicGoalId: null,
    scheduledDate: TODAY,
    status: 'planned',
    priority: 'medium',
    estimateMin: 30,
    actualMin: 0,
    completionNotes: '',
    completedAt: null,
    ...over,
  })

describe('daily plan confirmation', () => {
  it('starts empty and does not write until the user acts', async () => {
    expect(await getSetting(db, 'dailyPlan', null)).toBeNull()
    expect(planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY)).toEqual([])
    expect(await db.settings.toArray()).toHaveLength(0)
  })

  it('accepts suggested missions one by one and as a group, without duplicates', async () => {
    await acceptPlanMission(TODAY, 'm1', db)
    await acceptPlanMission(TODAY, 'm1', db)
    expect(await getSetting(db, 'dailyPlan', null)).toEqual({ date: TODAY, accepted: ['m1'] })

    await confirmDailyPlan(TODAY, ['m1', 'm2', '', 'm3'], db)
    expect(await getSetting(db, 'dailyPlan', null)).toEqual({ date: TODAY, accepted: ['m1', 'm2', 'm3'] })
  })

  it('drops tomorrow what was accepted today, and ignores invalid dates', async () => {
    await acceptPlanMission(TODAY, 'm1', db)
    expect(planAcceptedIds(await getSetting(db, 'dailyPlan', null), '2026-12-19')).toEqual([])

    await acceptPlanMission('not-a-date', 'm2', db)
    await confirmDailyPlan('', ['m3'], db)
    expect(await getSetting(db, 'dailyPlan', null)).toEqual({ date: TODAY, accepted: ['m1'] })
  })

  it('reopening clears today’s accepted list', async () => {
    await confirmDailyPlan(TODAY, ['m1', 'm2'], db)
    await reopenDailyPlan(db)
    expect(await getSetting(db, 'dailyPlan', null)).toBeNull()
  })

  it('builds a confirmed plan from real suggestions and updates the workload after an edit or skip', async () => {
    const a = await mission('Practice subnetting', { estimateMin: 30 })
    const b = await mission('Read notes', { estimateMin: 20 })
    const all = await repos.missions.forDate(TODAY)
    const first = suggestMissions(all, 60)
    expect(first.suggested.map((m) => m.id).sort()).toEqual([a.id, b.id].sort())

    // Nothing is committed before the user accepts anything.
    let plan = buildDailyPlan({
      missions: await repos.missions.forDate(TODAY),
      suggested: first.suggested,
      accepted: planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY),
    })
    expect(plan.committed).toEqual([])
    expect(plan.proposed).toHaveLength(2)
    expect(plan.totalMin).toBe(50)
    expect(plan.confirmed).toBe(false)

    // Accept one item.
    await acceptPlanMission(TODAY, a.id, db)
    plan = buildDailyPlan({
      missions: await repos.missions.forDate(TODAY),
      suggested: first.suggested,
      accepted: planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY),
    })
    expect(plan.committed.map((m) => m.id)).toEqual([a.id])
    expect(plan.proposed.map((m) => m.id)).toEqual([b.id])

    // Edit the suggested mission's estimate.
    await repos.missions.update(b.id, { estimateMin: 15 })
    // Skip the other one.
    await skipMission(b, db)
    const after = await repos.missions.forDate(TODAY)
    const nextSuggestions = suggestMissions(after, 60)
    expect(nextSuggestions.suggested.map((m) => m.id)).toEqual([a.id])
    plan = buildDailyPlan({
      missions: after,
      suggested: nextSuggestions.suggested,
      accepted: planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY),
    })
    expect(plan.proposed).toEqual([])
    expect(plan.confirmed).toBe(true)
    expect(plan.totalMin).toBe(30)
  })

  it('confirming all suggested missions confirms the plan', async () => {
    const a = await mission('A', { estimateMin: 20 })
    const b = await mission('B', { estimateMin: 25 })
    const all = await repos.missions.forDate(TODAY)
    const suggestion = suggestMissions(all, 60)
    await confirmDailyPlan(
      TODAY,
      suggestion.suggested.map((m) => m.id),
      db,
    )
    const plan = buildDailyPlan({
      missions: all,
      suggested: suggestion.suggested,
      accepted: planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY),
    })
    expect(plan.committed.map((m) => m.id).sort()).toEqual([a.id, b.id].sort())
    expect(plan.proposed).toEqual([])
    expect(plan.totalMin).toBe(45)
    expect(plan.confirmed).toBe(true)
  })

  it('keeps the daily plan through a backup and restore', async () => {
    await acceptPlanMission(TODAY, 'm1', db)
    const { createBackup, restoreBackup, validateBackup } = await import('../../src/services/backup/backup')
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    const valid = await validateBackup(backup, db)
    expect(valid.ok).toBe(true)

    await reopenDailyPlan(db)
    await restoreBackup(db, backup)
    expect(await getSetting(db, 'dailyPlan', null)).toEqual({ date: TODAY, accepted: ['m1'] })

    // A restored plan from an old day is still ignored.
    await setSetting(db, 'dailyPlan', { date: '2026-12-17', accepted: ['old'] })
    expect(planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY)).toEqual([])
  })
})

it('adapts suggestions without mutating saved commitments, statuses or XP', async () => {
  const committed = await mission('Committed', { estimateMin: 20 })
  const fit = await mission('Fits', { estimateMin: 10 })
  const tooLong = await mission('Too long', { estimateMin: 25, priority: 'high' })
  await acceptPlanMission(TODAY, committed.id, db)
  const accepted = planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY)
  const before = await repos.missions.forDate(TODAY)
  const makePlan = (availableMin: number) => buildAdaptiveDailyPlan({ missions: before, availableMin, accepted })
  expect(makePlan(30).proposed).toEqual([fit])
  expect(makePlan(10)).toMatchObject({ committed: [committed], overBudgetMin: 10, proposed: [] })
  expect(await repos.missions.forDate(TODAY)).toEqual(before)
  expect(await getSetting(db, 'dailyPlan', null)).toEqual({ date: TODAY, accepted: [committed.id] })
  expect(await db.xpEvents.toArray()).toEqual([])
  await confirmDailyPlan(
    TODAY,
    makePlan(30).proposed.map((m) => m.id),
    db,
  )
  const confirmed = buildAdaptiveDailyPlan({
    missions: await repos.missions.forDate(TODAY),
    availableMin: 30,
    accepted: planAcceptedIds(await getSetting(db, 'dailyPlan', null), TODAY),
  })
  expect(confirmed.committed.map((m) => m.id).sort()).toEqual([committed.id, fit.id].sort())
  expect(confirmed.proposed).toEqual([])
  expect(confirmed.totalMin).toBe(30)
  expect(confirmed.noFit).toBe(true)
  expect(confirmed.confirmed).toBe(true)
  expect(await repos.missions.get(tooLong.id)).toMatchObject({ status: 'planned' })
  expect(await db.xpEvents.toArray()).toEqual([])
})
