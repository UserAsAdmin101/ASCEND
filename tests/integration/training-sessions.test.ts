import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import {
  completeTrainingSet,
  finishTraining,
  readTraining,
  saveTrainingRoutine,
  startTraining,
  starterRoutine,
} from '../../src/services/trainingSessions'

let db: AscendDB
const t = new Date('2026-12-18T10:00:00Z').getTime()
beforeEach(async () => {
  db = new AscendDB('guided-training-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('saves sets once, persists rest across reload and finishes as one mission and award', async () => {
  await saveTrainingRoutine(starterRoutine, db)
  await Promise.all([startTraining(starterRoutine, db, t), startTraining(starterRoutine, db, t)])
  const { active } = await readTraining(db)
  expect(active?.targets?.[0]).toEqual([8, 8, 8])
  expect(active?.id).toBeTruthy()
  const id = active!.id
  await Promise.all([completeTrainingSet(id, 0, 0, 8, db, t + 1000), completeTrainingSet(id, 0, 0, 8, db, t + 1000)])
  const current = (await readTraining(db)).active
  expect(current?.sets[0]).toEqual([8])
  expect(current?.restUntil).toBe(t + 91000)
  await completeTrainingSet(id, 0, 1, 8, db, t + 110000)
  await completeTrainingSet(id, 0, 2, 7, db, t + 180000)
  const [first, second] = await Promise.all([
    finishTraining(id, 'Asia/Kolkata', db, t + 240000),
    finishTraining(id, 'Asia/Kolkata', db, t + 240000),
  ])
  expect(first).toBe(second)
  expect(await db.missions.count()).toBe(1)
  expect(await db.xpEvents.count()).toBe(1)
  const done = await readTraining(db)
  expect(done.active).toBeNull()
  expect(done.last?.sets[0]).toEqual([8, 8, 7])
  await startTraining(starterRoutine, db, t + 300000, done.last)
  expect((await readTraining(db)).active?.targets?.[0]).toEqual([8, 8, 8])
})
