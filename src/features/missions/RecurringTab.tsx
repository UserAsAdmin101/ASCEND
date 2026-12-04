import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import type { Priority } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { describeRecurrence } from '../../services/calculations/missions'
import { ensureRecurringInstances } from '../../services/recurrence'
import { trash } from '../../lib/trash'

const DAYS = [
  ['Mon', 1],
  ['Tue', 2],
  ['Wed', 3],
  ['Thu', 4],
  ['Fri', 5],
  ['Sat', 6],
  ['Sun', 0],
] as const

export function RecurringTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const templates = useLiveQuery(() => repos.missionTemplates.list(), [])
  const categories = useLiveQuery(async () => (await repos.categories.list()).filter((c) => c.type === 'mission'), [])
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<'daily' | 'weekdays' | 'weekly'>('daily')
  const [days, setDays] = useState<number[]>([1, 3, 5])
  const [estimate, setEstimate] = useState('30')
  const [priority, setPriority] = useState<Priority>('medium')
  const [categoryId, setCategoryId] = useState('')

  async function save() {
    if (!title.trim()) return 'Enter a title.'
    if (kind === 'weekly' && days.length === 0) return 'Choose at least one day.'
    const rule = kind === 'weekly' ? `weekly:${[...days].sort().join(',')}` : kind
    await repos.missionTemplates.create({
      title: title.trim(),
      categoryId: categoryId || null,
      priority,
      estimateMin: estimate ? Number(estimate) : null,
      recurrenceRule: rule,
      active: true,
    })
    await ensureRecurringInstances(db, todayIn(tz), 7)
    setTitle('')
  }

  return (
    <div className="space-y-4">
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus size={15} aria-hidden /> Add recurring mission
      </Button>
      <Card>
        {templates && templates.length === 0 ? (
          <EmptyState title="No recurring missions">
            For example, Japanese practice every weekday. The next 7 days are created automatically, and a skipped or
            deleted day is never recreated.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {templates?.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-48 flex-1">
                  <p className="font-medium">{t.title}</p>
                  <p className="num text-xs text-muted">
                    {describeRecurrence(t.recurrenceRule)}
                    {t.estimateMin ? ` · ${t.estimateMin} min` : ''}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={t.active}
                    onChange={(e) =>
                      void repos.missionTemplates
                        .update(t.id, { active: e.target.checked })
                        .then(() => ensureRecurringInstances(db, todayIn(tz), 7))
                    }
                  />{' '}
                  Active
                </label>
                <Button
                  variant="ghost"
                  className="size-9! px-0!"
                  aria-label={`Move ${t.title} to Trash`}
                  onClick={() => void trash(repos.missionTemplates, t.id)}
                >
                  <Trash2 size={15} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <FormDialog
        open={open}
        title="Add recurring mission"
        submitLabel="Add"
        onClose={() => setOpen(false)}
        onSubmit={save}
      >
        <Field label="Title">
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Japanese practice"
          />
        </Field>
        <Field label="Repeats">
          <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="daily">Every day</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Specific days</option>
          </select>
        </Field>
        {kind === 'weekly' ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Days">
            {DAYS.map(([label, n]) => (
              <button
                key={n}
                type="button"
                className={`chip-toggle ${days.includes(n) ? 'on' : ''}`}
                aria-pressed={days.includes(n)}
                onClick={() => setDays(days.includes(n) ? days.filter((d) => d !== n) : [...days, n])}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="grid grid-cols-3 gap-4">
          <Field label="Estimate (min)">
            <input
              inputMode="numeric"
              className={inputClass}
              value={estimate}
              onChange={(e) => setEstimate(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="Priority">
            <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
          <Field label="Category">
            <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">None</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </FormDialog>
    </div>
  )
}
