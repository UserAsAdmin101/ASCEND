import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import type { CareerGoal, GoalStatus } from '../../database/schema'
import { STAGES } from '../../services/calculations/career'
import { trash } from '../../lib/trash'
import { CareerCompass } from './CareerCompass'

const STATUS_LABEL: Record<GoalStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  achieved: 'Achieved',
  dropped: 'Dropped',
}

export function OverviewTab() {
  const goals = useLiveQuery(() => repos.careerGoals.list(), [])
  const [editing, setEditing] = useState<CareerGoal | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [status, setStatus] = useState<GoalStatus>('active')
  const [notes, setNotes] = useState('')

  function open(goal: CareerGoal | 'new') {
    const g = goal === 'new' ? null : goal
    setTitle(g?.title ?? '')
    setTargetDate(g?.targetDate ?? '')
    setStatus(g?.status ?? 'active')
    setNotes(g?.notes ?? '')
    setEditing(goal)
  }

  async function save() {
    if (!title.trim()) return 'Enter a title for the goal.'
    const data = { title: title.trim(), targetDate: targetDate || null, status, notes }
    if (editing === 'new') await repos.careerGoals.create(data)
    else if (editing) await repos.careerGoals.update(editing.id, data)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <CareerCompass />
      <Card className="lg:col-span-5">
        <CardHeader
          title="Career goals"
          action={
            <Button onClick={() => open('new')}>
              <Plus size={15} aria-hidden /> Add goal
            </Button>
          }
        />
        {goals && goals.length === 0 ? (
          <EmptyState title="No goals yet">
            Add the outcomes you are working towards, for example “Network engineer role by 2027”.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {goals?.map((g) => (
              <li key={g.id} className="flex items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{g.title}</p>
                  <p className="text-xs text-muted">
                    {STATUS_LABEL[g.status]}
                    {g.targetDate ? ` · target ${g.targetDate}` : ''}
                  </p>
                  {g.notes ? <p className="mt-1 text-muted">{g.notes}</p> : null}
                </div>
                <Button
                  variant="ghost"
                  className="size-8! px-0!"
                  aria-label={`Edit ${g.title}`}
                  onClick={() => open(g)}
                >
                  <Pencil size={15} />
                </Button>
                <Button
                  variant="ghost"
                  className="size-8! px-0!"
                  aria-label={`Move ${g.title} to Trash`}
                  onClick={() => void trash(repos.careerGoals, g.id)}
                >
                  <Trash2 size={15} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader title="Career path" />
        <ol className="space-y-5">
          {STAGES.map((s, i) => (
            <li key={s.title}>
              <p className="font-medium">
                Stage {i + 1}: {s.title}
              </p>
              <p className="text-xs text-muted">{s.path}</p>
              <p className="mt-2 text-muted">{s.topics.join(' · ')}</p>
            </li>
          ))}
        </ol>
      </Card>

      <FormDialog
        open={editing !== null}
        title={editing === 'new' ? 'Add career goal' : 'Edit career goal'}
        submitLabel="Save goal"
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Field label="Goal">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Target date (optional)">
            <input
              type="date"
              className={inputClass}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </Field>
          <Field label="Status">
            <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea className={`${inputClass} h-24 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </FormDialog>
    </div>
  )
}
