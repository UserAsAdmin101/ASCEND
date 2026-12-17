import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import { syncLinks } from './links'

/**
 * Makes one project point at exactly `wanted` skills.
 * Existing link rows are restored instead of duplicated, and removed rows go to Trash.
 */
export async function setProjectSkills(
  projectId: string,
  wanted: string[],
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const rows = (await repos.projectSkills.list({ includeDeleted: true })).filter((r) => r.projectId === projectId)
  await syncLinks({
    rows,
    targetOf: (r) => r.skillId,
    wanted,
    create: (skillId) => repos.projectSkills.create({ projectId, skillId }),
    softDelete: (id) => repos.projectSkills.softDelete(id),
    restore: (id) => repos.projectSkills.restore(id),
  })
}

/**
 * Makes one project point at exactly `wanted` milestones.
 * Existing link rows are restored instead of duplicated, and removed rows go to Trash.
 */
export async function setProjectMilestones(
  projectId: string,
  wanted: string[],
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const rows = (await repos.projectMilestones.list({ includeDeleted: true })).filter((r) => r.projectId === projectId)
  await syncLinks({
    rows,
    targetOf: (r) => r.milestoneId,
    wanted,
    create: (milestoneId) => repos.projectMilestones.create({ projectId, milestoneId }),
    softDelete: (id) => repos.projectMilestones.softDelete(id),
    restore: (id) => repos.projectMilestones.restore(id),
  })
}
