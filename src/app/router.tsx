import * as Pages from './lazyPages'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from '../components/layout/AppShell'
import { RouteError } from '../components/layout/RouteError'
import { AnalyticsLayout } from '../features/analytics/AnalyticsLayout'
import { CareerLayout } from '../features/career/CareerLayout'
import { FinanceLayout } from '../features/finance/FinanceLayout'
import { KnowledgeLayout } from '../features/knowledge/KnowledgeLayout'
import { MissionsLayout } from '../features/missions/MissionsLayout'
import { SettingsLayout } from '../features/settings/SettingsLayout'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    // A failure in the chrome itself still offers a backup and a way back.
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Pages.DashboardPage />, errorElement: <RouteError /> },
      { path: 'setup', element: <Pages.SetupPage />, errorElement: <RouteError /> },
      {
        path: 'career',
        element: <CareerLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'overview', element: <Pages.CareerOverview /> },
          { path: 'foundation', element: <Pages.CareerFoundation /> },
          { path: 'networking', element: <Pages.NetworkingAcademy /> },
          { path: 'goals', element: <Pages.CareerLifeGoals /> },
          { path: 'goals/:goalId', element: <Pages.CareerLifeGoalDetail /> },
          { path: 'roadmap', element: <Pages.CareerRoadmap /> },
          { path: 'roadmap/:quarterId', element: <Pages.CareerQuarterDetail /> },
          { path: 'skills', element: <Pages.CareerSkills /> },
          { path: 'projects', element: <Pages.CareerProjects /> },
          { path: 'projects/:projectId', element: <Pages.CareerProjectDetail /> },
        ],
      },
      {
        path: 'missions',
        element: <MissionsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="today" replace /> },
          { path: 'today', element: <Pages.MissionsToday /> },
          { path: 'upcoming', element: <Pages.MissionsUpcoming /> },
          { path: 'recurring', element: <Pages.MissionsRecurring /> },
          { path: 'habits', element: <Pages.MissionsHabits /> },
          { path: 'history', element: <Pages.MissionsHistory /> },
          { path: 'mission/:missionId', element: <Pages.MissionsDetail /> },
        ],
      },
      {
        path: 'knowledge',
        element: <KnowledgeLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Pages.KnowledgePage /> },
          { path: ':resourceId', element: <Pages.KnowledgePage /> },
          { path: 'reading/:copyId?', element: <Pages.ReadingLibrary /> },
          { path: 'learn', element: <Pages.LearnHome /> },
          { path: 'learn/review', element: <Pages.ReviewPage /> },
          { path: 'learn/music', element: <Pages.MusicRoom /> },
          { path: 'learn/pitch', element: <Pages.PitchCoachPage /> },
          { path: 'learn/:subjectId', element: <Pages.SubjectPage /> },
          { path: 'learn/:subjectId/:courseId/:lessonId', element: <Pages.LessonPage /> },
        ],
      },
      {
        path: 'finance',
        element: <FinanceLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="overview" replace /> },
          { path: 'overview', element: <Pages.FinanceOverview /> },
          { path: 'transactions', element: <Pages.FinanceTransactions /> },
          { path: 'accounts', element: <Pages.FinanceAccounts /> },
          { path: 'investments', element: <Pages.FinanceInvestments /> },
          { path: 'investments/:assetId', element: <Pages.FinanceAssetDetail /> },
          { path: 'goals', element: <Pages.FinanceGoals /> },
          { path: 'reports', element: <Pages.FinanceReports /> },
        ],
      },
      {
        path: 'analytics',
        element: <AnalyticsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="career" replace /> },
          { path: 'career', element: <Pages.AnalyticsCareer /> },
          { path: 'finance', element: <Pages.AnalyticsFinance /> },
          { path: 'habits', element: <Pages.AnalyticsHabits /> },
          { path: 'monthly', element: <Pages.AnalyticsMonthly /> },
          { path: 'xp', element: <Pages.AnalyticsXp /> },
        ],
      },
      { path: 'training', element: <Pages.TrainingPage />, errorElement: <RouteError /> },
      { path: 'training/library', element: <Pages.ExerciseLibraryPage />, errorElement: <RouteError /> },
      { path: 'journal', element: <Pages.JournalPage />, errorElement: <RouteError /> },
      { path: 'journal/:date', element: <Pages.JournalPage />, errorElement: <RouteError /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="profile" replace /> },
          { path: 'profile', element: <Pages.SettingsProfile /> },
          { path: 'appearance', element: <Pages.SettingsAppearance /> },
          { path: 'backup', element: <Pages.SettingsBackup /> },
          { path: 'updates', element: <Pages.SettingsUpdates /> },
          { path: 'trash', element: <Pages.SettingsTrash /> },
          { path: 'storage', element: <Pages.SettingsStorage /> },
          { path: 'about', element: <Pages.SettingsAbout /> },
        ],
      },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])
