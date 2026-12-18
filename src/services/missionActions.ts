import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Mission } from '../database/schema'
import { setSetting } from '../database/settings'
import type { TimerState } from './calculations/missions'

export const TIMER_KEY = 'activeTimer'

/** Completes a mission, records a study session for the minutes spent, and clears its timer. */
export async function finishMission(
  mission: Mission,
  input: { minutes: number; notes: string; startedAt?: string },
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const now = new Date()
  const minutes = Math.max(0, Math.round(input.minutes))
  await database.transaction('rw', database.missions, database.studySessions, database.settings, async () => {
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
    const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
    if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
  })
}

/** The original stays in history as "rescheduled"; a fresh copy is planned for the new date. */
export async function rescheduleMission(
  mission: Mission,
  newDate: string,
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  await database.transaction('rw', database.missions, database.settings, async () => {
    await repos.missions.update(mission.id, { status: 'rescheduled', completedAt: null })
    await repos.missions.create({
      title: mission.title,
      description: mission.description,
      categoryId: mission.categoryId,
      skillId: mission.skillId,
      templateId: mission.templateId,
      strategicGoalId: mission.strategicGoalId ?? null,
      scheduledDate: newDate,
      status: 'planned',
      priority: mission.priority,
      estimateMin: mission.estimateMin,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
    const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
    if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
  })
}

export async function skipMission(mission: Mission, database: AscendDB = defaultDb): Promise<void> {
  await createRepos(database).missions.update(mission.id, { status: 'skipped', completedAt: null })
  const timer = (await database.settings.get(TIMER_KEY))?.value as TimerState | null | undefined
  if (timer?.missionId === mission.id) await setSetting(database, TIMER_KEY, null)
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
