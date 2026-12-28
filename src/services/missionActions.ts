import { normalizeWorkoutTags, suggestWorkoutTags, type WorkoutTag } from '../lib/workoutTags'
import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Mission } from '../database/schema'
import { isBusinessDate, localDate } from '../lib/dates'
import { setSetting } from '../database/settings'
import { relinkCompassPractice } from './careerCompass'
import { relinkNetworkLab } from './networkAcademy'
import { awardMissionCompletionXp } from './xpLedger'
import type { TimerState } from './calculations/missions'

export const TIMER_KEY = 'activeTimer'

/** Logs activity that already happened. It is a mission, not a scheduled task or a study session. */
export async function logCompletedActivity(
  input: {
    title: string
    minutes: number
    categoryId?: string | null
    strategicGoalId?: string | null
    timezone: string
    workoutTags?: WorkoutTag[]
  },
  database: AscendDB = defaultDb,
  now = new Date(),
): Promise<Mission> {
  const title = input.title.trim()
  if (!title || title.length > 120) throw new Error('Enter an activity of 1 to 120 characters.')
  if (!Number.isInteger(input.minutes) || input.minutes < 0 || input.minutes > 1440)
    throw new Error('Enter a whole number from 0 to 1440 minutes.')
  const repos = createRepos(database)
  return database.transaction(
    'rw',
    database.missions,
    database.categories,
    database.strategicGoals,
    database.xpEvents,
    async () => {
      if (input.categoryId && (await repos.categories.get(input.categoryId))?.type !== 'mission')
        throw new Error('That category is no longer available. Choose another category.')
      if (input.strategicGoalId && !(await repos.strategicGoals.get(input.strategicGoalId)))
        throw new Error('That life goal is no longer available. Choose another goal.')
      const mission = await repos.missions.create({
        title,
        description: '',
        categoryId: input.categoryId || null,
        skillId: null,
        templateId: null,
        strategicGoalId: input.strategicGoalId || null,
        scheduledDate: localDate(now, input.timezone),
        status: 'completed',
        priority: 'medium',
        estimateMin: null,
        actualMin: input.minutes,
        workoutTags: normalizeWorkoutTags(input.workoutTags ?? suggestWorkoutTags(title)),
        completionNotes: '',
        completedAt: now.toISOString(),
      })
      if (input.minutes > 0) await awardMissionCompletionXp(mission, now.toISOString(), database)
      return mission
    },
  )
}

/** Completes a mission, records a study session for the minutes spent, and clears its timer. */
export async function finishMission(
  mission: Mission,
  input: { minutes: number; notes: string; startedAt?: string },
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const now = new Date()
  const minutes = Math.max(0, Math.round(input.minutes))
  await database.transaction(
    'rw',
    database.missions,
    database.studySessions,
    database.settings,
    database.xpEvents,
    async () => {
      const current = await repos.missions.get(mission.id)
      if (!current || (current.status !== 'planned' && current.status !== 'in_progress')) return
      mission = current
      if (minutes > 0) {
        await repos.studySessions.create({
          skillId: mission.skillId,
          missionId: mission.id,
          startTime: input.startedAt ?? new Date(now.getTime() - minutes * 60_000).toISOString(),
          endTime: now.toISOString(),
          durationSec: minutes * 60,
          notes: input.notes,
        })
      }
      await repos.missions.update(mission.id, {
        status: 'completed',
        completedAt: now.toISOString(),
        completionNotes: input.notes,
        actualMin: mission.actualMin + minutes,
      })
      await awardMissionCompletionXp(mission, now.toISOString(), database)
      const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
      if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
    },
  )
}

/** The original stays in history as "rescheduled"; a fresh copy is planned for the new date. */
export async function rescheduleMission(
  mission: Mission,
  newDate: string,
  database: AscendDB = defaultDb,
): Promise<void> {
  if (!isBusinessDate(newDate)) throw new Error('Choose a valid date.')
  const repos = createRepos(database)
  await database.transaction('rw', database.missions, database.settings, async () => {
    const current = await repos.missions.get(mission.id)
    if (!current || (current.status !== 'planned' && current.status !== 'in_progress')) return
    if (newDate === current.scheduledDate) return
    mission = current
    await repos.missions.update(mission.id, { status: 'rescheduled', completedAt: null })
    const replacement = await repos.missions.create({
      title: mission.title,
      description: mission.description,
      categoryId: mission.categoryId,
      skillId: mission.skillId,
      templateId: mission.templateId,
      strategicGoalId: mission.strategicGoalId ?? null,
      ...(mission.projectTaskId ? { projectTaskId: mission.projectTaskId } : {}),
      xpSourceId: mission.xpSourceId ?? mission.id,
      ...(mission.courseLessonId ? { courseLessonId: mission.courseLessonId } : {}),
      scheduledDate: newDate,
      status: 'planned',
      priority: mission.priority,
      estimateMin: mission.estimateMin,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
    await relinkCompassPractice(database, mission.id, replacement.id)
    await relinkNetworkLab(database, mission.id, replacement.id)
    const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
    if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
  })
}

export async function skipMission(mission: Mission, database: AscendDB = defaultDb): Promise<void> {
  const repos = createRepos(database)
  await database.transaction('rw', database.missions, database.settings, async () => {
    const current = await repos.missions.get(mission.id)
    if (!current || (current.status !== 'planned' && current.status !== 'in_progress')) return
    await repos.missions.update(mission.id, { status: 'skipped', completedAt: null })
    const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
    if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
  })
}

/**
 * Changes only the optional life goal and skill links of a live mission. Every other
 * field (date, recurrence template, status, estimate) stays as it was. Null clears a link.
 */
export async function updateMissionLinks(
  id: string,
  patch: { strategicGoalId?: string | null; skillId?: string | null },
  database: AscendDB = defaultDb,
): Promise<boolean> {
  const repos = createRepos(database)
  const mission = await repos.missions.get(id)
  if (!mission) return false
  const next: { strategicGoalId?: string | null; skillId?: string | null } = {}
  if (patch.strategicGoalId !== undefined) next.strategicGoalId = patch.strategicGoalId || null
  if (patch.skillId !== undefined) next.skillId = patch.skillId || null
  if (Object.keys(next).length === 0) return true
  await repos.missions.update(id, next)
  return true
}
