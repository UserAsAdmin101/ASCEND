import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { setSetting } from '../../src/database/settings'
import { ensureRecurringInstances } from '../../src/services/recurrence'
import {
  finishMission,
  rescheduleMission,
  skipMission,
  TIMER_KEY,
  updateMissionLinks,
} from '../../src/services/missionActions'

let n = 0
let db: AscendDB
let repos: Repos
const base = {
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  scheduledDate: '2026-11-17',
  status: 'planned' as const,
  priority: 'medium' as const,
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
}

beforeEach(async () => {
  db = new AscendDB(`m-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('recurring missions', () => {
  it('generates instances idempotently and never regenerates deleted ones', async () => {
    await repos.missionTemplates.create({
      title: 'Japanese',
      categoryId: null,
      priority: 'medium',
      estimateMin: 20,
      recurrenceRule: 'weekdays',
      active: true,
    })
    // 2026-11-17 (Tue) through 2026-11-24 (Tue): Tue Wed Thu Fri Mon Tue = 6 weekdays
    expect(await ensureRecurringInstances(db, '2026-11-17', 7)).toBe(6)
    expect(await ensureRecurringInstances(db, '2026-11-17', 7)).toBe(0)
    const all = await repos.missions.list()
    await repos.missions.softDelete(all[0]!.id)
    expect(await ensureRecurringInstances(db, '2026-11-17', 7)).toBe(0)
  })
  it('skips inactive templates', async () => {
    await repos.missionTemplates.create({
      title: 'x',
      categoryId: null,
      priority: 'low',
      estimateMin: null,
      recurrenceRule: 'daily',
      active: false,
    })
    expect(await ensureRecurringInstances(db, '2026-11-17', 7)).toBe(0)
  })
})

describe('mission actions', () => {
  it('finishing records a study session, adds time and clears the timer', async () => {
    const mission = await repos.missions.create({ ...base, title: 'Subnetting', skillId: 'skill-1' })
    await setSetting(db, TIMER_KEY, {
      missionId: mission.id,
      firstStartedAt: '',
      accumulatedSec: 0,
      runningSince: null,
    })
    await finishMission(mission, { minutes: 45, notes: 'Did VLSM' }, db)
    const done = await repos.missions.get(mission.id)
    expect(done).toMatchObject({ status: 'completed', actualMin: 45, completionNotes: 'Did VLSM' })
    const sessions = await repos.studySessions.list()
    expect(sessions).toHaveLength(1)
    expect(sessions[0]).toMatchObject({ skillId: 'skill-1', missionId: mission.id, durationSec: 2700 })
    expect((await db.settings.get(TIMER_KEY))?.value).toBeNull()
  })
  it('finishing with zero minutes records no session', async () => {
    const mission = await repos.missions.create({ ...base, title: 'x' })
    await finishMission(mission, { minutes: 0, notes: '' }, db)
    expect(await repos.studySessions.list()).toHaveLength(0)
  })
  it('rescheduling keeps the original in history and plans a copy', async () => {
    const mission = await repos.missions.create({ ...base, title: 'Lab', strategicGoalId: 'sg-1' })
    await rescheduleMission(mission, '2026-11-20', db)
    const all = await repos.missions.list()
    expect(all.find((x) => x.id === mission.id)?.status).toBe('rescheduled')
    const copy = all.filter((x) => x.scheduledDate === '2026-11-20' && x.status === 'planned')
    expect(copy).toHaveLength(1)
    expect(copy[0]?.strategicGoalId).toBe('sg-1')
  })
  it('finds only live unfinished missions from previous days', async () => {
    const earlier = await repos.missions.create({ ...base, title: 'Earlier' })
    await repos.missions.create({ ...base, title: 'Today', scheduledDate: '2026-11-18' })
    await repos.missions.create({ ...base, title: 'Done', status: 'completed' })
    const removed = await repos.missions.create({ ...base, title: 'Removed', status: 'in_progress' })
    await repos.missions.softDelete(removed.id)
    expect((await repos.missions.openBefore('2026-11-18')).map((m) => m.id)).toEqual([earlier.id])
    await skipMission(earlier, db)
    expect(await repos.missions.openBefore('2026-11-18')).toEqual([])
  })
  it('skipped missions stay recorded and are not overdue', async () => {
    const mission = await repos.missions.create({ ...base, title: 'x' })
    await skipMission(mission, db)
    expect((await repos.missions.get(mission.id))?.status).toBe('skipped')
  })
  it('edits only the goal and skill links and leaves recurrence and date alone', async () => {
    const template = await repos.missionTemplates.create({
      title: 'Daily drill',
      categoryId: null,
      priority: 'medium',
      estimateMin: 20,
      recurrenceRule: 'daily',
      active: true,
    })
    const mission = await repos.missions.create({
      ...base,
      title: 'Drill',
      templateId: template.id,
      scheduledDate: '2026-11-18',
      estimateMin: 20,
    })

    expect(await updateMissionLinks(mission.id, { strategicGoalId: 'sg-1', skillId: 'skill-1' }, db)).toBe(true)
    let saved = (await repos.missions.get(mission.id))!
    expect(saved).toMatchObject({
      strategicGoalId: 'sg-1',
      skillId: 'skill-1',
      templateId: template.id,
      scheduledDate: '2026-11-18',
      estimateMin: 20,
    })

    // Clearing a link is allowed: small tasks do not need a goal.
    expect(await updateMissionLinks(mission.id, { strategicGoalId: null }, db)).toBe(true)
    saved = (await repos.missions.get(mission.id))!
    expect(saved.strategicGoalId).toBeNull()
    expect(saved.skillId).toBe('skill-1')
    expect(saved.templateId).toBe(template.id)

    expect(await updateMissionLinks('missing', { strategicGoalId: 'sg-1' }, db)).toBe(false)
  })
  it('keeps recurrence generation working after a mission link edit', async () => {
    await repos.missionTemplates.create({
      title: 'Japanese',
      categoryId: null,
      priority: 'medium',
      estimateMin: 20,
      recurrenceRule: 'daily',
      active: true,
    })
    await ensureRecurringInstances(db, '2026-11-17', 2)
    const first = (await repos.missions.list()).find((m) => m.scheduledDate === '2026-11-17')!
    await updateMissionLinks(first.id, { strategicGoalId: 'sg-1', skillId: 'skill-1' }, db)
    expect(await ensureRecurringInstances(db, '2026-11-17', 2)).toBe(0)
    expect(await repos.missions.list()).toHaveLength(3)
    expect((await repos.missions.get(first.id))?.strategicGoalId).toBe('sg-1')
  })
})
