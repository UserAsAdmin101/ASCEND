import { useLiveQuery } from 'dexie-react-hooks'
import { repos } from '../../database/repositories'
import { loadLedger } from '../../services/financeActions'

/** One live query for everything the Finance screens need. Any change re-renders them without a refresh. */
export function useLedger() {
  return useLiveQuery(async () => {
    const [ledger, categories, goals, contributions, snapshots] = await Promise.all([
      loadLedger(),
      repos.categories.list(),
      repos.financialGoals.list(),
      repos.goalContributions.list(),
      repos.netWorthSnapshots.list(),
    ])
    return {
      ledger,
      categories,
      goals,
      contributions,
      snapshots: snapshots.sort((a, b) => a.date.localeCompare(b.date)),
    }
  }, [])
}

export type LedgerBundle = NonNullable<ReturnType<typeof useLedger>>
