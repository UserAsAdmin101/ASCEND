import { useLiveQuery } from 'dexie-react-hooks'
import { repos } from '../../database/repositories'
import { loadLedger } from '../../services/financeActions'

export function useAnalyticsData() {
  return useLiveQuery(async () => {
    const [
      missions,
      sessions,
      habits,
      habitLogs,
      skills,
      assessments,
      milestones,
      projects,
      resources,
      ledger,
      goals,
      contributions,
      snapshots,
      journal,
    ] = await Promise.all([
      repos.missions.list(),
      repos.studySessions.list(),
      repos.habits.list(),
      repos.habitLogs.list(),
      repos.skills.list(),
      repos.skillAssessments.list(),
      repos.milestones.list(),
      repos.projects.list(),
      repos.resources.list(),
      loadLedger(),
      repos.financialGoals.list(),
      repos.goalContributions.list(),
      repos.netWorthSnapshots.list(),
      repos.journalEntries.list(),
    ])
    return {
      missions,
      sessions,
      habits,
      habitLogs,
      skills,
      assessments,
      milestones,
      projects,
      resources,
      ledger,
      goals,
      contributions,
      snapshots: snapshots.sort((a, b) => a.date.localeCompare(b.date)),
      journal,
    }
  }, [])
}
export type AnalyticsData = NonNullable<ReturnType<typeof useAnalyticsData>>
