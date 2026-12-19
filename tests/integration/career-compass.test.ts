import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { addCompassPractice, COMPASS_KEY, PRACTICES } from '../../src/services/careerCompass'
import { finishMission, rescheduleMission } from '../../src/services/missionActions'

let database: AscendDB

beforeEach(async () => {
  database = new AscendDB('career-compass-test')
  await database.open()
})

afterEach(async () => {
  await database.delete()
})

it('creates at most one Compass practice per focus per day even across concurrent saves', async () => {
  const [a, b] = await Promise.all([
    addCompassPractice('infra', PRACTICES[0], '2026-12-19', database),
    addCompassPractice('infra', PRACTICES[1], '2026-12-19', database),
  ])
  expect(a.id).toBe(b.id)
  expect(await createRepos(database).missions.list()).toHaveLength(1)
})

it('keeps the Compass link and evidence after rescheduling', async () => {
  const mission = await addCompassPractice('infra', PRACTICES[0], '2026-12-19', database)
  await rescheduleMission(mission, '2026-12-20', database)
  const replacement = (await createRepos(database).missions.forDate('2026-12-20'))[0]!
  expect(replacement.id).not.toBe(mission.id)
  await finishMission(replacement, { minutes: 20, notes: 'Compared DNS answers.' }, database)
  expect((await database.settings.get(COMPASS_KEY))?.value).toEqual([
    { focus: 'infra', practice: PRACTICES[0].id, missionId: replacement.id },
  ])
  const duplicate = await addCompassPractice('infra', PRACTICES[0], '2026-12-21', database)
  expect(duplicate).toMatchObject({ id: replacement.id, status: 'completed', completionNotes: 'Compared DNS answers.' })
})
