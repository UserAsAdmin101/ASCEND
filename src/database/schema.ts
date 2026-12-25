import type { WorkoutTag } from '../lib/workoutTags'
export interface BaseRecord {
  id: string
  createdAt: string
  updatedAt: string
  /** null while active; set when soft-deleted. Nothing is physically removed in normal use. */
  deletedAt: string | null
}
export type NewRecord<T extends BaseRecord> = Omit<T, keyof BaseRecord>

/** Settings are configuration key/values and are not soft-deleted. */
export interface Setting {
  key: string
  value: unknown
}

export interface Profile extends BaseRecord {
  displayName: string
}

export type CategoryType = 'mission' | 'skill' | 'resource' | 'habit' | 'expense' | 'income'
export interface Category extends BaseRecord {
  name: string
  type: CategoryType
}
export interface Tag extends BaseRecord {
  name: string
}

export type GoalStatus = 'active' | 'paused' | 'achieved' | 'dropped'
export interface CareerGoal extends BaseRecord {
  title: string
  targetDate: string | null
  status: GoalStatus
  notes: string
}

export interface Quarter extends BaseRecord {
  year: number
  quarter: 1 | 2 | 3 | 4
  title: string
  startDate: string
  endDate: string
  objectives: string
  assessmentCriteria: string
  status: 'planned' | 'active' | 'completed'
}

export interface Milestone extends BaseRecord {
  quarterId: string
  title: string
  status: 'todo' | 'in_progress' | 'done'
  dueDate: string | null
  /** Life goal this milestone works toward. Absent on rows written before schema 8; treat it as null. */
  strategicGoalId?: string | null
}
export type SkillLevel = 1 | 2 | 3 | 4 | 5 | 6
export interface Skill extends BaseRecord {
  name: string
  categoryId: string | null
  currentLevel: SkillLevel
  targetLevel: SkillLevel
  status: 'not_started' | 'in_progress' | 'completed'
  /** Life goal this skill works toward. Absent on rows written before schema 8; treat it as null. */
  strategicGoalId?: string | null
}
export interface SkillAssessment extends BaseRecord {
  skillId: string
  score: number
  evidence: string
  date: string
}
export interface MilestoneSkill extends BaseRecord {
  milestoneId: string
  skillId: string
}

export interface Project extends BaseRecord {
  title: string
  description: string
  status: 'planned' | 'in_progress' | 'review' | 'completed'
  startDate: string | null
  deadline: string | null
  repoUrl: string
  notes: string
  /** Life goal this project works toward. Absent on rows written before schema 8; treat it as null. */
  strategicGoalId?: string | null
}
export interface ProjectSkill extends BaseRecord {
  projectId: string
  skillId: string
}
export interface ProjectMilestone extends BaseRecord {
  projectId: string
  milestoneId: string
}
export interface ProjectTask extends BaseRecord {
  projectId: string
  title: string
  status: 'todo' | 'done'
  /** Life goal this task works toward. Absent on rows written before schema 8; treat it as null. */
  strategicGoalId?: string | null
  /** UTC ISO time the task was marked done, or null when it is open. Absent on rows written before schema 10. */
  completedAt?: string | null
}

export type MissionStatus = 'planned' | 'in_progress' | 'completed' | 'skipped' | 'rescheduled'
export type Priority = 'low' | 'medium' | 'high'
export interface Mission extends BaseRecord {
  title: string
  description: string
  categoryId: string | null
  skillId: string | null
  templateId: string | null
  /** Life goal this mission works toward. Absent on rows written before schema 7; treat it as null. */
  strategicGoalId?: string | null
  /** Optional source task. Older copies are not inferred from their titles. */
  projectTaskId?: string | null
  /** Original mission ID if rescheduled. Moving a mission never creates another XP award. */
  xpSourceId?: string
  /** Full bundled lesson ID for an opt-in course practice mission. */
  courseLessonId?: string
  workoutTags?: WorkoutTag[]
  scheduledDate: string
  status: MissionStatus
  priority: Priority
  estimateMin: number | null
  actualMin: number
  completionNotes: string
  completedAt: string | null
}
export interface MissionTemplate extends BaseRecord {
  title: string
  categoryId: string | null
  priority: Priority
  estimateMin: number | null
  recurrenceRule: string
  active: boolean
}

export interface StudySession extends BaseRecord {
  skillId: string | null
  missionId: string | null
  startTime: string
  endTime: string | null
  durationSec: number
  notes: string
}

export interface Habit extends BaseRecord {
  name: string
  unit: 'minutes' | 'pages' | 'sessions'
  targetPerWeek: number | null
}
export interface HabitLog extends BaseRecord {
  habitId: string
  date: string
  amount: number
  notes: string
}

export type ResourceType =
  'website' | 'video' | 'course' | 'documentation' | 'pdf' | 'book' | 'note' | 'exercise' | 'repository'
export type ResourceStatus = 'to_learn' | 'in_progress' | 'completed' | 'archived'
export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export interface Resource extends BaseRecord {
  title: string
  description: string
  type: ResourceType
  /** http(s) link, or empty when the material is a book or local file. */
  url: string
  categoryId: string | null
  difficulty: Difficulty
  status: ResourceStatus
  /** 0 = unrated, otherwise 1 to 5. */
  rating: number
  bookmarked: boolean
  progressPct: number
}
export interface ResourceNote extends BaseRecord {
  resourceId: string
  content: string
}
export interface ResourceSkill extends BaseRecord {
  resourceId: string
  skillId: string
}
export interface ResourceMilestone extends BaseRecord {
  resourceId: string
  milestoneId: string
}
export interface ReadingList extends BaseRecord {
  name: string
  description: string
}
export interface ReadingListItem extends BaseRecord {
  listId: string
  resourceId: string
  position: number
}

/* ---------- Finance (schema 3). All money is integer paise. ---------- */
export type AccountType = 'cash' | 'bank' | 'savings' | 'emergency_fund' | 'wallet'
export interface Account extends BaseRecord {
  name: string
  type: AccountType
  /** Balance before the first recorded transaction, in paise. */
  openingBalance: number
  archived: boolean
  notes: string
}

export type TransactionType = 'income' | 'expense' | 'transfer_out' | 'transfer_in'
export interface Transaction extends BaseRecord {
  accountId: string
  type: TransactionType
  /** Always positive, in paise. The type decides the direction. */
  amount: number
  /** Local date, YYYY-MM-DD. */
  date: string
  categoryId: string | null
  paymentMethod: string
  description: string
  notes: string
  recurring: boolean
  importBatchId: string | null
}
export interface TransferPair extends BaseRecord {
  sourceTransactionId: string
  destinationTransactionId: string
}

export type AssetType = 'stock' | 'mutual_fund' | 'etf' | 'fixed_deposit' | 'other'
export interface InvestmentAsset extends BaseRecord {
  name: string
  type: AssetType
  symbol: string
  platform: string
  notes: string
}
export type InvestmentTxType = 'buy' | 'sell' | 'dividend'
export interface InvestmentTransaction extends BaseRecord {
  assetId: string
  type: InvestmentTxType
  /** Micro-units (1e-6). Zero for dividends. */
  quantity: number
  /** 1e-4 rupees per unit. Zero for dividends. */
  price: number
  /** Cash amount in paise (cost for a buy, proceeds for a sell, payout for a dividend). */
  amount: number
  date: string
  /** Account the cash moved from or to. Null when it is not tracked in an account. */
  fundingAccountId: string | null
  notes: string
}
export interface Valuation extends BaseRecord {
  assetId: string
  valuationDate: string
  marketValue: number
  notes: string
}

export interface Liability extends BaseRecord {
  name: string
  /** Amount owed when it was recorded, in paise. Payments reduce it. */
  outstandingAmount: number
  interestRate: number | null
  notes: string
}
export interface LiabilityPayment extends BaseRecord {
  liabilityId: string
  date: string
  amount: number
  accountId: string | null
}

export interface FinancialGoal extends BaseRecord {
  title: string
  targetAmount: number
  targetDate: string | null
  priority: Priority
  /** "contributions" sums goal contributions; "account" uses the linked account balance. */
  source: 'contributions' | 'account'
  accountId: string | null
  notes: string
}
export interface GoalContribution extends BaseRecord {
  goalId: string
  date: string
  amount: number
  accountId: string | null
}
export interface NetWorthSnapshot extends BaseRecord {
  date: string
  assets: number
  liabilities: number
  netWorth: number
  estimated: boolean
}
export interface ImportBatch extends BaseRecord {
  fileName: string
  importedAt: string
  imported: number
  skipped: number
  rejected: number
}

/* ---------- Journal (schema 4). Private, local records. ---------- */
export type JournalType = 'daily' | 'weekly' | 'monthly'
export type JournalTag = 'achievement' | 'challenge' | 'lesson' | 'career' | 'financial'
export interface JournalEntry extends BaseRecord {
  /** Period key: the day (daily), the first day of the week (weekly) or the first of the month (monthly). */
  date: string
  type: JournalType
  title: string
  content: string
  /** Answers to the optional prompts, keyed by prompt id. */
  prompts: Record<string, string>
  tags: JournalTag[]
}

/* ---------- Learning (schema 5). Lesson content is code; only progress and review cards are stored. ---------- */
export type LessonProgressStatus = 'in_progress' | 'done'
/** One row per lesson opened. The record `id` is the lesson id, so a duplicate row is impossible. */
export interface SpeakingAttempt {
  at: string
  language: 'en' | 'hi'
  seconds: number
  target: number
  checked: number[]
  total: number
}

export interface LessonProgress extends BaseRecord {
  speakingAttempts?: SpeakingAttempt[]
  status: LessonProgressStatus
  firstViewedAt: string
  completedAt: string | null
}
export type ReviewResult = 'again' | 'hard' | 'good'
/** One row per check answered in a lesson. Stores the schedule, never the question text. */
export interface ReviewCard extends BaseRecord {
  lessonId: string
  checkId: string
  /** 0 to 4: the position in the interval table. */
  step: number
  /** Local date YYYY-MM-DD. */
  dueDate: string
  reps: number
  lapses: number
  lastResult: ReviewResult | null
  lastReviewedAt: string | null
}

/* ---------- Strategic goals (schema 6). One goal layer across life domains. Domain goals are linked, never moved. ---------- */
export type LifeDomain = 'career' | 'finance' | 'learning' | 'health' | 'relationships' | 'personal' | 'other'
export interface StrategicGoal extends BaseRecord {
  title: string
  description: string
  domain: LifeDomain
  priority: Priority
  targetDate: string | null
  status: GoalStatus
  successCriteria: string
  /** Another strategic goal this one sits under, or null for a top-level goal. */
  parentId: string | null
}
export type StrategicGoalTarget = 'career' | 'financial'
/** Join row: a strategic goal points at an existing career or financial goal. */
export interface StrategicGoalLink extends BaseRecord {
  strategicGoalId: string
  targetType: StrategicGoalTarget
  targetId: string
}

/* ---------- Personal context (schema 11). User-controlled facts; inferences stay marked until confirmed. ---------- */
export type ContextKind = 'ambition' | 'constraint' | 'strength' | 'responsibility'
/** Where the text came from: the user typed it, or ASCEND suggested it from local records. */
export type ContextSource = 'user' | 'inferred'
export interface ContextItem extends BaseRecord {
  kind: ContextKind
  title: string
  detail: string
  /** True only when the user typed it or pressed Confirm. Inferred rows stay false until then. */
  confirmed: boolean
  source: ContextSource
  /** UTC ISO time the user confirmed it, or null while it is an unconfirmed inference. */
  confirmedAt: string | null
}

/* ---------- XP ledger (schema 12). Append-only: totals are always derived from these rows. ---------- */
export type XpReason =
  | 'mission_completed'
  | 'focused_practice'
  | 'assessment'
  | 'project_milestone'
  | 'habit_consistency'
  | 'manual_adjustment'
  | 'reversal'
export type XpSourceType = 'mission' | 'studySession' | 'skillAssessment' | 'milestone' | 'habitLog'
export interface XpEvent extends BaseRecord {
  /** Whole XP points. Negative for a reversal or a negative manual adjustment. */
  amount: number
  reason: XpReason
  /** Rule version that produced the amount; raise it when the rule's numbers change. */
  ruleVersion: number
  /** Record that caused the event, or null for a manual adjustment. */
  sourceType: XpSourceType | null
  sourceId: string | null
  /** Actual completion when a reschedule chain shares one award key. */
  completedMissionId?: string
  /** UTC ISO time the work happened (not when the row was written). */
  occurredAt: string
  /** Id of the event this row reverses or corrects, or null. */
  reversalOf: string | null
  /** Free-text audit note, such as why a manual correction was made. */
  note: string
  /** Idempotency key: one row per key, so a repeated completion cannot grant XP twice. */
  dedupeKey: string
}
