import { QuickLog } from './QuickLog'
import { TrainingProgress } from './TrainingProgress'
import { entries } from './quick'
import { readTraining } from '../../services/trainingSessions'
import { TrainingSessionPanel } from './TrainingSessionPanel'
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Disclosure } from '../../components/ui/Disclosure'
import { PageHead } from '../../components/ui/PageHead'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { isBusinessDate, todayIn } from '../../lib/dates'
import { workoutLabels } from '../../lib/workoutTags'
import { buttonClass } from '../../components/ui/buttonStyles'
import './training.css'

export function TrainingPage() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const active = useLiveQuery(readTraining, [])?.active
  const [, refresh] = useState(0)
  useEffect(() => {
    const tick = () => refresh((n) => n + 1)
    const interval = window.setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const today = todayIn(tz)
  const [chosen, choose] = useState('')
  const date = chosen || today
  const rows = useLiveQuery(() => repos.missions.workoutsBetween(date, date), [date])
  const loaded = useLiveQuery(() => entries(date, date), [date])
  const daily = loaded ?? []
  const selected = rows ?? []
  return (
    <div data-training="" className="space-y-4">
      <PageHead index="IX" kicker="Training log" title="Training" meta="Workout history and calisthenics practice" />
      {!active && (
        <Link to="/training/library" className={buttonClass('secondary', 'min-h-11 w-full sm:w-auto')}>
          Open exercise library
        </Link>
      )}
      {loaded && <QuickLog key={date} rows={daily} date={date} today={today} choose={choose} tz={tz} />}
      {!active && (
        <div className="flex flex-wrap justify-between items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-muted">Training date</span>
            <input
              type="date"
              className={inputClass}
              max={today}
              value={date}
              onChange={(event) => {
                const next = event.target.value
                if (isBusinessDate(next) && next <= today) choose(next)
              }}
            />
          </label>
          <Link to={'/journal/' + date} className="underline">
            Open Journal calendar
          </Link>
        </div>
      )}
      <TrainingSessionPanel />
      {!active && <TrainingProgress today={today} />}
      {!active && (
        <div className="grid gap-4">
          <Disclosure title="Training history" summary="Earlier dates and completed workouts" compact>
            <Card>
              <CardHeader title="Workouts by day" />
              <p className="text-sm text-muted">Selected date: {date}. Choose a date above to view earlier logs.</p>
              <ul className="mt-3 space-y-2 text-sm" aria-label="Selected day workouts">
                {selected.map((row) => (
                  <li key={row.id} className="border-b border-line pb-2">
                    <div className="font-medium">{row.title}</div>
                    <div className="text-muted">
                      {row.workoutTags?.map((tag) => workoutLabels[tag]).join(' + ')} ·{' '}
                      {row.actualMin ? row.actualMin + ' min' : 'No time logged'}
                    </div>
                  </li>
                ))}
              </ul>
              {rows && selected.length === 0 && (
                <p className="mt-2 text-sm text-muted">No tagged missions for this day.</p>
              )}
              <Link to="/missions/today" className="mt-2 inline-block text-sm underline">
                Log a workout from Today
              </Link>
            </Card>
          </Disclosure>
        </div>
      )}
    </div>
  )
}
