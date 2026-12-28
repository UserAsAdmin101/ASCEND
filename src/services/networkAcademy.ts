import { z } from 'zod'
import { db, type AscendDB } from '../database/db'
import { createRepos } from '../database/repositories'
import { getSetting, setSetting } from '../database/settings'
import { isBusinessDate } from '../lib/dates'
import { networkLabs, type NetworkLab } from '../features/career/networkLabs'
import { acceptPlanMission } from './dailyPlan'

export const NETWORK_ACADEMY_KEY = 'careerNetworkingAcademy.v1'
const sessionSchema = z.object({
  missionId: z.string().min(1),
  proof: z.string().max(2500).optional(),
  assessedAt: z.string().optional(),
})
type Session = z.infer<typeof sessionSchema>

export async function loadNetworkAcademy(database: AscendDB = db) {
  const raw = await getSetting(database, NETWORK_ACADEMY_KEY, {})
  return z.record(z.string(), sessionSchema).parse(raw)
}

function passed(lab: NetworkLab, state: Record<string, Session>) {
  return lab.prerequisites.every((id) => Boolean(state[id]?.assessedAt))
}

export function recommendedNetworkLabs(gaps: string[], state: Record<string, Session>) {
  return gaps.flatMap((skill) => {
    const lab = networkLabs.find(
      (candidate) => candidate.skill === skill && !state[candidate.id]?.assessedAt && passed(candidate, state),
    )
    return lab ? [lab] : []
  })
}

function findLab(id: string) {
  const lab = networkLabs.find((entry) => entry.id === id)
  if (!lab) throw new Error('Unknown networking lab.')
  return lab
}

export async function scheduleNetworkLab(id: string, date: string, database: AscendDB = db) {
  const lab = findLab(id)
  if (!isBusinessDate(date)) throw new Error('Choose a valid mission date.')
  const repos = createRepos(database)
  return database.transaction('rw', database.settings, database.missions, async () => {
    const state = await loadNetworkAcademy(database)
    if (!passed(lab, state)) throw new Error('Finish the prerequisite labs before adding this one.')
    const previous = state[id]
    let xpSourceId: string | undefined
    if (previous) {
      const mission = await repos.missions.get(previous.missionId)
      if (mission && !['skipped', 'rescheduled'].includes(mission.status)) return mission
      if (previous.assessedAt) throw new Error('This lab already has saved evidence.')
      xpSourceId = mission?.xpSourceId ?? previous.missionId
    }
    const mission = await repos.missions.create({
      title: 'Networking lab: ' + lab.title,
      description: lab.task + ' Save your assessment and lab evidence in Career Compass → Networking Academy.',
      categoryId: null,
      skillId: null,
      templateId: null,
      strategicGoalId: null,
      scheduledDate: date,
      status: 'planned',
      priority: 'medium',
      estimateMin: lab.minutes,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
      ...(xpSourceId ? { xpSourceId } : {}),
    })
    await setSetting(database, NETWORK_ACADEMY_KEY, { ...state, [id]: { missionId: mission.id } })
    await acceptPlanMission(date, mission.id, database)
    return mission
  })
}

export async function saveNetworkAssessment(id: string, answer: string, evidence: string, database: AscendDB = db) {
  const lab = findLab(id)
  const proof = evidence.trim()
  if (proof.length < 25 || proof.length > 2500)
    throw new Error('Describe the observed result and your reasoning (25–2,500 characters).')
  const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')
  if (normalize(answer) !== normalize(lab.answer))
    throw new Error('Not quite. Recheck the supplied fixture and try again.')
  return database.transaction('rw', database.settings, database.missions, async () => {
    const state = await loadNetworkAcademy(database)
    const previous = state[id]
    const mission = previous && (await createRepos(database).missions.get(previous.missionId))
    if (!mission || ['skipped', 'rescheduled'].includes(mission.status))
      throw new Error('Add the lab to your plan first.')
    if (previous.assessedAt) return
    await setSetting(database, NETWORK_ACADEMY_KEY, {
      ...state,
      [id]: { ...previous, proof, assessedAt: new Date().toISOString() },
    })
  })
}

export async function relinkNetworkLab(database: AscendDB, oldId: string, newId: string) {
  const state = await loadNetworkAcademy(database)
  const matching = Object.entries(state).find(([, entry]) => entry.missionId === oldId)
  if (matching)
    await setSetting(database, NETWORK_ACADEMY_KEY, {
      ...state,
      [matching[0]]: { ...matching[1], missionId: newId },
    })
}
