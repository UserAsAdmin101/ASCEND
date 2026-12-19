import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from '../components/layout/AppShell'
import { RouteError } from '../components/layout/RouteError'
import { AnalyticsLayout } from '../features/analytics/AnalyticsLayout'
import { CareerLayout } from '../features/career/CareerLayout'
import { FinanceLayout } from '../features/finance/FinanceLayout'
import { KnowledgeLayout } from '../features/knowledge/KnowledgeLayout'
import { MissionsLayout } from '../features/missions/MissionsLayout'
import { SettingsLayout } from '../features/settings/SettingsLayout'

/**
 * Pages load per route, so opening the app does not download every section.
 * AppShell and the section layouts stay eager: they render the chrome around
 * the fallback and are small. AppShell owns the Suspense boundary.
 */

const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)

const SetupPage = lazy(() => import('../features/onboarding/SetupPage').then((m) => ({ default: m.SetupPage })))

const CareerOverview = lazy(() => import('../features/career/OverviewTab').then((m) => ({ default: m.OverviewTab })))
const CareerLifeGoals = lazy(() => import('../features/career/LifeGoalsTab').then((m) => ({ default: m.LifeGoalsTab })))
const CareerLifeGoalDetail = lazy(() =>
  import('../features/career/LifeGoalDetail').then((m) => ({ default: m.LifeGoalDetail })),
)
const CareerRoadmap = lazy(() => import('../features/career/RoadmapTab').then((m) => ({ default: m.RoadmapTab })))
const CareerQuarterDetail = lazy(() =>
  import('../features/career/QuarterDetail').then((m) => ({ default: m.QuarterDetail })),
)
const CareerSkills = lazy(() => import('../features/career/SkillsTab').then((m) => ({ default: m.SkillsTab })))
const CareerProjects = lazy(() => import('../features/career/ProjectsTab').then((m) => ({ default: m.ProjectsTab })))
const CareerProjectDetail = lazy(() =>
  import('../features/career/ProjectDetail').then((m) => ({ default: m.ProjectDetail })),
)

const MissionsToday = lazy(() => import('../features/missions/TodayTab').then((m) => ({ default: m.TodayTab })))
const MissionsUpcoming = lazy(() =>
  import('../features/missions/UpcomingTab').then((m) => ({ default: m.UpcomingTab })),
)
const MissionsRecurring = lazy(() =>
  import('../features/missions/RecurringTab').then((m) => ({ default: m.RecurringTab })),
)
const MissionsHabits = lazy(() => import('../features/missions/HabitsTab').then((m) => ({ default: m.HabitsTab })))
const MissionsHistory = lazy(() => import('../features/missions/HistoryTab').then((m) => ({ default: m.HistoryTab })))
const MissionsDetail = lazy(() =>
  import('../features/missions/MissionDetail').then((m) => ({ default: m.MissionDetail })),
)

const KnowledgePage = lazy(() =>
  import('../features/knowledge/KnowledgePage').then((m) => ({ default: m.KnowledgePage })),
)
const LearnHome = lazy(() => import('../features/knowledge/LearnHome').then((m) => ({ default: m.LearnHome })))
const SubjectPage = lazy(() => import('../features/knowledge/SubjectPage').then((m) => ({ default: m.SubjectPage })))
const LessonPage = lazy(() => import('../features/knowledge/LessonPage').then((m) => ({ default: m.LessonPage })))
const PitchCoachPage = lazy(() =>
  import('../features/knowledge/PitchCoachPage').then((m) => ({ default: m.PitchCoachPage })),
)
const ReviewPage = lazy(() => import('../features/knowledge/ReviewPage').then((m) => ({ default: m.ReviewPage })))

const FinanceOverview = lazy(() => import('../features/finance/OverviewTab').then((m) => ({ default: m.OverviewTab })))
const FinanceTransactions = lazy(() =>
  import('../features/finance/TransactionsTab').then((m) => ({ default: m.TransactionsTab })),
)
const FinanceAccounts = lazy(() => import('../features/finance/AccountsTab').then((m) => ({ default: m.AccountsTab })))
const FinanceInvestments = lazy(() =>
  import('../features/finance/InvestmentsTab').then((m) => ({ default: m.InvestmentsTab })),
)
const FinanceAssetDetail = lazy(() =>
  import('../features/finance/AssetDetail').then((m) => ({ default: m.AssetDetail })),
)
const FinanceGoals = lazy(() => import('../features/finance/GoalsTab').then((m) => ({ default: m.GoalsTab })))
const FinanceReports = lazy(() => import('../features/finance/ReportsTab').then((m) => ({ default: m.ReportsTab })))

const AnalyticsXp = lazy(() =>
  import('../features/analytics/XpJournalPage').then((m) => ({ default: m.XpJournalPage })),
)
const AnalyticsCareer = lazy(() =>
  import('../features/analytics/CareerAnalytics').then((m) => ({ default: m.CareerAnalytics })),
)
const AnalyticsFinance = lazy(() =>
  import('../features/analytics/FinanceAnalytics').then((m) => ({ default: m.FinanceAnalytics })),
)
const AnalyticsHabits = lazy(() =>
  import('../features/analytics/HabitsAnalytics').then((m) => ({ default: m.HabitsAnalytics })),
)
const AnalyticsMonthly = lazy(() =>
  import('../features/analytics/MonthlyReport').then((m) => ({ default: m.MonthlyReport })),
)

const JournalPage = lazy(() => import('../features/journal/JournalPage').then((m) => ({ default: m.JournalPage })))

const SettingsProfile = lazy(() =>
  import('../features/settings/ProfileSettings').then((m) => ({ default: m.ProfileSettings })),
)
const SettingsAppearance = lazy(() =>
  import('../features/settings/AppearanceSettings').then((m) => ({ default: m.AppearanceSettings })),
)
const SettingsBackup = lazy(() =>
  import('../features/settings/BackupSettings').then((m) => ({ default: m.BackupSettings })),
)
const SettingsTrash = lazy(() =>
  import('../features/settings/TrashSettings').then((m) => ({ default: m.TrashSettings })),
)
const SettingsStorage = lazy(() =>
  import('../features/settings/StorageSettings').then((m) => ({ default: m.StorageSettings })),
)
const SettingsAbout = lazy(() =>
  import('../features/settings/AboutSettings').then((m) => ({ default: m.AboutSettings })),
)
const SettingsUpdates = lazy(() =>
  import('../features/settings/UpdatesSettings').then((m) => ({ default: m.UpdatesSettings })),
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    // A failure in the chrome itself still offers a backup and a way back.
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage />, errorElement: <RouteError /> },
      { path: 'setup', element: <SetupPage />, errorElement: <RouteError /> },
      {
        path: 'career',
        element: <CareerLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'overview', element: <CareerOverview /> },
          { path: 'goals', element: <CareerLifeGoals /> },
          { path: 'goals/:goalId', element: <CareerLifeGoalDetail /> },
          { path: 'roadmap', element: <CareerRoadmap /> },
          { path: 'roadmap/:quarterId', element: <CareerQuarterDetail /> },
          { path: 'skills', element: <CareerSkills /> },
          { path: 'projects', element: <CareerProjects /> },
          { path: 'projects/:projectId', element: <CareerProjectDetail /> },
        ],
      },
      {
        path: 'missions',
        element: <MissionsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="today" replace /> },
          { path: 'today', element: <MissionsToday /> },
          { path: 'upcoming', element: <MissionsUpcoming /> },
          { path: 'recurring', element: <MissionsRecurring /> },
          { path: 'habits', element: <MissionsHabits /> },
          { path: 'history', element: <MissionsHistory /> },
          { path: 'mission/:missionId', element: <MissionsDetail /> },
        ],
      },
      {
        path: 'knowledge',
        element: <KnowledgeLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <KnowledgePage /> },
          { path: ':resourceId', element: <KnowledgePage /> },
          { path: 'learn', element: <LearnHome /> },
          { path: 'learn/review', element: <ReviewPage /> },
          { path: 'learn/pitch', element: <PitchCoachPage /> },
          { path: 'learn/:subjectId', element: <SubjectPage /> },
          { path: 'learn/:subjectId/:courseId/:lessonId', element: <LessonPage /> },
        ],
      },
      {
        path: 'finance',
        element: <FinanceLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'overview', element: <FinanceOverview /> },
          { path: 'transactions', element: <FinanceTransactions /> },
          { path: 'accounts', element: <FinanceAccounts /> },
          { path: 'investments', element: <FinanceInvestments /> },
          { path: 'investments/:assetId', element: <FinanceAssetDetail /> },
          { path: 'goals', element: <FinanceGoals /> },
          { path: 'reports', element: <FinanceReports /> },
        ],
      },
      {
        path: 'analytics',
        element: <AnalyticsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="career" replace /> },
          { path: 'career', element: <AnalyticsCareer /> },
          { path: 'finance', element: <AnalyticsFinance /> },
          { path: 'habits', element: <AnalyticsHabits /> },
          { path: 'monthly', element: <AnalyticsMonthly /> },
          { path: 'xp', element: <AnalyticsXp /> },
        ],
      },
      { path: 'journal', element: <JournalPage />, errorElement: <RouteError /> },
      { path: 'journal/:date', element: <JournalPage />, errorElement: <RouteError /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="profile" replace /> },
          { path: 'profile', element: <SettingsProfile /> },
          { path: 'appearance', element: <SettingsAppearance /> },
          { path: 'backup', element: <SettingsBackup /> },
          { path: 'updates', element: <SettingsUpdates /> },
          { path: 'trash', element: <SettingsTrash /> },
          { path: 'storage', element: <SettingsStorage /> },
          { path: 'about', element: <SettingsAbout /> },
        ],
      },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])
