import { afterEach, beforeEach, expect, it } from 'vitest'
import { loadSubject } from '../../src/content'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { ensureCoursePracticeMissions, setCoursePractice } from '../../src/services/coursePractice'
import { finishMission, skipMission } from '../../src/services/missionActions'
import { xpTotal } from '../../src/services/xpLedger'

let db: AscendDB
beforeEach(async () => {
  db = new AscendDB('course-practice-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('is opt-in and idempotent, carries one missed lesson forward, and earns one award', async () => {
  await ensureCoursePracticeMissions('2026-12-19', db)
  expect(await db.missions.count()).toBe(0)
  await setCoursePractice('guitar/open-chords', true, db)
  await Promise.all([ensureCoursePracticeMissions('2026-12-19', db), ensureCoursePracticeMissions('2026-12-19', db)])
  expect(await db.missions.count()).toBe(1)
  expect(await xpTotal(db)).toBe(0)
  await ensureCoursePracticeMissions('2026-12-22', db)
  const repos = createRepos(db)
  const today = await repos.missions.forDate('2026-12-22')
  expect(today).toHaveLength(1)
  expect(today[0]?.courseLessonId).toMatch(/^guitar\/open-chords\//)
  expect(await repos.missions.openBefore('2026-12-22')).toHaveLength(0)
  await finishMission(today[0]!, { minutes: 10, notes: 'Practised steadily.' }, db)
  expect(await xpTotal(db)).toBe(10)
  await ensureCoursePracticeMissions('2026-12-22', db)
  expect(await repos.missions.forDate('2026-12-22')).toHaveLength(1)
})

it('moves to the next lesson after checks, respects a skip, and stops future lessons when paused', async () => {
  const guitar = await loadSubject('guitar')
  const lessons = guitar!.courses.find((course) => course.id === 'open-chords')!.lessons
  const first = lessons[0]!
  await setCoursePractice('guitar/open-chords', true, db)
  const now = '2026-12-19T09:00:00.000Z'
  await db.lessonProgress.add({
    id: first.id,
    status: 'done',
    firstViewedAt: now,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  })
  await ensureCoursePracticeMissions('2026-12-19', db)
  const repos = createRepos(db)
  const active = (await repos.missions.forDate('2026-12-19'))[0]!
  expect(active.courseLessonId).toBe(lessons[1]!.id)
  await skipMission(active, db)
  await ensureCoursePracticeMissions('2026-12-19', db)
  expect(await repos.missions.forDate('2026-12-19')).toHaveLength(1)
  await setCoursePractice('guitar/open-chords', false, db)
  await ensureCoursePracticeMissions('2026-12-20', db)
  expect(await repos.missions.forDate('2026-12-20')).toHaveLength(0)
})
