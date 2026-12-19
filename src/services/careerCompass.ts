import { db } from '../database/db'
import { createRepos } from '../database/repositories'
import { setSetting } from '../database/settings'
import { acceptPlanMission } from './dailyPlan'

export const COMPASS_KEY = 'careerCompassPractice'

export const TRACKS = ['Application Support', 'NOC / Network Support', 'Junior Sysadmin'] as const

export const PRACTICES = [
  {
    id: 'dns',
    title: 'Document a DNS troubleshooting case',
    minutes: 20,
    proof: 'Write down the symptom, the lookup result, and the fix in a practice environment.',
    why: 'DNS diagnosis transfers across application, network and infrastructure support.',
    tracks: TRACKS,
  },
  {
    id: 'logs',
    title: 'Trace an application startup error',
    minutes: 20,
    proof: 'Capture a sample error, the configuration change, and a successful retry using dummy data.',
    why: 'A before-and-after error trail demonstrates repeatable diagnosis.',
    tracks: [TRACKS[0], TRACKS[2]],
  },
  {
    id: 'access',
    title: 'Build a user-access troubleshooting checklist',
    minutes: 15,
    proof: 'Document three checks and when to escalate, using a test account or mock ticket.',
    why: 'A clear escalation checklist helps both support and infrastructure teams.',
    tracks: [TRACKS[0], TRACKS[2]],
  },
] as const

type Practice = (typeof PRACTICES)[number]
export interface PracticeEntry {
  focus: string
  practice: Practice['id']
  missionId: string
}
export const NO_PRACTICE: PracticeEntry[] = []

export async function addCompassPractice(focus: string, practice: Practice, date: string, database = db) {
  const repos = createRepos(database)
  return database.transaction('rw', database.settings, database.missions, async () => {
    const entries = ((await database.settings.get(COMPASS_KEY))?.value as PracticeEntry[] | undefined) ?? []
    for (const entry of entries) {
      if (entry.focus !== focus) continue
      const mission = await repos.missions.get(entry.missionId)
      if (mission?.scheduledDate === date && !['skipped', 'rescheduled'].includes(mission.status)) return mission
      if (entry.practice === practice.id && mission?.status === 'completed') return mission
    }
    const mission = await repos.missions.create({
      title: practice.title,
      description: practice.proof,
      categoryId: null,
      skillId: null,
      templateId: null,
      strategicGoalId: null,
      scheduledDate: date,
      status: 'planned',
      priority: 'medium',
      estimateMin: practice.minutes,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
    await setSetting(database, COMPASS_KEY, [...entries, { focus, practice: practice.id, missionId: mission.id }])
    await acceptPlanMission(date, mission.id, database)
    return mission
  })
}

/** Move the Compass link together with the mission inside the reschedule transaction. */
export async function relinkCompassPractice(database: typeof db, oldId: string, newId: string) {
  const entries = (await database.settings.get(COMPASS_KEY))?.value as PracticeEntry[] | undefined
  if (entries?.some((entry) => entry.missionId === oldId)) {
    await setSetting(
      database,
      COMPASS_KEY,
      entries.map((entry) => (entry.missionId === oldId ? { ...entry, missionId: newId } : entry)),
    )
  }
}
