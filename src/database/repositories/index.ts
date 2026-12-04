import type { AscendDB } from '../db'
import { db } from '../db'
import type { Mission, MissionStatus } from '../schema'
import { createRepository } from './base'

export function createRepos(database: AscendDB) {
  const missions = createRepository(database.missions)
  return {
    profiles: createRepository(database.profiles),
    categories: createRepository(database.categories),
    tags: createRepository(database.tags),
    careerGoals: createRepository(database.careerGoals),
    quarters: createRepository(database.quarters),
    milestones: createRepository(database.milestones),
    skills: createRepository(database.skills),
    skillAssessments: createRepository(database.skillAssessments),
    projects: createRepository(database.projects),
    studySessions: createRepository(database.studySessions),
    habits: createRepository(database.habits),
    missionTemplates: createRepository(database.missionTemplates),
    habitLogs: createRepository(database.habitLogs),
    resources: createRepository(database.resources),
    resourceNotes: createRepository(database.resourceNotes),
    resourceSkills: createRepository(database.resourceSkills),
    resourceMilestones: createRepository(database.resourceMilestones),
    readingLists: createRepository(database.readingLists),
    readingListItems: createRepository(database.readingListItems),
    accounts: createRepository(database.accounts),
    transactions: createRepository(database.transactions),
    transferPairs: createRepository(database.transferPairs),
    investmentAssets: createRepository(database.investmentAssets),
    investmentTransactions: createRepository(database.investmentTransactions),
    valuations: createRepository(database.valuations),
    liabilities: createRepository(database.liabilities),
    liabilityPayments: createRepository(database.liabilityPayments),
    financialGoals: createRepository(database.financialGoals),
    goalContributions: createRepository(database.goalContributions),
    netWorthSnapshots: createRepository(database.netWorthSnapshots),
    importBatches: createRepository(database.importBatches),
    journalEntries: createRepository(database.journalEntries),
    missions: {
      ...missions,
      async forDate(date: string): Promise<Mission[]> {
        const rows = await database.missions.where('scheduledDate').equals(date).toArray()
        return rows.filter((m) => m.deletedAt === null)
      },
      async setStatus(id: string, status: MissionStatus): Promise<void> {
        await missions.update(id, {
          status,
          completedAt: status === 'completed' ? new Date().toISOString() : null,
        })
      },
    },
  }
}

export type Repos = ReturnType<typeof createRepos>
export const repos = createRepos(db)
