import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { ProgressBar } from '../../components/ui/Progress'
import { repos } from '../../database/repositories'
import type { Habit } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { habitWeekTotal } from '../../services/calculations/habits'
import { trash } from '../../lib/trash'

const STARTERS: Pick<Habit, 'name' | 'unit' | 'targetPerWeek'>[] = [
  { name: 'Fitness', unit: 'sessions', targetPerWeek: 4 },
  { name: 'Reading', unit: 'pages', targetPerWeek: 100 },
  { name: 'Japanese', unit: 'minutes', targetPerWeek: 120 },
  { name: 'Guitar', unit: 'minutes', targetPerWeek: 90 },
]

export function HabitsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [weekStart] = useSetting<0 | 1>('weekStart', 1)
  const today = todayIn(tz)
  const data = useLiveQuery(async () => ({ habits: await repos.habits.list(), logs: await repos.habitLogs.list() }), [])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [unit, setUnit] = useState<Habit['unit']>('minutes')
  const [target, setTarget] = useState('')
  const [amounts, setAmounts] = useState<Record<string, string>>({})

  if (!data) return null

  async function addHabit() {
    if (!name.trim()) return 'Enter a habit name.'
    await repos.habits.create({ name: name.trim(), unit, targetPerWeek: target ? Number(target) : null })
    setName('')
    setTarget('')
  }

  async function log(h: Habit) {
    const amount = Number(amounts[h.id])
    if (!Number.isFinite(amount) || amount <= 0) return
    await repos.habitLogs.create({ habitId: h.id, date: today, amount, notes: '' })
    setAmounts({ ...amounts, [h.id]: '' })
  }

  return (
    <div className="space-y-4">
      <Button variant="primary" onClick={() => setAdding(true)}>
        <Plus size={15} aria-hidden /> Add habit
      </Button>
      {data.habits.length === 0 ? (
        <Card>
          <EmptyState
            title="No habits yet"
            action={
              <Button
                onClick={async () => {
                  for (const h of STARTERS) await repos.habits.create(h)
                }}
              >
                Add Fitness, Reading, Japanese and Guitar
              </Button>
            }
          >
            Track recurring personal practice. Logged amounts feed the dashboard and, later, analytics. Targets are your
            own and can be changed.
          </EmptyState>
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.habits.map((h) => {
            const total = habitWeekTotal(data.logs, h.id, today, weekStart)
            const recent = data.logs
              .filter((l) => l.habitId === h.id)
              .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
              .slice(0, 3)
            return (
              <li key={h.id} className="lift border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{h.name}</p>
                    <p className="num text-xs text-muted">
                      This week: {total} {h.unit}
                      {h.targetPerWeek ? ` of ${h.targetPerWeek}` : ''}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="size-8! px-0!"
                    aria-label={`Move ${h.name} to Trash`}
                    onClick={() => void trash(repos.habits, h.id)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
                {h.targetPerWeek ? (
                  <div className="mt-3">
                    <ProgressBar value={(total / h.targetPerWeek) * 100} label={`${h.name} weekly progress`} />
                  </div>
                ) : null}
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void log(h)
                  }}
                >
                  <input
                    className={inputClass}
                    inputMode="decimal"
                    aria-label={`${h.name} amount (${h.unit})`}
                    placeholder={`Add ${h.unit}`}
                    value={amounts[h.id] ?? ''}
                    onChange={(e) => setAmounts({ ...amounts, [h.id]: e.target.value.replace(/[^\d.]/g, '') })}
                  />
                  <Button type="submit" variant="primary">
                    Log
                  </Button>
                </form>
                {recent.length ? (
                  <ul className="mt-3 space-y-1 text-sm">
                    {recent.map((l) => (
                      <li key={l.id} className="flex items-center justify-between text-muted">
                        <span className="num">
                          {l.date}: {l.amount} {h.unit}
                        </span>
                        <button
                          type="button"
                          aria-label="Move log to Trash"
                          className="hover:text-danger"
                          onClick={() => void trash(repos.habitLogs, l.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <FormDialog
        open={adding}
        title="Add habit"
        submitLabel="Add habit"
        onClose={() => setAdding(false)}
        onSubmit={addHabit}
      >
        <Field label="Habit">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Calisthenics"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Measured in">
            <select className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as Habit['unit'])}>
              <option value="minutes">Minutes</option>
              <option value="pages">Pages</option>
              <option value="sessions">Sessions</option>
            </select>
          </Field>
          <Field label="Weekly target (optional)">
            <input
              inputMode="numeric"
              className={inputClass}
              value={target}
              onChange={(e) => setTarget(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
        </div>
      </FormDialog>
    </div>
  )
}
