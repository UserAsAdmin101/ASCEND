import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Mission } from '../database/schema'

const DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Turns one live project task into a planned mission on `scheduledDate`.
 *
 * The mission copies the task title and its life goal. When the task has no
 * life goal, it takes the project's life goal. The task stays as it is.
 * Returns null when the task is missing or in Trash.
 */
export async function convertTaskToMission(
  taskId: string,
  input: { scheduledDate: string },
  database: AscendDB = defaultDb,
): Promise<Mission | null> {
  if (!DATE.test(input.scheduledDate)) throw new Error('Choose a valid date for the mission.')
  const repos = createRepos(database)
  const task = await repos.projectTasks.get(taskId)
  if (!task) return null
  const project = await repos.projects.get(task.projectId)
  return repos.missions.create({
    title: task.title,
    description: project ? `From project: ${project.title}` : '',
    categoryId: null,
    skillId: null,
    templateId: null,
    strategicGoalId: task.strategicGoalId ?? project?.strategicGoalId ?? null,
    scheduledDate: input.scheduledDate,
    status: 'planned',
    priority: 'medium',
    estimateMin: null,
    actualMin: 0,
    completionNotes: '',
    completedAt: null,
  })
}
