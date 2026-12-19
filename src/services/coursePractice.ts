import { loadSubject, type Course } from '../content'
import { db, type AscendDB } from '../database/db'
import { createRepos } from '../database/repositories'
import { getSetting, setSetting } from '../database/settings'
import { isBusinessDate } from '../lib/dates'
import { acceptPlanMission } from './dailyPlan'
import { rescheduleMission } from './missionActions'

export const COURSE_PRACTICE_KEY = 'dailyPracticeCourses'
export const NO_COURSE_PRACTICE: string[] = []

export const courseKey = (subjectId: string, courseId: string) => subjectId + '/' + courseId
export const lessonPracticeUrl = (lessonId: string) =>
  '/knowledge/learn/' + lessonId.split('/').map(encodeURIComponent).join('/')

export async function setCoursePractice(key: string, enabled: boolean, database: AscendDB = db) {
  await database.transaction('rw', database.settings, async () => {
    const current = await getSetting(database, COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE)
    const next = enabled ? [...new Set([...current, key])] : current.filter((item) => item !== key)
    await setSetting(database, COURSE_PRACTICE_KEY, next)
  })
}

async function courseFor(key: string): Promise<Course | undefined> {
  const [subjectId, courseId, extra] = key.split('/')
  if (!subjectId || !courseId || extra !== undefined) return
  return (await loadSubject(subjectId))?.courses.find((course) => course.id === courseId)
}

/** One active practice per opted-in course. Never fills missed days. */
export async function ensureCoursePracticeMissions(today: string, database: AscendDB = db) {
  if (!isBusinessDate(today)) return
  const enabled = await getSetting(database, COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE)
  if (enabled.length === 0) return
  // Resolve lazy bundled lesson modules outside the IndexedDB transaction.
  const courses = await Promise.all(enabled.map(async (key) => ({ key, course: await courseFor(key) })))
  const repos = createRepos(database)
  await database.transaction('rw', database.settings, database.missions, database.lessonProgress, async () => {
    const stillEnabled = await getSetting(database, COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE)
    const missions = await database.missions.filter((mission) => Boolean(mission.courseLessonId)).toArray()
    for (const { key, course } of courses) {
      if (!course?.lessons.length || !stillEnabled.includes(key)) continue
      const related = missions.filter((mission) => mission.courseLessonId?.startsWith(key + '/'))
      // A user can skip, trash or reschedule today's slot without it appearing again.
      if (related.some((mission) => mission.scheduledDate === today)) continue
      const open = related.find(
        (mission) => mission.deletedAt === null && (mission.status === 'planned' || mission.status === 'in_progress'),
      )
      if (open) {
        if (open.status === 'planned' && open.scheduledDate < today) {
          await rescheduleMission(open, today, database)
          const moved = (await repos.missions.forDate(today)).find(
            (mission) =>
              mission.courseLessonId === open.courseLessonId && mission.xpSourceId === (open.xpSourceId ?? open.id),
          )
          if (moved) await acceptPlanMission(today, moved.id, database)
        }
        continue
      }
      const progress = await database.lessonProgress.bulkGet(course.lessons.map((lesson) => lesson.id))
      const next = course.lessons.find((_, index) => progress[index]?.status !== 'done' || progress[index]?.deletedAt)
      const lesson = next ?? course.lessons.at(-1)!
      const mission = await repos.missions.create({
        title: (next ? 'Practice: ' : 'Review: ') + lesson.title,
        description: next
          ? 'Open the course lesson and try the practice drill. Write down one thing you improved before finishing.'
          : 'Repeat the final course drill. Note what improved and what you want to work on next.',
        categoryId: null,
        skillId: null,
        templateId: null,
        strategicGoalId: null,
        courseLessonId: lesson.id,
        scheduledDate: today,
        status: 'planned',
        priority: 'medium',
        estimateMin: Math.max(10, lesson.minutes),
        actualMin: 0,
        completionNotes: '',
        completedAt: null,
      })
      await acceptPlanMission(today, mission.id, database)
    }
  })
}
