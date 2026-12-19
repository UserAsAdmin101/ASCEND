import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Check, Link2, Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { RelationChip } from '../../components/ui/RelationChip'
import { repos } from '../../database/repositories'
import type { Milestone, Quarter } from '../../database/schema'
import { setMilestoneSkills } from '../../services/skillActions'
import { QUARTER_STATUS } from './quarterStatus'
import { trash } from '../../lib/trash'

export function QuarterDetail() {
  const { quarterId = '' } = useParams()
  const data = useLiveQuery(
    async () => ({
      quarter: await repos.quarters.get(quarterId),
      milestones: (await repos.milestones.list()).filter((m) => m.quarterId === quarterId),
      links: await repos.resourceMilestones.list(),
      resources: await repos.resources.list(),
      goals: await repos.strategicGoals.list(),
      milestoneSkills: await repos.milestoneSkills.list(),
      skills: await repos.skills.list(),
    }),
    [quarterId],
  )
  const [draft, setDraft] = useState<Pick<Quarter, 'title' | 'objectives' | 'assessmentCriteria' | 'status'> | null>(
    null,
  )
  const [saved, setSaved] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDue, setNewDue] = useState('')
  const [newGoal, setNewGoal] = useState('')
  const [skillDialogFor, setSkillDialogFor] = useState<Milestone | null>(null)
  const [skillIds, setSkillIds] = useState<string[]>([])

  function openSkills(m: Milestone) {
    setSkillIds(data?.milestoneSkills.filter((l) => l.milestoneId === m.id).map((l) => l.skillId) ?? [])
    setSkillDialogFor(m)
  }

  const toggleSkill = (id: string) =>
    setSkillIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const q = data?.quarter
  const [draftId, setDraftId] = useState<string>()
  if (draftId !== q?.id) {
    setDraftId(q?.id)
    if (q)
      setDraft({ title: q.title, objectives: q.objectives, assessmentCriteria: q.assessmentCriteria, status: q.status })
  }

  if (!data) return null
  if (!q || !draft)
    return (
      <EmptyState
        title="Quarter not found"
        action={
          <Link className="text-accent-text underline" to="/career/roadmap">
            Back to roadmap
          </Link>
        }
      >
        It may have been moved to Trash.
      </EmptyState>
    )

  const set = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) => {
    setDraft({ ...draft, [k]: v })
    setSaved(false)
  }

  async function addMilestone() {
    if (!newTitle.trim()) return
    await repos.milestones.create({
      quarterId,
      title: newTitle.trim(),
      status: 'todo',
      dueDate: newDue || null,
      strategicGoalId: newGoal || null,
    })
    setNewTitle('')
    setNewDue('')
    setNewGoal('')
  }

  return (
    <div className="space-y-4">
      <Link to="/career/roadmap" className="inline-flex items-center gap-1 text-muted hover:text-fg">
        <ArrowLeft size={15} aria-hidden /> Roadmap
      </Link>
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Quarter plan" />
          <div className="space-y-4">
            <label className="block">
              <span className="label mb-1.5 block">Title</span>
              <input className={inputClass} value={draft.title} onChange={(e) => set('title', e.target.value)} />
            </label>
            <p className="num text-xs text-muted">
              {q.startDate} to {q.endDate}
            </p>
            <label className="block">
              <span className="label mb-1.5 block">Status</span>
              <select
                className={inputClass}
                value={draft.status}
                onChange={(e) => set('status', e.target.value as Quarter['status'])}
              >
                {Object.entries(QUARTER_STATUS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Objectives</span>
              <textarea
                className={`${inputClass} h-28 py-2`}
                value={draft.objectives}
                onChange={(e) => set('objectives', e.target.value)}
              />
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Assessment criteria</span>
              <textarea
                className={`${inputClass} h-24 py-2`}
                value={draft.assessmentCriteria}
                onChange={(e) => set('assessmentCriteria', e.target.value)}
                placeholder="What proves this quarter is done?"
              />
            </label>
            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                onClick={async () => {
                  await repos.quarters.update(q.id, { ...draft, title: draft.title.trim() || q.title })
                  setSaved(true)
                }}
              >
                Save quarter
              </Button>
              {saved ? (
                <span role="status" className="text-accent-text">
                  Saved
                </span>
              ) : null}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Milestones" />
          {data.milestones.length === 0 ? (
            <EmptyState title="No milestones yet">Add the concrete results this quarter should produce.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {data.milestones.map((m) => {
                const done = m.status === 'done'
                const linkedSkills = data.skills.filter((s) =>
                  data.milestoneSkills.some((l) => l.milestoneId === m.id && l.skillId === s.id),
                )
                return (
                  <li key={m.id} className="flex items-center gap-3 py-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark ${m.title} as ${done ? 'not done' : 'done'}`}
                      onClick={() => void repos.milestones.update(m.id, { status: done ? 'todo' : 'done' })}
                      className={`grid size-4 shrink-0 place-items-center border border-fg ${done ? 'bg-fg text-bg' : 'hover:bg-elevated'}`}
                    >
                      {done ? <Check size={11} strokeWidth={3} aria-hidden /> : null}
                    </button>
                    <span className={`min-w-0 flex-1 ${done ? 'text-muted line-through' : ''}`}>
                      {m.title}
                      {m.dueDate ? <span className="num ml-2 text-xs text-muted">due {m.dueDate}</span> : null}
                      <GoalWhy goalId={m.strategicGoalId} goals={data.goals} />
                      {data.links
                        .filter((l) => l.milestoneId === m.id)
                        .map((l) => data.resources.find((r) => r.id === l.resourceId))
                        .filter((r) => r !== undefined)
                        .map((r) => (
                          <Link
                            key={r.id}
                            to={`/knowledge/${r.id}`}
                            className="mt-0.5 block text-xs text-accent-text underline underline-offset-2"
                          >
                            {r.title}
                          </Link>
                        ))}
                      {linkedSkills.length > 0 ? (
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          {linkedSkills.map((s) => (
                            <RelationChip key={s.id} to="/career/skills">
                              {s.name}
                            </RelationChip>
                          ))}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      aria-label={`Link skills to ${m.title}`}
                      title="Link skills"
                      className="rounded-md p-1 text-muted hover:text-accent-text"
                      onClick={() => openSkills(m)}
                    >
                      <Link2 size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${m.title} to Trash`}
                      className="rounded-md p-1 text-muted hover:text-danger"
                      onClick={() => void trash(repos.milestones, m.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <form
            className="mt-4 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void addMilestone()
            }}
          >
            <input
              className={`${inputClass} min-w-40 flex-1`}
              aria-label="New milestone"
              placeholder="Build a VLAN lab"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={120}
            />
            <input
              type="date"
              className={`${inputClass} w-40!`}
              aria-label="Due date (optional)"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
            />
            <select
              className={`${inputClass} w-44!`}
              aria-label="Life goal (optional)"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
            >
              <option value="">No life goal</option>
              {data.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
            <Button type="submit" variant="primary">
              <Plus size={15} aria-hidden /> Add
            </Button>
          </form>
        </Card>
      </div>

      <FormDialog
        open={skillDialogFor !== null}
        title={skillDialogFor ? `Link skills to ${skillDialogFor.title}` : 'Link skills'}
        submitLabel="Save links"
        onClose={() => setSkillDialogFor(null)}
        onSubmit={async () => {
          if (skillDialogFor) await setMilestoneSkills(skillDialogFor.id, skillIds)
        }}
      >
        <fieldset>
          <legend className="label mb-1.5">Skills</legend>
          {data.skills.length === 0 ? (
            <p className="text-xs text-muted">No skills yet. Add one in Career → Skills.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {data.skills.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={skillIds.includes(s.id)} onChange={() => toggleSkill(s.id)} />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <p className="text-xs text-muted">This milestone practises the skills you tick.</p>
      </FormDialog>
    </div>
  )
}
