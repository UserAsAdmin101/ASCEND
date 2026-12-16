import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { StrategicGoal, StrategicGoalTarget } from '../database/schema'
import { syncLinks } from './links'

type GoalTree = Pick<StrategicGoal, 'id' | 'parentId'>[]

/** Every goal that sits under `id`, directly or through other goals. */
export function descendantsOf(goals: GoalTree, id: string): Set<string> {
  const out = new Set<string>()
  const queue = [id]
  while (queue.length) {
    const parent = queue.pop()!
    for (const g of goals) {
      if (g.parentId === parent && !out.has(g.id)) {
        out.add(g.id)
        queue.push(g.id)
      }
    }
  }
  return out
}

/** True when making `parentId` the parent of `goalId` would put a goal under itself. */
export function wouldCycle(goals: GoalTree, goalId: string, parentId: string): boolean {
  return goalId === parentId || descendantsOf(goals, goalId).has(parentId)
}

/**
 * Makes one strategic goal point at exactly `wanted` domain goals of one kind.
 * Existing link rows are restored instead of duplicated, and removed rows go to Trash.
 */
export async function setGoalLinks(
  strategicGoalId: string,
  targetType: StrategicGoalTarget,
  wanted: string[],
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const rows = (await repos.strategicGoalLinks.list({ includeDeleted: true })).filter(
    (r) => r.strategicGoalId === strategicGoalId && r.targetType === targetType,
  )
  await syncLinks({
    rows,
    targetOf: (r) => r.targetId,
    wanted,
    create: (targetId) => repos.strategicGoalLinks.create({ strategicGoalId, targetType, targetId }),
    softDelete: (id) => repos.strategicGoalLinks.softDelete(id),
    restore: (id) => repos.strategicGoalLinks.restore(id),
  })
}
