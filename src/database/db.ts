import Dexie, { type Table } from 'dexie'
import { registerMigrations } from './migrations'
import type * as S from './schema'

export class AscendDB extends Dexie {
  profiles!: Table<S.Profile, string>
  settings!: Table<S.Setting, string>
  categories!: Table<S.Category, string>
  tags!: Table<S.Tag, string>
  careerGoals!: Table<S.CareerGoal, string>
  quarters!: Table<S.Quarter, string>
  milestones!: Table<S.Milestone, string>
  skills!: Table<S.Skill, string>
  skillAssessments!: Table<S.SkillAssessment, string>
  milestoneSkills!: Table<S.MilestoneSkill, string>
  projects!: Table<S.Project, string>
  projectSkills!: Table<S.ProjectSkill, string>
  projectMilestones!: Table<S.ProjectMilestone, string>
  projectTasks!: Table<S.ProjectTask, string>
  missions!: Table<S.Mission, string>
  missionTemplates!: Table<S.MissionTemplate, string>
  studySessions!: Table<S.StudySession, string>
  habits!: Table<S.Habit, string>
  habitLogs!: Table<S.HabitLog, string>
  resources!: Table<S.Resource, string>
  resourceNotes!: Table<S.ResourceNote, string>
  resourceSkills!: Table<S.ResourceSkill, string>
  resourceMilestones!: Table<S.ResourceMilestone, string>
  readingLists!: Table<S.ReadingList, string>
  readingListItems!: Table<S.ReadingListItem, string>
  accounts!: Table<S.Account, string>
  transactions!: Table<S.Transaction, string>
  transferPairs!: Table<S.TransferPair, string>
  investmentAssets!: Table<S.InvestmentAsset, string>
  investmentTransactions!: Table<S.InvestmentTransaction, string>
  valuations!: Table<S.Valuation, string>
  liabilities!: Table<S.Liability, string>
  liabilityPayments!: Table<S.LiabilityPayment, string>
  financialGoals!: Table<S.FinancialGoal, string>
  goalContributions!: Table<S.GoalContribution, string>
  netWorthSnapshots!: Table<S.NetWorthSnapshot, string>
  importBatches!: Table<S.ImportBatch, string>
  journalEntries!: Table<S.JournalEntry, string>
  lessonProgress!: Table<S.LessonProgress, string>
  reviewCards!: Table<S.ReviewCard, string>
  strategicGoals!: Table<S.StrategicGoal, string>
  strategicGoalLinks!: Table<S.StrategicGoalLink, string>
  contextItems!: Table<S.ContextItem, string>
  xpEvents!: Table<S.XpEvent, string>

  constructor(name = 'ascend') {
    super(name)
    registerMigrations(this)
  }
}

export const DEMO_PREVIEW = import.meta.env.MODE === 'demo'
export const db = new AscendDB(DEMO_PREVIEW ? 'ascend-demo-preview' : 'ascend')

/** Every table except settings supports soft delete and appears in Trash. */
export const softDeleteTables = (database: AscendDB): Table<S.BaseRecord, string>[] =>
  database.tables.filter((t) => t.name !== 'settings') as unknown as Table<S.BaseRecord, string>[]
