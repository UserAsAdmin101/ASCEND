import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import { generateRoadmapQuarters } from '../../services/calculations/career'
import { todayIn } from '../../lib/dates'
import { useSetting } from '../../hooks/useSetting'

export const QUARTER_STATUS = { planned: 'Planned', active: 'In progress', completed: 'Completed' } as const

export function RoadmapTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const data = useLiveQuery(
    async () => ({
      quarters: (await repos.quarters.list()).sort((a, b) => a.startDate.localeCompare(b.startDate)),
      milestones: await repos.milestones.list(),
    }),
    [],
  )
  const [start, setStart] = useState(() => todayIn(tz))

  async function create() {
    // One transaction so the 12 quarters are created together or not at all.
    await db.transaction('rw', db.quarters, async () => {
      for (const q of generateRoadmapQuarters(start)) await repos.quarters.create(q)
    })
  }

  if (!data) return null
  if (data.quarters.length === 0)
    return (
      <Card className="max-w-xl">
        <EmptyState title="Create your 12-quarter roadmap">
          Pick the date your three-year plan starts. ASCEND creates 12 three-month quarters across the three stages.
          Every title, date and objective stays editable.
        </EmptyState>
        <div className="mt-4 flex items-end gap-3">
          <label className="block">
            <span className="label mb-1.5 block">Start date</span>
            <input type="date" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <Button variant="primary" disabled={!start} onClick={() => void create()}>
            Create roadmap
          </Button>
        </div>
      </Card>
    )

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.quarters.map((q) => {
        const ms = data.milestones.filter((m) => m.quarterId === q.id)
        const done = ms.filter((m) => m.status === 'done').length
        return (
          <li key={q.id}>
            <Link to={q.id} className="lift block h-full border border-line bg-surface p-5">
              <p className="text-[14px] font-semibold">{q.title}</p>
              <p className="num mt-1 text-xs text-muted">
                {q.startDate} to {q.endDate}
              </p>
              <div className="mt-4">
                <ProgressBar value={ms.length ? (done / ms.length) * 100 : 0} label={`${q.title} milestones`} />
              </div>
              <p className="num mt-2 text-xs text-muted">
                {QUARTER_STATUS[q.status]} · {done} of {ms.length} milestones
              </p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
