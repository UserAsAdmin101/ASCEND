import { lazy } from 'react'
/**
 * Pages load per route, so opening the app does not download every section.
 * AppShell and the section layouts stay eager: they render the chrome around
 * the fallback and are small. AppShell owns the Suspense boundary.
 */

export const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)

export const SetupPage = lazy(() => import('../features/onboarding/SetupPage').then((m) => ({ default: m.SetupPage })))

export const CareerOverview = lazy(() =>
  import('../features/career/OverviewTab').then((m) => ({ default: m.OverviewTab })),
)
export const CareerFoundation = lazy(() =>
  import('../features/career/CareerFoundation').then((m) => ({ default: m.CareerFoundation })),
)
export const NetworkingAcademy = lazy(() =>
  import('../features/career/NetworkingAcademy').then((m) => ({ default: m.NetworkingAcademy })),
)
export const CareerLifeGoals = lazy(() =>
  import('../features/career/LifeGoalsTab').then((m) => ({ default: m.LifeGoalsTab })),
)
export const CareerLifeGoalDetail = lazy(() =>
  import('../features/career/LifeGoalDetail').then((m) => ({ default: m.LifeGoalDetail })),
)
export const CareerRoadmap = lazy(() =>
  import('../features/career/RoadmapTab').then((m) => ({ default: m.RoadmapTab })),
)
export const CareerQuarterDetail = lazy(() =>
  import('../features/career/QuarterDetail').then((m) => ({ default: m.QuarterDetail })),
)
export const CareerSkills = lazy(() => import('../features/career/SkillsTab').then((m) => ({ default: m.SkillsTab })))
export const CareerProjects = lazy(() =>
  import('../features/career/ProjectsTab').then((m) => ({ default: m.ProjectsTab })),
)
export const CareerProjectDetail = lazy(() =>
  import('../features/career/ProjectDetail').then((m) => ({ default: m.ProjectDetail })),
)

export const MissionsToday = lazy(() => import('../features/missions/TodayTab').then((m) => ({ default: m.TodayTab })))
export const MissionsUpcoming = lazy(() =>
  import('../features/missions/UpcomingTab').then((m) => ({ default: m.UpcomingTab })),
)
export const MissionsRecurring = lazy(() =>
  import('../features/missions/RecurringTab').then((m) => ({ default: m.RecurringTab })),
)
export const MissionsHabits = lazy(() =>
  import('../features/missions/HabitsTab').then((m) => ({ default: m.HabitsTab })),
)
export const MissionsHistory = lazy(() =>
  import('../features/missions/HistoryTab').then((m) => ({ default: m.HistoryTab })),
)
export const MissionsDetail = lazy(() =>
  import('../features/missions/MissionDetail').then((m) => ({ default: m.MissionDetail })),
)

export const KnowledgePage = lazy(() =>
  import('../features/knowledge/KnowledgePage').then((m) => ({ default: m.KnowledgePage })),
)
export const MusicRoom = lazy(() => import('../features/knowledge/MusicRoom').then((m) => ({ default: m.MusicRoom })))
export const ReadingLibrary = lazy(() => import('../features/knowledge/ReadingLibrary'))
export const LearnHome = lazy(() => import('../features/knowledge/LearnHome').then((m) => ({ default: m.LearnHome })))
export const SubjectPage = lazy(() =>
  import('../features/knowledge/SubjectPage').then((m) => ({ default: m.SubjectPage })),
)
export const LessonPage = lazy(() =>
  import('../features/knowledge/LessonPage').then((m) => ({ default: m.LessonPage })),
)
export const PitchCoachPage = lazy(() =>
  import('../features/knowledge/PitchCoachPage').then((m) => ({ default: m.PitchCoachPage })),
)
export const ReviewPage = lazy(() =>
  import('../features/knowledge/ReviewPage').then((m) => ({ default: m.ReviewPage })),
)

export const FinanceOverview = lazy(() =>
  import('../features/finance/OverviewTab').then((m) => ({ default: m.OverviewTab })),
)
export const FinanceTransactions = lazy(() =>
  import('../features/finance/TransactionsTab').then((m) => ({ default: m.TransactionsTab })),
)
export const FinanceAccounts = lazy(() =>
  import('../features/finance/AccountsTab').then((m) => ({ default: m.AccountsTab })),
)
export const FinanceInvestments = lazy(() =>
  import('../features/finance/InvestmentsTab').then((m) => ({ default: m.InvestmentsTab })),
)
export const FinanceAssetDetail = lazy(() =>
  import('../features/finance/AssetDetail').then((m) => ({ default: m.AssetDetail })),
)
export const FinanceGoals = lazy(() => import('../features/finance/GoalsTab').then((m) => ({ default: m.GoalsTab })))
export const FinanceReports = lazy(() =>
  import('../features/finance/ReportsTab').then((m) => ({ default: m.ReportsTab })),
)

export const AnalyticsXp = lazy(() =>
  import('../features/analytics/XpJournalPage').then((m) => ({ default: m.XpJournalPage })),
)
export const AnalyticsCareer = lazy(() =>
  import('../features/analytics/CareerAnalytics').then((m) => ({ default: m.CareerAnalytics })),
)
export const AnalyticsFinance = lazy(() =>
  import('../features/analytics/FinanceAnalytics').then((m) => ({ default: m.FinanceAnalytics })),
)
export const AnalyticsHabits = lazy(() =>
  import('../features/analytics/HabitsAnalytics').then((m) => ({ default: m.HabitsAnalytics })),
)
export const AnalyticsMonthly = lazy(() =>
  import('../features/analytics/MonthlyReport').then((m) => ({ default: m.MonthlyReport })),
)

export const JournalPage = lazy(() =>
  import('../features/journal/JournalPage').then((m) => ({ default: m.JournalPage })),
)

export const SettingsProfile = lazy(() =>
  import('../features/settings/ProfileSettings').then((m) => ({ default: m.ProfileSettings })),
)
export const SettingsAppearance = lazy(() =>
  import('../features/settings/AppearanceSettings').then((m) => ({ default: m.AppearanceSettings })),
)
export const SettingsBackup = lazy(() =>
  import('../features/settings/BackupSettings').then((m) => ({ default: m.BackupSettings })),
)
export const SettingsTrash = lazy(() =>
  import('../features/settings/TrashSettings').then((m) => ({ default: m.TrashSettings })),
)
export const SettingsStorage = lazy(() =>
  import('../features/settings/StorageSettings').then((m) => ({ default: m.StorageSettings })),
)
export const SettingsAbout = lazy(() =>
  import('../features/settings/AboutSettings').then((m) => ({ default: m.AboutSettings })),
)
export const SettingsUpdates = lazy(() =>
  import('../features/settings/UpdatesSettings').then((m) => ({ default: m.UpdatesSettings })),
)

export const TrainingPage = lazy(() =>
  import('../features/training/TrainingPage').then((m) => ({ default: m.TrainingPage })),
)

export const ExerciseLibraryPage = lazy(() =>
  import('../features/training/ExerciseLibraryPage').then((m) => ({ default: m.ExerciseLibraryPage })),
)
