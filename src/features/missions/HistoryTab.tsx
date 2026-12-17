import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card } from '../../components/ui/Card'
import { inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { groupBy } from '../../lib/group'
import { repos } from '../../database/repositories'
import type { MissionStatus } from '../../database/schema'
import { formatLongDate } from '../../lib/dates'
import { GoalWhy } from '../../components/ui/GoalWhy'

const LABEL: Record<string, string> = { completed: 'Completed', skipped: 'Skipped', rescheduled: 'Rescheduled' }

export function HistoryTab() {
  const [filter, setFilter] = useState<'all' | MissionStatus>('all')
  const missions = useLiveQuery(
    async () =>
      (await repos.missions.list())
        .filter((m) => m.status in LABEL)
        .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.createdAt.localeCompare(a.createdAt)),
    [],
  )
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  if (!missions) return null
  const shown = missions.filter((m) => filter === 'all' || m.status === filter).slice(0, 200)
  const groups = groupBy(shown, (m) => m.scheduledDate)
  const totalMin = shown.filter((m) => m.status === 'completed').reduce((s, m) => s + m.actualMin, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <select
          aria-label="Filter by status"
          className={`${inputClass} w-44!`}
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
        >
          <option value="all">All outcomes</option>
          <option value="completed">Completed</option>
          <option value="skipped">Skipped</option>
          <option value="rescheduled">Rescheduled</option>
        </select>
        <p className="num text-muted">
          {shown.length} missions · {totalMin} min logged
        </p>
      </div>
      {groups.length === 0 ? (
        <Card>
          <EmptyState title="No history yet">Completed, skipped and rescheduled missions are kept here.</EmptyState>
        </Card>
      ) : null}
      {groups.map(([date, list]) => (
        <Card key={date}>
          <h2 className="mb-2 text-sm font-semibold">{formatLongDate(date)}</h2>
          <ul className="divide-y divide-line">
            {list.map((m) => (
              <li key={m.id} className="py-2">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/missions/mission/${m.id}`}
                      className="block truncate hover:text-accent-text hover:underline hover:underline-offset-2"
                    >
                      {m.title}
                    </Link>
                    <GoalWhy goalId={m.strategicGoalId} goals={goals} />
                  </div>
                  <span className="num text-xs text-muted">
                    {m.actualMin ? `${m.actualMin} min · ` : ''}
                    {LABEL[m.status]}
                  </span>
                </div>
                {m.completionNotes ? <p className="mt-1 text-muted">{m.completionNotes}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  )
}
