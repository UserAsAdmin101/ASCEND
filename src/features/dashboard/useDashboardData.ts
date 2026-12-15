import { useLiveQuery } from 'dexie-react-hooks'
import { repos } from '../../database/repositories'
import { loadLedger } from '../../services/financeActions'

/** One live query: any change to these tables re-renders the dashboard without a page refresh. */
export function useDashboardData(today: string) {
  return useLiveQuery(async () => {
    const [todays, allMissions, sessions, goals, quarters, milestones, habits, habitLogs, ledger, due] =
      await Promise.all([
        repos.missions.forDate(today),
        repos.missions.list(),
        repos.studySessions.list(),
        repos.careerGoals.list(),
        repos.quarters.list(),
        repos.milestones.list(),
        repos.habits.list(),
        repos.habitLogs.list(),
        loadLedger(),
        repos.reviewCards.due(today),
      ])
    return { todays, allMissions, sessions, goals, quarters, milestones, habits, habitLogs, ledger, due }
  }, [today])
}
