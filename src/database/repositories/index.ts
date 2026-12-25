import type { AscendDB } from '../db'
import { db } from '../db'
import { restoreChecked, softDeleteChecked } from '../integrity'
import type { LessonProgress, Mission, MissionStatus, NewRecord, ReviewCard, XpEvent } from '../schema'
import { createRepository } from './base'

export function createRepos(database: AscendDB) {
  const missions = createRepository(database.missions)
  const progress = database.lessonProgress
  const cards = database.reviewCards
  return {
    profiles: createRepository(database.profiles),
    categories: createRepository(database.categories),
    tags: createRepository(database.tags),
    careerGoals: createRepository(database.careerGoals),
    quarters: createRepository(database.quarters),
    milestones: createRepository(database.milestones),
    skills: createRepository(database.skills),
    skillAssessments: createRepository(database.skillAssessments),
    milestoneSkills: createRepository(database.milestoneSkills),
    projects: createRepository(database.projects),
    projectSkills: createRepository(database.projectSkills),
    projectMilestones: createRepository(database.projectMilestones),
    projectTasks: createRepository(database.projectTasks),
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
    strategicGoals: createRepository(database.strategicGoals),
    strategicGoalLinks: createRepository(database.strategicGoalLinks),
    contextItems: createRepository(database.contextItems),
    xpEvents: {
      ...createRepository(database.xpEvents),
      /** Append-only: rows are never edited. Record a reversal event instead. */
      async update(_id: string, _patch: Partial<NewRecord<XpEvent>>): Promise<void> {
        throw new Error('XP events are append-only. Record a reversal instead.')
      },
    },
    lessonProgress: {
      table: progress,
      /** Live progress for one lesson, or undefined when it was never opened (or is in Trash). */
      async get(id: string): Promise<LessonProgress | undefined> {
        const row = await progress.get(id)
        return row && row.deletedAt === null ? row : undefined
      },
      /** Live progress rows for a subject, by the lesson-id prefix. */
      async forSubject(subjectId: string): Promise<LessonProgress[]> {
        const rows = await progress.where('id').startsWith(`${subjectId}/`).toArray()
        return rows.filter((row) => row.deletedAt === null)
      },
      /** Soft delete; the integrity rules cascade the lesson's review cards with it. */
      async softDelete(id: string): Promise<void> {
        await softDeleteChecked(database, 'lessonProgress', id)
      },
      async restore(id: string): Promise<void> {
        await restoreChecked(database, 'lessonProgress', id)
      },
      async purge(id: string): Promise<void> {
        await progress.delete(id)
      },
    },
    reviewCards: {
      ...createRepository(database.reviewCards),
      /** Every card of one lesson, live and trashed, so a reset can start fresh. */
      async forLesson(lessonId: string): Promise<ReviewCard[]> {
        return cards.where('lessonId').equals(lessonId).toArray()
      },
      /** Live cards due on or before `today`, by the `dueDate` index, oldest first. */
      async due(today: string): Promise<ReviewCard[]> {
        const rows = await cards.where('dueDate').belowOrEqual(today).toArray()
        return rows
          .filter((card) => card.deletedAt === null)
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt))
      },
    },
    missions: {
      ...missions,
      async forDate(date: string): Promise<Mission[]> {
        const rows = await database.missions.where('scheduledDate').equals(date).toArray()
        return rows.filter((m) => m.deletedAt === null)
      },
      async workoutsBetween(start: string, end: string): Promise<Mission[]> {
        return database.missions
          .where('scheduledDate')
          .between(start, end, true, true)
          .filter(
            (mission) =>
              mission.deletedAt === null && mission.status === 'completed' && Boolean(mission.workoutTags?.length),
          )
          .toArray()
      },
      async openBefore(date: string): Promise<Mission[]> {
        return database.missions
          .where('scheduledDate')
          .below(date)
          .filter((m) => m.deletedAt === null && (m.status === 'planned' || m.status === 'in_progress'))
          .toArray()
      },
      async setStatus(id: string, status: MissionStatus): Promise<boolean> {
        return database.transaction('rw', database.missions, async () => {
          const mission = await missions.get(id)
          if (!mission) return false
          if (status === 'planned' && mission.projectTaskId) {
            const other = await database.missions
              .where('projectTaskId')
              .equals(mission.projectTaskId)
              .filter((m) => m.id !== id && (m.status === 'planned' || m.status === 'in_progress'))
              .first()
            if (other) return false
          }
          await missions.update(id, {
            status,
            completedAt: status === 'completed' ? new Date().toISOString() : null,
          })
          return true
        })
      },
    },
  }
}

export type Repos = ReturnType<typeof createRepos>
export const repos = createRepos(db)
