import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ArrowRight, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { repos } from '../../database/repositories'
import type { Project } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { trash } from '../../lib/trash'
import { isHttpUrl } from '../../services/calculations/career'

type Status = Project['status']
const COLUMNS: { id: Status; label: string; roman: string }[] = [
  { id: 'planned', label: 'Planned', roman: 'I' },
  { id: 'in_progress', label: 'In progress', roman: 'II' },
  { id: 'review', label: 'Review', roman: 'III' },
  { id: 'completed', label: 'Completed', roman: 'IV' },
]

export function ProjectsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const projects = useLiveQuery(() => repos.projects.list(), [])
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [goalId, setGoalId] = useState('')

  async function add() {
    if (!title.trim()) return 'Enter a project name.'
    if (repoUrl.trim() && !isHttpUrl(repoUrl.trim())) return 'The link must start with http:// or https://.'
    await repos.projects.create({
      title: title.trim(),
      description,
      status: 'planned',
      startDate: null,
      deadline: deadline || null,
      repoUrl: repoUrl.trim(),
      notes: '',
      strategicGoalId: goalId || null,
    })
    setTitle('')
    setDescription('')
    setDeadline('')
    setRepoUrl('')
    setGoalId('')
  }

  const move = (p: Project, dir: -1 | 1) => {
    const next = COLUMNS[COLUMNS.findIndex((c) => c.id === p.status) + dir]
    if (next) void repos.projects.update(p.id, { status: next.id })
  }

  const total = projects?.length ?? 0
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden /> Add project
        </Button>
        {projects && total === 0 ? (
          <span className="text-muted">No projects yet. Try “Build a home networking lab”.</span>
        ) : null}
      </div>
      <div className="grid gap-[18px] md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col, ci) => {
          const items = (projects ?? []).filter((p) => p.status === col.id)
          return (
            <section key={col.id} aria-label={col.label}>
              <h2
                className={`flex items-baseline gap-2 border-t-[3px] pb-3 pt-2.5 ${col.id === 'completed' ? 'border-green' : 'border-fg'}`}
              >
                <span className="mono text-[9px] text-muted">{col.roman}</span>
                <span className="text-[13.5px] font-bold">{col.label}</span>
                <span className="mono border border-line2 px-1.5 text-[9.5px]">{items.length}</span>
              </h2>
              {items.length === 0 ? (
                <p className="mono border border-dashed border-line2 px-2.5 py-6 text-center text-[9.5px] uppercase tracking-[0.08em] text-muted">
                  Empty
                </p>
              ) : null}
              <ul className="flex flex-col gap-2.5">
                {items.map((p) => {
                  const overdue = p.deadline !== null && p.deadline < today && p.status !== 'completed'
                  return (
                    <li
                      key={p.id}
                      className={`lift border border-line bg-surface px-3 pb-2.5 pt-3 ${overdue ? 'risky' : ''} ${p.status === 'completed' ? 'won' : ''}`}
                    >
                      <Link
                        to={`/career/projects/${p.id}`}
                        className="block text-[13.5px] font-semibold leading-snug hover:text-accent-text"
                      >
                        {p.title}
                      </Link>
                      {p.description ? (
                        <p className="mt-1 line-clamp-3 text-[12px] text-muted">{p.description}</p>
                      ) : null}
                      <GoalWhy goalId={p.strategicGoalId} goals={goals} />
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {p.deadline ? (
                          <span
                            className={`mono text-[9px] uppercase tracking-[0.06em] ${overdue ? 'font-medium text-accent-text' : 'text-muted'}`}
                          >
                            {overdue ? 'Overdue · ' : 'Due '}
                            {p.deadline}
                          </span>
                        ) : null}
                        {p.repoUrl && isHttpUrl(p.repoUrl) ? (
                          <a
                            href={p.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mono ml-auto inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.06em] underline underline-offset-[3px] hover:text-accent-text"
                          >
                            Link <ExternalLink size={10} aria-hidden />
                          </a>
                        ) : null}
                      </div>
                      <div className="mt-2 flex items-center gap-1 border-t border-dashed border-line pt-2">
                        <IconButton
                          className="size-7 border-transparent"
                          disabled={ci === 0}
                          aria-label={`Move ${p.title} to ${COLUMNS[ci - 1]?.label ?? ''}`}
                          onClick={() => move(p, -1)}
                        >
                          <ArrowLeft size={13} />
                        </IconButton>
                        <IconButton
                          className="size-7 border-transparent"
                          disabled={ci === COLUMNS.length - 1}
                          aria-label={`Move ${p.title} to ${COLUMNS[ci + 1]?.label ?? ''}`}
                          onClick={() => move(p, 1)}
                        >
                          <ArrowRight size={13} />
                        </IconButton>
                        <IconButton
                          className="ml-auto size-7 border-transparent text-muted hover:border-transparent hover:bg-elevated hover:text-accent-text"
                          aria-label={`Move ${p.title} to Trash`}
                          onClick={() => void trash(repos.projects, p.id)}
                        >
                          <Trash2 size={13} />
                        </IconButton>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      <FormDialog
        open={adding}
        title="Add project"
        submitLabel="Add project"
        onClose={() => setAdding(false)}
        onSubmit={add}
      >
        <Field label="Project">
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
          <Field label="Deadline (optional)">
            <input type="date" className={inputClass} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </Field>
          <Field label="Repository or docs link">
            <input
              className={inputClass}
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://"
            />
          </Field>
        </div>
        <Field label="Life goal (optional)">
          <select className={inputClass} value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">None</option>
            {goals?.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </Field>
      </FormDialog>
    </div>
  )
}
