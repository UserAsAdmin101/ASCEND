import type { Table } from 'dexie'
import type { AscendDB } from './db'
import type { BaseRecord } from './schema'

/**
 * Referential integrity for soft deletes.
 *
 * A delete never leaves live rows pointing at a record that is gone. Every parent
 * with children has one of three decisions, and the choice is deliberate:
 *
 * - block: an account with transactions, a quarter with milestones, a skill with
 *   assessments. The children are records in their own right (money, evidence), so
 *   the user removes or moves them explicitly first.
 * - cascade: a habit with logs, a reading list with items. Those children only mean
 *   something under the parent, so they are trashed with it under the same
 *   `deletedAt` stamp, and a restore brings back exactly that group.
 * - allow: a mission template with generated missions. A generated mission is an
 *   independent record; the template only decides future occurrences.
 *
 * The rules live here rather than in screens so every path (buttons, services,
 * tests) gets the same answer, and Trash's restore stays symmetrical with delete.
 * `pnpm check` runs the tests that pin each rule.
 */

/** Thrown by a blocked delete; the message is written for the person, not the log. */
export class DeleteBlockedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DeleteBlockedError'
  }
}

type Row = BaseRecord & Record<string, unknown>

const tableOf = (database: AscendDB, name: string): Table<Row, string> => database.table(name) as Table<Row, string>

const live = <T extends BaseRecord>(rows: T[]): T[] => rows.filter((r) => r.deletedAt === null)

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

interface BlockRule {
  /** How many live rows point at this record. Zero lets the delete through. */
  references(database: AscendDB, id: string): Promise<number>
  message(n: number): string
}

const BLOCK_RULES: Record<string, BlockRule> = {
  accounts: {
    references: async (database, id) =>
      live([
        ...(await database.transactions.where('accountId').equals(id).toArray()),
        ...(await database.investmentTransactions.toArray()).filter((r) => r.fundingAccountId === id),
        ...(await database.liabilityPayments.toArray()).filter((r) => r.accountId === id),
        ...(await database.goalContributions.toArray()).filter((r) => r.accountId === id),
      ]).length,
    message: (n) =>
      `This account still has ${count(n, 'record')} pointing at it. Move or delete those first, or archive the account instead.`,
  },
  quarters: {
    references: async (database, id) => live(await database.milestones.where('quarterId').equals(id).toArray()).length,
    message: (n) => `This quarter still has ${count(n, 'milestone')}. Delete or move ${n === 1 ? 'it' : 'them'} first.`,
  },
  skills: {
    references: async (database, id) =>
      live(await database.skillAssessments.where('skillId').equals(id).toArray()).length,
    message: (n) =>
      `This skill still has ${count(n, 'assessment')} as evidence. Delete ${n === 1 ? 'it' : 'them'} first, or keep the skill and mark it complete.`,
  },
  careerGoals: {
    references: async (database, id) =>
      live(await database.strategicGoalLinks.where('targetId').equals(id).toArray()).filter(
        (r) => r.targetType === 'career',
      ).length,
    message: (n) => `This career goal is linked to ${count(n, 'strategic goal')}. Remove the link in Life goals first.`,
  },
  financialGoals: {
    references: async (database, id) =>
      live(await database.strategicGoalLinks.where('targetId').equals(id).toArray()).filter(
        (r) => r.targetType === 'financial',
      ).length,
    message: (n) =>
      `This financial goal is linked to ${count(n, 'strategic goal')}. Remove the link in Life goals first.`,
  },
  strategicGoals: {
    references: async (database, id) =>
      live(await database.strategicGoals.where('parentId').equals(id).toArray()).length +
      live(await database.missions.where('strategicGoalId').equals(id).toArray()).length +
      live(await database.milestones.where('strategicGoalId').equals(id).toArray()).length +
      live(await database.projects.where('strategicGoalId').equals(id).toArray()).length +
      live(await database.projectTasks.where('strategicGoalId').equals(id).toArray()).length +
      live(await database.skills.where('strategicGoalId').equals(id).toArray()).length,
    message: (n) =>
      `This goal still has ${count(n, 'linked record')}. Delete, move or unlink ${n === 1 ? 'it' : 'them'} first.`,
  },
}

interface CascadeRule {
  /** The child tables that only mean something under this parent. */
  children: {
    table: string
    /** Every child of one parent, live and trashed, with its own `deletedAt`. */
    rows(database: AscendDB, parentId: string): Promise<BaseRecord[]>
  }[]
}

const CASCADE_RULES: Record<string, CascadeRule> = {
  habits: {
    children: [
      { table: 'habitLogs', rows: async (database, id) => database.habitLogs.where('habitId').equals(id).toArray() },
    ],
  },
  readingLists: {
    children: [
      {
        table: 'readingListItems',
        rows: async (database, id) => database.readingListItems.where('listId').equals(id).toArray(),
      },
    ],
  },
  lessonProgress: {
    children: [
      {
        table: 'reviewCards',
        rows: async (database, id) => database.reviewCards.where('lessonId').equals(id).toArray(),
      },
    ],
  },
  strategicGoals: {
    children: [
      {
        table: 'strategicGoalLinks',
        rows: async (database, id) => database.strategicGoalLinks.where('strategicGoalId').equals(id).toArray(),
      },
    ],
  },
  projects: {
    children: [
      {
        table: 'projectSkills',
        rows: async (database, id) => database.projectSkills.where('projectId').equals(id).toArray(),
      },
      {
        table: 'projectMilestones',
        rows: async (database, id) => database.projectMilestones.where('projectId').equals(id).toArray(),
      },
      {
        table: 'projectTasks',
        rows: async (database, id) => database.projectTasks.where('projectId').equals(id).toArray(),
      },
    ],
  },
  skills: {
    children: [
      {
        table: 'projectSkills',
        rows: async (database, id) => database.projectSkills.where('skillId').equals(id).toArray(),
      },
      {
        table: 'milestoneSkills',
        rows: async (database, id) => database.milestoneSkills.where('skillId').equals(id).toArray(),
      },
    ],
  },
  milestones: {
    children: [
      {
        table: 'projectMilestones',
        rows: async (database, id) => database.projectMilestones.where('milestoneId').equals(id).toArray(),
      },
      {
        table: 'milestoneSkills',
        rows: async (database, id) => database.milestoneSkills.where('milestoneId').equals(id).toArray(),
      },
    ],
  },
}

/**
 * The stamp that marks one delete and the children it took with it. A restore
 * finds that group by comparing stamps, so two deletes must never share one —
 * and an ISO timestamp only counts milliseconds. When this parent already has a
 * child with the current stamp, the new one moves forward until it is its own.
 */
function freshStamp(children: BaseRecord[]): string {
  const taken = new Set(children.map((child) => child.deletedAt))
  const at = Date.now()
  let stamp = new Date(at).toISOString()
  let ahead = 0
  while (taken.has(stamp)) stamp = new Date(at + ++ahead).toISOString()
  return stamp
}

/**
 * Soft-delete one record after checking the rules. Throws `DeleteBlockedError`
 * when live children would be orphaned, and takes cascaded children with it.
 */
export async function softDeleteChecked(database: AscendDB, tableName: string, id: string): Promise<void> {
  const block = BLOCK_RULES[tableName]
  if (block) {
    const n = await block.references(database, id)
    if (n > 0) throw new DeleteBlockedError(block.message(n))
  }

  const table = tableOf(database, tableName)
  const record = await table.get(id)
  if (!record || record.deletedAt !== null) return

  const rule = CASCADE_RULES[tableName]
  const groups = rule
    ? await Promise.all(
        rule.children.map(async (child) => ({ table: child.table, rows: await child.rows(database, id) })),
      )
    : []
  const children = groups.flatMap((group) => group.rows)
  const stamp = freshStamp(children)
  const patch = { deletedAt: stamp, updatedAt: stamp }
  const taken = groups.flatMap((group) =>
    group.rows.filter((child) => child.deletedAt === null).map((child) => ({ table: group.table, id: child.id })),
  )
  if (taken.length === 0) {
    await table.update(id, patch)
    return
  }

  const childTables = [...new Set(groups.map((group) => group.table))].map((name) => tableOf(database, name))
  await database.transaction('rw', [table, ...childTables], async () => {
    for (const child of taken) await tableOf(database, child.table).update(child.id, patch)
    await table.update(id, patch)
  })
}

/** Restore one record, and the children it was cascaded with (same `deletedAt` stamp). */
export async function restoreChecked(database: AscendDB, tableName: string, id: string): Promise<void> {
  const table = tableOf(database, tableName)
  const record = await table.get(id)
  if (!record || record.deletedAt === null) return

  const stamp = record.deletedAt
  const patch = { deletedAt: null, updatedAt: new Date().toISOString() }
  const rule = CASCADE_RULES[tableName]
  const groups = rule
    ? await Promise.all(
        rule.children.map(async (child) => ({ table: child.table, rows: await child.rows(database, id) })),
      )
    : []
  const children = groups.flatMap((group) =>
    group.rows.filter((child) => child.deletedAt === stamp).map((child) => ({ table: group.table, id: child.id })),
  )
  if (children.length === 0) {
    await table.update(id, patch)
    return
  }

  const childTables = [...new Set(groups.map((group) => group.table))].map((name) => tableOf(database, name))
  await database.transaction('rw', [table, ...childTables], async () => {
    for (const child of children) await tableOf(database, child.table).update(child.id, patch)
    await table.update(id, patch)
  })
}

/** The rule as written down, for the Trash screen and for tests. */
export const deleteRule = (tableName: string): 'block' | 'cascade' | 'allow' => {
  if (BLOCK_RULES[tableName]) return 'block'
  if (CASCADE_RULES[tableName]) return 'cascade'
  return 'allow'
}
