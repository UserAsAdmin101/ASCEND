import type Dexie from 'dexie'
import type { Transaction } from 'dexie'

export interface Migration {
  /** Equals the Dexie version number and the schemaVersion written to settings and backups. */
  version: number
  stores: Record<string, string | null>
  upgrade?: (tx: Transaction) => void | Promise<void>
}

/**
 * Append-only. Never edit a released migration: add a new one with a higher version
 * and a test against a fixture of the previous version.
 */
export const migrations: Migration[] = [
  {
    version: 1,
    stores: {
      profiles: 'id',
      settings: 'key',
      categories: 'id, type',
      tags: 'id, name',
      careerGoals: 'id, status',
      quarters: 'id, [year+quarter]',
      milestones: 'id, quarterId, status',
      skills: 'id, categoryId',
      skillAssessments: 'id, skillId, date',
      milestoneSkills: 'id, milestoneId, skillId',
      projects: 'id, status',
      projectSkills: 'id, projectId, skillId',
      projectTasks: 'id, projectId, status',
      missions: 'id, scheduledDate, status, skillId, categoryId',
      missionTemplates: 'id',
      studySessions: 'id, skillId, missionId, startTime',
      habits: 'id',
      habitLogs: 'id, habitId, date',
    },
  },
  {
    // V0.4: Knowledge base. Only adds tables, so existing data is untouched.
    version: 2,
    stores: {
      resources: 'id, type, status, categoryId',
      resourceNotes: 'id, resourceId',
      resourceSkills: 'id, resourceId, skillId',
      resourceMilestones: 'id, resourceId, milestoneId',
      readingLists: 'id',
      readingListItems: 'id, listId, resourceId',
    },
  },
  {
    // V0.5: Finance. Only adds tables, so existing data is untouched.
    version: 3,
    stores: {
      accounts: 'id',
      transactions: 'id, accountId, date, type, categoryId, importBatchId',
      transferPairs: 'id, sourceTransactionId, destinationTransactionId',
      investmentAssets: 'id, type',
      investmentTransactions: 'id, assetId, date',
      valuations: 'id, assetId, valuationDate',
      liabilities: 'id',
      liabilityPayments: 'id, liabilityId',
      financialGoals: 'id',
      goalContributions: 'id, goalId',
      netWorthSnapshots: 'id, date',
      importBatches: 'id',
    },
  },
  {
    // V0.6: Journal. Only adds a table, so existing data is untouched.
    version: 4,
    stores: { journalEntries: 'id, date, type' },
  },
  {
    // Learning knowledge base (docs/LEARNING-KB.md). Only adds tables, so existing data is untouched.
    // `lessonProgress` is keyed by the lesson id; a card is unique per (lesson, check).
    version: 5,
    stores: {
      lessonProgress: 'id, status, completedAt',
      reviewCards: 'id, lessonId, dueDate, &[lessonId+checkId]',
    },
  },
  {
    // V0.8 strategic-goal layer. Only adds tables; existing career and financial goals stay where they are.
    version: 6,
    stores: {
      strategicGoals: 'id, status, domain, parentId',
      strategicGoalLinks: 'id, strategicGoalId, targetType, targetId',
    },
  },
  {
    // V0.8 mission-to-life-goal link (task V080-004). Adds one index; old mission rows keep their fields and mean no link.
    version: 7,
    stores: {
      missions: 'id, scheduledDate, status, skillId, categoryId, strategicGoalId',
    },
  },
  {
    // V0.8 milestone, project, project-task and skill links to a life goal (task V080-004). Indexes only; old rows mean no link.
    version: 8,
    stores: {
      milestones: 'id, quarterId, status, strategicGoalId',
      projects: 'id, status, strategicGoalId',
      projectTasks: 'id, projectId, status, strategicGoalId',
      skills: 'id, categoryId, strategicGoalId',
    },
  },
  {
    // V0.8 project-to-milestone links (task V080-004). Only adds a join table; existing data is untouched.
    version: 9,
    stores: {
      projectMilestones: 'id, projectId, milestoneId',
    },
  },
  {
    // V0.8 project task completion date (task V080-005). Adds no store or index; old task rows have no completedAt and count as open or done without a date.
    version: 10,
    stores: {},
  },
  {
    // V0.8 personal context record (task V080-008). Adds one new table; existing data is untouched.
    version: 11,
    stores: {
      contextItems: 'id, kind, confirmed, source',
    },
  },
  {
    // V0.9 XP ledger (task V090-001). Adds one new table and a unique dedupe key; existing data is untouched.
    version: 12,
    stores: {
      xpEvents: 'id, reason, sourceType, sourceId, occurredAt, reversalOf, &dedupeKey',
    },
  },
  {
    version: 13,
    stores: {
      missions: 'id, scheduledDate, status, skillId, categoryId, strategicGoalId, projectTaskId',
    },
  },
]

export const SCHEMA_VERSION = migrations[migrations.length - 1]!.version

export function registerMigrations(db: Dexie): void {
  for (const m of migrations) {
    const version = db.version(m.version).stores(m.stores)
    if (m.upgrade) version.upgrade(m.upgrade)
  }
}
