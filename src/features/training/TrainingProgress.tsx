import { useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card, CardHeader } from '../../components/ui/Card'
import { inputClass } from '../../components/ui/Button'
import { entries, movement, movements, type Entry } from './quick'

export function exerciseMetrics(rows: Entry[], exercise: string, today: string) {
  const totals = new Map<string, number>()
  const selected = rows.filter((row) => row.exercise === exercise && row.day <= today)
  for (const row of selected) totals.set(row.day, (totals.get(row.day) ?? 0) + row.amount)
  const days = Array.from({ length: 14 }, (_, i) => format(addDays(parseISO(today), i - 13), 'yyyy-MM-dd'))
  const values = days.map((day) => totals.get(day) ?? 0)
  const lastWeek = values.slice(0, 7).reduce((a, b) => a + b, 0)
  const week = values.slice(7).reduce((a, b) => a + b, 0)
  return {
    today: totals.get(today) ?? 0,
    week,
    lastWeek,
    bestDay: Math.max(0, ...totals.values()),
    bestSet: Math.max(0, ...selected.map((row) => row.amount)),
    days: days.slice(7).map((day, i) => ({ day, amount: values[i + 7]! })),
  }
}
export function TrainingProgress({ today }: { today: string }) {
  const [exercise, select] = useState('p4')
  const rows = useLiveQuery(() => entries('0001-01-01', today), [today])
  const metric = exerciseMetrics(rows ?? [], exercise, today)
  const { unit } = movement(exercise)
  const max = Math.max(1, ...metric.days.map((item) => item.amount))
  return (
    <Card>
      <CardHeader title="Exercise progress" />
      <label className="grid gap-1 text-sm">
        Progress exercise
        <select className={inputClass + ' min-h-11'} value={exercise} onChange={(e) => select(e.target.value)}>
          {movements.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <div className="my-3 grid grid-cols-2 gap-2 text-sm">
        {[
          ['Today', metric.today],
          ['Last 7 days', metric.week],
          ['Best single entry', metric.bestSet],
          ['Best day', metric.bestDay],
        ].map(([label, amount]) => (
          <div key={label} className="border border-line p-3">
            <div className="text-xs text-muted">{label}</div>
            <div className="mono mt-1 text-xl font-medium">
              {amount} <span className="text-xs">{unit}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mb-2 text-sm text-muted">
        Previous 7 days: {metric.lastWeek} {unit}.{' '}
        {metric.week === metric.lastWeek
          ? 'No change.'
          : metric.week > metric.lastWeek
            ? 'Up ' + (metric.week - metric.lastWeek) + ' ' + unit + '.'
            : 'Down ' + (metric.lastWeek - metric.week) + ' ' + unit + '.'}
      </p>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Last seven days exercise chart">
        {metric.days.map((item) => (
          <div key={item.day} className="min-w-0 text-center" aria-label={item.day + ': ' + item.amount + ' ' + unit}>
            <div className="text-xs mono">{item.amount}</div>
            <div className="mt-1 flex h-20 items-end bg-elevated">
              <div
                className="w-full bg-accent motion-safe:transition-[height] motion-safe:duration-300"
                style={{ height: (item.amount / max) * 100 + '%' }}
              />
            </div>
            <div className="mt-1 text-xs text-muted">{format(parseISO(item.day), 'EEE')}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">
        Quick-log entries only. Reps and hold seconds are compared separately. A higher total is not always a better
        workout.
      </p>
    </Card>
  )
}
