import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Trash2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { groupBy } from '../../lib/group'
import { repos } from '../../database/repositories'
import type { Mission } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { formatLongDate, todayIn } from '../../lib/dates'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { RescheduleDialog } from './dialogs'
import { trash } from '../../lib/trash'

export function UpcomingTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const missions = useLiveQuery(
    async () =>
      (await repos.missions.list())
        .filter((m) => m.scheduledDate > today && m.status === 'planned')
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    [today],
  )
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const [moving, setMoving] = useState<Mission | null>(null)
  if (!missions) return null
  const groups = groupBy(missions, (m) => m.scheduledDate)

  return (
    <div className="space-y-4">
      {groups.length === 0 ? (
        <Card>
          <EmptyState title="Nothing scheduled ahead">
            Missions with a future date, including recurring ones for the next week, appear here.
          </EmptyState>
        </Card>
      ) : null}
      {groups.map(([date, list]) => (
        <Card key={date}>
          <h2 className="mb-2 text-sm font-semibold">{formatLongDate(date)}</h2>
          <ul className="divide-y divide-line">
            {list.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <span className="block truncate">
                    <Link
                      to={`/missions/mission/${m.id}`}
                      className="hover:text-accent-text hover:underline hover:underline-offset-2"
                    >
                      {m.title}
                    </Link>
                    {m.templateId ? <span className="ml-2 text-xs text-muted">recurring</span> : null}
                  </span>
                  <GoalWhy goalId={m.strategicGoalId} goals={goals} />
                </div>
                <span className="num text-xs text-muted">{m.estimateMin ? `${m.estimateMin} min` : ''}</span>
                <Button
                  variant="ghost"
                  className="size-9! px-0!"
                  aria-label={`Reschedule ${m.title}`}
                  onClick={() => setMoving(m)}
                >
                  <CalendarClock size={15} />
                </Button>
                <Button
                  variant="ghost"
                  className="size-9! px-0!"
                  aria-label={`Move ${m.title} to Trash`}
                  onClick={() => void trash(repos.missions, m.id)}
                >
                  <Trash2 size={15} />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <RescheduleDialog mission={moving} today={today} onClose={() => setMoving(null)} />
    </div>
  )
}
