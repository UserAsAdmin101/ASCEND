import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Mission } from '../database/schema'
import { isBusinessDate } from '../lib/dates'

export const isOpenTaskMission = (mission: Mission) => mission.status === 'planned' || mission.status === 'in_progress'

/**
 * Schedule one open work session for a live project task. A concurrent click or
 * tab gets the existing session, including a trashed session that can be restored.
 * Completing a mission logs work; it never marks the project task done.
 */
export async function convertTaskToMission(
  taskId: string,
  input: { scheduledDate: string },
  database: AscendDB = defaultDb,
): Promise<Mission | null> {
  if (!isBusinessDate(input.scheduledDate)) throw new Error('Choose a valid date for the mission.')
  const repos = createRepos(database)
  return database.transaction('rw', database.projectTasks, database.projects, database.missions, async () => {
    const task = await repos.projectTasks.get(taskId)
    if (!task) return null
    const project = await repos.projects.get(task.projectId)
    if (!project) return null
    const existing = await database.missions.where('projectTaskId').equals(task.id).filter(isOpenTaskMission).first()
    if (existing) return existing
    if (task.status === 'done') return null
    return repos.missions.create({
      title: task.title,
      description: `From project: ${project.title}`,
      categoryId: null,
      skillId: null,
      templateId: null,
      strategicGoalId: task.strategicGoalId ?? project.strategicGoalId ?? null,
      projectTaskId: task.id,
      scheduledDate: input.scheduledDate,
      status: 'planned',
      priority: 'medium',
      estimateMin: null,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
  })
}
