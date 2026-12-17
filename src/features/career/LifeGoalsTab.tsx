import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { ProgressBar } from '../../components/ui/Progress'
import { repos } from '../../database/repositories'
import type { GoalStatus, LifeDomain, Priority, StrategicGoal } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { trash } from '../../lib/trash'
import { lifeGoalProgress } from '../../services/calculations/career'
import { LIFE_DOMAINS, visibleGoals } from '../../services/onboarding'
import { descendantsOf, setGoalLinks, wouldCycle } from '../../services/strategicGoalActions'

const DOMAIN_LABEL: Record<LifeDomain, string> = {
  career: 'Career',
  finance: 'Finance',
  learning: 'Learning',
  health: 'Health',
  relationships: 'Relationships',
  personal: 'Personal',
  other: 'Other',
}
const DOMAINS = Object.keys(DOMAIN_LABEL) as LifeDomain[]

const STATUS_LABEL: Record<GoalStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  achieved: 'Achieved',
  dropped: 'Dropped',
}

const PRIORITY_LABEL: Record<Priority, string> = { high: 'High', medium: 'Medium', low: 'Low' }

export function LifeGoalsTab() {
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const links = useLiveQuery(() => repos.strategicGoalLinks.list(), [])
  const careerGoals = useLiveQuery(() => repos.careerGoals.list(), [])
  const financialGoals = useLiveQuery(() => repos.financialGoals.list(), [])
  const missions = useLiveQuery(() => repos.missions.list(), [])
  const [enabledDomains] = useSetting<LifeDomain[]>('enabledDomains', LIFE_DOMAINS)
  const shownGoals = visibleGoals(goals ?? [], enabledDomains)
  const hiddenGoals = (goals?.length ?? 0) - shownGoals.length

  const [editing, setEditing] = useState<StrategicGoal | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [domain, setDomain] = useState<LifeDomain>('career')
  const [priority, setPriority] = useState<Priority>('medium')
  const [status, setStatus] = useState<GoalStatus>('active')
  const [targetDate, setTargetDate] = useState('')
  const [successCriteria, setSuccessCriteria] = useState('')
  const [parentId, setParentId] = useState('')

  const [linking, setLinking] = useState<StrategicGoal | null>(null)
  const [careerIds, setCareerIds] = useState<string[]>([])
  const [financialIds, setFinancialIds] = useState<string[]>([])

  function open(goal: StrategicGoal | 'new') {
    const g = goal === 'new' ? null : goal
    setTitle(g?.title ?? '')
    setDescription(g?.description ?? '')
    setDomain(g?.domain ?? 'career')
    setPriority(g?.priority ?? 'medium')
    setStatus(g?.status ?? 'active')
    setTargetDate(g?.targetDate ?? '')
    setSuccessCriteria(g?.successCriteria ?? '')
    setParentId(g?.parentId ?? '')
    setEditing(goal)
  }

  async function save() {
    if (!title.trim()) return 'Enter a title for the goal.'
    if (parentId && editing !== 'new' && editing && wouldCycle(goals ?? [], editing.id, parentId)) {
      return 'A goal cannot sit under itself or one of its sub-goals.'
    }
    const data = {
      title: title.trim(),
      description: description.trim(),
      domain,
      priority,
      status,
      targetDate: targetDate || null,
      successCriteria: successCriteria.trim(),
      parentId: parentId || null,
    }
    if (editing === 'new') await repos.strategicGoals.create(data)
    else if (editing) await repos.strategicGoals.update(editing.id, data)
  }

  function openLinks(goal: StrategicGoal) {
    const mine = (links ?? []).filter((l) => l.strategicGoalId === goal.id)
    setCareerIds(mine.filter((l) => l.targetType === 'career').map((l) => l.targetId))
    setFinancialIds(mine.filter((l) => l.targetType === 'financial').map((l) => l.targetId))
    setLinking(goal)
  }

  async function saveLinks() {
    if (!linking) return
    await setGoalLinks(linking.id, 'career', careerIds)
    await setGoalLinks(linking.id, 'financial', financialIds)
  }

  const toggle = (list: string[], id: string, set: (next: string[]) => void) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  const nameOf = (id: string) => goals?.find((g) => g.id === id)?.title

  const editingId = editing === 'new' ? null : editing?.id
  const blockedParents = editingId ? descendantsOf(goals ?? [], editingId) : new Set<string>()
  const parents = (goals ?? []).filter((g) => g.id !== editingId && !blockedParents.has(g.id))

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Life goals"
          action={
            <Button onClick={() => open('new')}>
              <Plus size={15} aria-hidden /> Add life goal
            </Button>
          }
        />
        <p className="mb-3 text-muted">
          Broad goals across your life. Link your existing career and finance goals under them. Those goals stay in
          their own sections and nothing moves.
        </p>
        {goals && goals.length === 0 ? (
          <EmptyState title="No life goals yet">
            Add a long-term goal, for example “Become a network engineer by 2027”, then link the career and finance
            goals that support it.
          </EmptyState>
        ) : shownGoals.length === 0 ? (
          <p className="text-muted">
            All your life goals are in hidden domains.{' '}
            <Link to="/setup" className="underline underline-offset-2">
              Change active domains in Setup
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {shownGoals.map((g) => {
              const progress = lifeGoalProgress(g.id, {
                missions: missions ?? [],
                links: links ?? [],
                careerGoals: careerGoals ?? [],
                financialGoals: financialGoals ?? [],
              })
              const parent = g.parentId ? nameOf(g.parentId) : undefined
              return (
                <li key={g.id} className="py-3">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/career/goals/${g.id}`}
                        className="font-medium hover:text-accent-text hover:underline hover:underline-offset-2"
                      >
                        {g.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {DOMAIN_LABEL[g.domain]} · {STATUS_LABEL[g.status]} · {PRIORITY_LABEL[g.priority]} priority
                        {g.targetDate ? ` · target ${g.targetDate}` : ''}
                      </p>
                      {parent ? <p className="mt-1 text-xs text-muted">Under: {parent}</p> : null}
                      {g.description ? <p className="mt-1 text-muted">{g.description}</p> : null}
                      {g.successCriteria ? (
                        <p className="mt-1 text-sm">
                          <span className="text-muted">Success looks like: </span>
                          {g.successCriteria}
                        </p>
                      ) : null}
                      <div className="mt-2 max-w-sm">
                        <p className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-muted">Missions done</span>
                          <span className="num">
                            {progress.missionsTotal > 0
                              ? `${progress.missionsDone} of ${progress.missionsTotal}`
                              : 'none linked yet'}
                          </span>
                        </p>
                        {progress.missionsTotal > 0 ? (
                          <div className="mt-1">
                            <ProgressBar
                              value={progress.percent}
                              label={`${g.title} linked missions done`}
                              height={8}
                              tone="green"
                            />
                          </div>
                        ) : null}
                      </div>
                      {progress.activeGoals.length > 0 || progress.inactiveGoals.length > 0 ? (
                        <div className="mt-1.5 space-y-1 text-xs">
                          {progress.activeGoals.length > 0 ? (
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Link2 size={12} aria-hidden className="text-muted" />
                              <span className="text-muted">Active goals:</span>
                              {progress.activeGoals.map((t) => (
                                <span key={t.id} className="rounded-md border border-line bg-elevated px-1.5 py-0.5">
                                  {t.kind === 'career' ? 'Career' : 'Finance'} · {t.title}
                                </span>
                              ))}
                            </p>
                          ) : (
                            <p className="text-muted">No active linked career or finance goals.</p>
                          )}
                          {progress.inactiveGoals.length > 0 ? (
                            <p className="flex flex-wrap items-center gap-1.5 text-muted">
                              Not active:
                              {progress.inactiveGoals.map((t) => (
                                <span key={t.id} className="rounded-md border border-line px-1.5 py-0.5">
                                  {t.kind === 'career' ? 'Career' : 'Finance'} · {t.title}
                                  {t.status ? ` (${t.status})` : ''}
                                </span>
                              ))}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <Button
                      variant="ghost"
                      className="size-8! px-0!"
                      aria-label={`Link goals to ${g.title}`}
                      onClick={() => openLinks(g)}
                    >
                      <Link2 size={15} />
                    </Button>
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
                      onClick={() => void trash(repos.strategicGoals, g.id)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {hiddenGoals > 0 ? (
          <p className="mt-3 text-xs text-muted">
            {hiddenGoals} {hiddenGoals === 1 ? 'goal is' : 'goals are'} in hidden domains.{' '}
            <Link to="/setup" className="underline underline-offset-2">
              Change active domains in Setup
            </Link>
            .
          </p>
        ) : null}
      </Card>

      <FormDialog
        open={editing !== null}
        title={editing === 'new' ? 'Add life goal' : 'Edit life goal'}
        submitLabel="Save goal"
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Field label="Goal">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Description">
          <textarea
            className={`${inputClass} h-20 py-2`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Domain">
            <select className={inputClass} value={domain} onChange={(e) => setDomain(e.target.value as LifeDomain)}>
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {DOMAIN_LABEL[d]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {(Object.keys(STATUS_LABEL) as GoalStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Target date (optional)">
            <input
              type="date"
              className={inputClass}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Success criteria (optional)">
          <textarea
            className={`${inputClass} h-20 py-2`}
            value={successCriteria}
            onChange={(e) => setSuccessCriteria(e.target.value)}
            placeholder="How will you know this is done?"
          />
        </Field>
        <Field label="Part of (optional)">
          <select className={inputClass} value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">No parent goal</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </Field>
      </FormDialog>

      <FormDialog
        open={linking !== null}
        title={linking ? `Link goals to ${linking.title}` : 'Link goals'}
        submitLabel="Save links"
        onClose={() => setLinking(null)}
        onSubmit={saveLinks}
      >
        <fieldset>
          <legend className="label mb-1.5">Career goals</legend>
          {careerGoals && careerGoals.length === 0 ? (
            <p className="text-xs text-muted">No career goals yet. Add one in Career → Overview.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {careerGoals?.map((g) => (
                <label key={g.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={careerIds.includes(g.id)}
                    onChange={() => toggle(careerIds, g.id, setCareerIds)}
                  />
                  <span>{g.title}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <fieldset>
          <legend className="label mb-1.5">Finance goals</legend>
          {financialGoals && financialGoals.length === 0 ? (
            <p className="text-xs text-muted">No finance goals yet. Add one in Finance → Goals.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {financialGoals?.map((g) => (
                <label key={g.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={financialIds.includes(g.id)}
                    onChange={() => toggle(financialIds, g.id, setFinancialIds)}
                  />
                  <span>{g.title}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <p className="text-xs text-muted">
          To move a linked goal to Trash, remove the link here first. Deleting a life goal moves its links to Trash and
          keeps the career and finance goals.
        </p>
      </FormDialog>
    </div>
  )
}
