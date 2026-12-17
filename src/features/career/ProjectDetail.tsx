import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ExternalLink, Link2, Pencil, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { repos } from '../../database/repositories'
import type { ProjectTask } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { localDate, todayIn } from '../../lib/dates'
import { trash } from '../../lib/trash'
import { isHttpUrl } from '../../services/calculations/career'
import { setProjectMilestones, setProjectSkills } from '../../services/projectActions'
import { convertTaskToMission } from '../../services/taskActions'

export function ProjectDetail() {
  const { projectId = '' } = useParams()
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const data = useLiveQuery(
    async () => ({
      project: await repos.projects.get(projectId),
      goals: await repos.strategicGoals.list(),
      milestones: await repos.milestones.list(),
      skills: await repos.skills.list(),
      quarters: await repos.quarters.list(),
      milestoneLinks: await repos.projectMilestones.list(),
      skillLinks: await repos.projectSkills.list(),
      projectTasks: await repos.projectTasks.list(),
    }),
    [projectId],
  )
  const [milestoneDialog, setMilestoneDialog] = useState(false)
  const [skillDialog, setSkillDialog] = useState(false)
  const [milestoneIds, setMilestoneIds] = useState<string[]>([])
  const [skillIds, setSkillIds] = useState<string[]>([])
  const [taskTitle, setTaskTitle] = useState('')
  const [taskGoal, setTaskGoal] = useState('')
  const [taskMessage, setTaskMessage] = useState<{ missionId: string; date: string } | null>(null)
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null)
  const [editTaskTitle, setEditTaskTitle] = useState('')
  const [editTaskGoal, setEditTaskGoal] = useState('')

  if (!data) return null
  const p = data.project
  if (!p)
    return (
      <EmptyState
        title="Project not found"
        action={
          <Link className="text-accent-text underline" to="/career/projects">
            Back to projects
          </Link>
        }
      >
        It may have been moved to Trash.
      </EmptyState>
    )

  const project = p
  const linkedMilestoneIds = new Set(
    data.milestoneLinks.filter((l) => l.projectId === project.id).map((l) => l.milestoneId),
  )
  const linkedSkillIds = new Set(data.skillLinks.filter((l) => l.projectId === project.id).map((l) => l.skillId))
  const linkedMilestones = data.milestones.filter((m) => linkedMilestoneIds.has(m.id))
  const linkedSkills = data.skills.filter((s) => linkedSkillIds.has(s.id))
  const tasks = data.projectTasks.filter((t) => t.projectId === project.id)

  const toggle = (list: string[], id: string, set: (next: string[]) => void) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  async function addTask() {
    if (!taskTitle.trim()) return
    await repos.projectTasks.create({
      projectId: project.id,
      title: taskTitle.trim(),
      status: 'todo',
      strategicGoalId: taskGoal || null,
    })
    setTaskTitle('')
    setTaskGoal('')
  }

  async function convertTask(taskId: string) {
    const mission = await convertTaskToMission(taskId, { scheduledDate: today })
    if (mission) setTaskMessage({ missionId: mission.id, date: today })
  }

  function openTaskEdit(t: ProjectTask) {
    setEditTaskTitle(t.title)
    setEditTaskGoal(t.strategicGoalId ?? '')
    setEditingTask(t)
  }

  async function setTaskDone(t: ProjectTask, done: boolean) {
    await repos.projectTasks.update(t.id, {
      status: done ? 'done' : 'todo',
      completedAt: done ? new Date().toISOString() : null,
    })
  }

  return (
    <div className="space-y-4">
      <Link to="/career/projects" className="inline-flex items-center gap-1 text-muted hover:text-fg">
        <ArrowLeft size={15} aria-hidden /> Projects
      </Link>

      <Card>
        <h2 className="serif text-[30px] leading-tight">{p.title}</h2>
        {p.description ? <p className="mt-2 text-muted">{p.description}</p> : null}
        <GoalWhy goalId={p.strategicGoalId} goals={data.goals} />
        {!p.strategicGoalId ? <p className="mt-1 text-xs text-muted">No life goal linked.</p> : null}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="tag">{p.status.replace('_', ' ')}</span>
          {p.deadline ? <span className="num text-xs text-muted">Due {p.deadline}</span> : null}
          {p.repoUrl && isHttpUrl(p.repoUrl) ? (
            <a
              href={p.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mono inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.06em] underline underline-offset-[3px] hover:text-accent-text"
            >
              Link <ExternalLink size={10} aria-hidden />
            </a>
          ) : null}
        </div>
        {p.notes ? <p className="mt-3 text-sm">{p.notes}</p> : null}
      </Card>

      <Card>
        <CardHeader title="Tasks" />
        {tasks.length === 0 ? (
          <p className="text-sm text-muted">No tasks yet. Add the next concrete step, then convert it to a mission.</p>
        ) : (
          <ul className="divide-y divide-line">
            {tasks.map((t) => {
              const done = t.status === 'done'
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-3 py-2">
                  <input
                    type="checkbox"
                    className="size-4"
                    aria-label={`Mark ${t.title} as ${done ? 'not done' : 'done'}`}
                    checked={done}
                    onChange={() => void setTaskDone(t, !done)}
                  />
                  <span className={`min-w-0 flex-1 ${done ? 'text-muted line-through' : ''}`}>
                    <span className="block">{t.title}</span>
                    {done && t.completedAt ? (
                      <span className="num block text-xs text-muted">Done {localDate(t.completedAt, tz)}</span>
                    ) : null}
                    <GoalWhy goalId={t.strategicGoalId} goals={data.goals} />
                  </span>
                  <Button aria-label={`Convert to mission: ${t.title}`} onClick={() => void convertTask(t.id)}>
                    Convert to mission
                  </Button>
                  <Button
                    variant="ghost"
                    className="size-8! px-0!"
                    aria-label={`Edit ${t.title}`}
                    onClick={() => openTaskEdit(t)}
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    className="size-8! px-0!"
                    aria-label={`Move ${t.title} to Trash`}
                    onClick={() => void trash(repos.projectTasks, t.id)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        {taskMessage ? (
          <p role="status" className="mt-2 text-sm text-accent-text">
            Mission planned for {taskMessage.date}.{' '}
            <Link to={`/missions/mission/${taskMessage.missionId}`} className="underline underline-offset-2">
              Open mission
            </Link>
          </p>
        ) : null}
        <form
          className="mt-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void addTask()
          }}
        >
          <input
            className={`${inputClass} min-w-40 flex-1`}
            aria-label="New task"
            placeholder="Configure inter-VLAN routing"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            maxLength={120}
          />
          <select
            className={`${inputClass} w-44!`}
            aria-label="Task life goal (optional)"
            value={taskGoal}
            onChange={(e) => setTaskGoal(e.target.value)}
          >
            <option value="">No life goal</option>
            {data.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
          <Button type="submit" variant="primary">
            Add task
          </Button>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Milestones"
            action={
              <Button
                onClick={() => {
                  setMilestoneIds([...linkedMilestoneIds])
                  setMilestoneDialog(true)
                }}
              >
                <Link2 size={14} aria-hidden /> Link milestones
              </Button>
            }
          />
          {linkedMilestones.length === 0 ? (
            <p className="text-sm text-muted">No milestones linked yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {linkedMilestones.map((m) => {
                const quarter = data.quarters.find((q) => q.id === m.quarterId)
                return (
                  <li key={m.id} className="py-2">
                    <Link
                      to={`/career/roadmap/${m.quarterId}`}
                      className="text-accent-text underline underline-offset-2"
                    >
                      {m.title}
                    </Link>
                    <p className="num mt-0.5 text-xs text-muted">
                      {m.status.replace('_', ' ')}
                      {m.dueDate ? ` · due ${m.dueDate}` : ''}
                      {quarter ? ` · ${quarter.title}` : ''}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Skills"
            action={
              <Button
                onClick={() => {
                  setSkillIds([...linkedSkillIds])
                  setSkillDialog(true)
                }}
              >
                <Link2 size={14} aria-hidden /> Link skills
              </Button>
            }
          />
          {linkedSkills.length === 0 ? (
            <p className="text-sm text-muted">No skills linked yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {linkedSkills.map((s) => (
                <li key={s.id} className="py-2">
                  <Link to="/career/skills" className="text-accent-text underline underline-offset-2">
                    {s.name}
                  </Link>
                  <p className="num mt-0.5 text-xs text-muted">
                    level {s.currentLevel} of 6 · target {s.targetLevel}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <FormDialog
        open={editingTask !== null}
        title="Edit task"
        submitLabel="Save task"
        onClose={() => setEditingTask(null)}
        onSubmit={async () => {
          if (!editingTask) return
          if (!editTaskTitle.trim()) return 'Enter a task title.'
          await repos.projectTasks.update(editingTask.id, {
            title: editTaskTitle.trim(),
            strategicGoalId: editTaskGoal || null,
          })
        }}
      >
        <Field label="Task">
          <input
            className={inputClass}
            value={editTaskTitle}
            onChange={(e) => setEditTaskTitle(e.target.value)}
            maxLength={120}
          />
        </Field>
        <Field label="Life goal (optional)">
          <select className={inputClass} value={editTaskGoal} onChange={(e) => setEditTaskGoal(e.target.value)}>
            <option value="">None</option>
            {data.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </Field>
      </FormDialog>

      <FormDialog
        open={milestoneDialog}
        title={`Link milestones to ${p.title}`}
        submitLabel="Save links"
        onClose={() => setMilestoneDialog(false)}
        onSubmit={async () => {
          await setProjectMilestones(p.id, milestoneIds)
        }}
      >
        <fieldset>
          <legend className="label mb-1.5">Milestones</legend>
          {data.milestones.length === 0 ? (
            <p className="text-xs text-muted">No milestones yet. Add one in Career → Roadmap.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {data.milestones.map((m) => (
                <label key={m.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={milestoneIds.includes(m.id)}
                    onChange={() => toggle(milestoneIds, m.id, setMilestoneIds)}
                  />
                  <span>{m.title}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <p className="text-xs text-muted">This project links to the milestones you tick.</p>
      </FormDialog>

      <FormDialog
        open={skillDialog}
        title={`Link skills to ${p.title}`}
        submitLabel="Save links"
        onClose={() => setSkillDialog(false)}
        onSubmit={async () => {
          await setProjectSkills(p.id, skillIds)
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
                  <input
                    type="checkbox"
                    checked={skillIds.includes(s.id)}
                    onChange={() => toggle(skillIds, s.id, setSkillIds)}
                  />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <p className="text-xs text-muted">This project practises the skills you tick.</p>
      </FormDialog>
    </div>
  )
}
