import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { addCompassPractice, PRACTICES } from '../../src/services/careerCompass'
import { finishMission, logCompletedActivity, rescheduleMission, skipMission } from '../../src/services/missionActions'
import { missionXpLevel, xpTotal } from '../../src/services/xpLedger'

let db: AscendDB
beforeEach(async () => {
  db = new AscendDB('mission-xp-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('awards once even if completion races, is reopened, or is moved and completed again', async () => {
  const repos = createRepos(db)
  const original = await addCompassPractice('infra', PRACTICES[0], '2026-12-19', db)
  expect(await xpTotal(db)).toBe(0)
  await Promise.all([
    finishMission(original, { minutes: 20, notes: 'Done' }, db),
    finishMission(original, { minutes: 20, notes: 'Done' }, db),
  ])
  expect(await xpTotal(db)).toBe(10)
  await repos.missions.setStatus(original.id, 'planned')
  await rescheduleMission(original, '2026-12-20', db)
  const moved = (await repos.missions.forDate('2026-12-20'))[0]!
  await finishMission(moved, { minutes: 5, notes: 'Checked again' }, db)
  expect(await xpTotal(db)).toBe(10)
  expect(await db.xpEvents.count()).toBe(1)
})

it('awards completed activity, not skipped plans, and advances levels at 100 XP', async () => {
  const planned = await addCompassPractice('infra', PRACTICES[0], '2026-12-19', db)
  await skipMission(planned, db)
  expect(await xpTotal(db)).toBe(0)
  const entry = await logCompletedActivity({ title: 'Exercise', minutes: 30, timezone: 'Asia/Kolkata' }, db)
  expect(entry.status).toBe('completed')
  expect(await xpTotal(db)).toBe(10)
  expect(missionXpLevel(90)).toEqual({ level: 1, progress: 90, remaining: 10 })
  expect(missionXpLevel(100)).toEqual({ level: 2, progress: 0, remaining: 100 })
})
