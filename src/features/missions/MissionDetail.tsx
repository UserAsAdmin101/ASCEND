import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Pencil } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { RelationChip } from '../../components/ui/RelationChip'
import { repos } from '../../database/repositories'
import { SKILL_LEVELS } from '../../services/calculations/career'
import { explainMissionWhy } from '../../services/calculations/missions'
import { updateMissionLinks } from '../../services/missionActions'
import { lessonPracticeUrl } from '../../services/coursePractice'

export function MissionDetail() {
  const { missionId = '' } = useParams()
  const data = useLiveQuery(async () => {
    const mission = await repos.missions.get(missionId)
    const sourceTask = mission?.projectTaskId ? await repos.projectTasks.get(mission.projectTaskId) : undefined
    return {
      mission,
      sourceTask,
      goals: await repos.strategicGoals.list(),
      skills: await repos.skills.list(),
      categories: await repos.categories.list(),
      projects: await repos.projects.list(),
      milestones: await repos.milestones.list(),
      sessions: (await repos.studySessions.list()).filter((s) => s.missionId === missionId),
    }
  }, [missionId])
  const [editingLinks, setEditingLinks] = useState(false)
  const [goalId, setGoalId] = useState('')
  const [skillId, setSkillId] = useState('')

  if (!data) return null
  const m = data.mission
  if (!m)
    return (
      <EmptyState
        title="Mission not found"
        action={
          <Link className="text-accent-text underline" to="/missions/today">
            Back to missions
          </Link>
        }
      >
        It may have been moved to Trash.
      </EmptyState>
    )

  const skill = m.skillId ? data.skills.find((s) => s.id === m.skillId) : undefined
  const category = m.categoryId ? data.categories.find((c) => c.id === m.categoryId) : undefined
  const goal = m.strategicGoalId ? data.goals.find((g) => g.id === m.strategicGoalId) : undefined
  const why = explainMissionWhy(m, {
    goals: data.goals,
    skills: data.skills,
    projects: data.projects,
    milestones: data.milestones,
  })
  const history = ['completed', 'skipped', 'rescheduled'].includes(m.status)
  const sessions = [...data.sessions].sort((a, b) => b.startTime.localeCompare(a.startTime))

  function openLinks() {
    const current = data?.mission
    setGoalId(current?.strategicGoalId ?? '')
    setSkillId(current?.skillId ?? '')
    setEditingLinks(true)
  }

  return (
    <div className="space-y-4">
      <Link
        to={history ? '/missions/history' : '/missions/today'}
        className="inline-flex items-center gap-1 text-muted hover:text-fg"
      >
        <ArrowLeft size={15} aria-hidden /> {history ? 'History' : 'Today'}
      </Link>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <h2 className="serif text-[30px] leading-tight">{m.title}</h2>
          <Button onClick={openLinks}>
            <Pencil size={14} aria-hidden /> Edit links
          </Button>
        </div>
        <GoalWhy goalId={m.strategicGoalId} goals={data.goals} />
        {!m.strategicGoalId ? <p className="mt-1 text-xs text-muted">No life goal linked.</p> : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="tag">{m.status.replace('_', ' ')}</span>
          <span className="tag">{m.priority} priority</span>
          <span className="num text-xs text-muted">Scheduled {m.scheduledDate}</span>
          <span className="num text-xs text-muted">
            {m.estimateMin ? `${m.estimateMin} min estimate` : 'No estimate'}
            {m.actualMin ? ` · ${m.actualMin} min spent` : ''}
          </span>
        </div>
        {m.description ? <p className="mt-3">{m.description}</p> : null}
        {m.courseLessonId ? (
          <Link
            to={lessonPracticeUrl(m.courseLessonId)}
            className="mt-2 inline-block text-sm text-accent-text underline"
          >
            Open practice lesson
          </Link>
        ) : null}
        {data.sourceTask && data.projects.some((project) => project.id === data.sourceTask?.projectId) ? (
          <p className="mt-2 text-sm">
            Project task:{' '}
            <Link className="underline" to={`/career/projects/${data.sourceTask.projectId}`}>
              {data.sourceTask.title}
            </Link>
          </p>
        ) : null}
        {m.completionNotes ? (
          <p className="mt-3 text-sm">
            <span className="text-muted">Notes: </span>
            {m.completionNotes}
          </p>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Why this matters" />
        <p className="text-sm">
          {why.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        {why.relations.projects.length > 0 || why.relations.milestones.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {why.relations.projects.map((p) => (
              <RelationChip key={p.id} to={`/career/projects/${p.id}`}>
                Project · {p.title} · {p.status.replace('_', ' ')}
              </RelationChip>
            ))}
            {why.relations.milestones.map((ms) => (
              <RelationChip key={ms.id} to={`/career/roadmap/${ms.quarterId}`}>
                Milestone · {ms.title} · {ms.status.replace('_', ' ')}
                {ms.dueDate ? ` · due ${ms.dueDate}` : ''}
              </RelationChip>
            ))}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Relationships" />
        <div className="flex flex-wrap gap-1.5">
          {m.strategicGoalId ? (
            goal ? (
              <RelationChip to={`/career/goals/${goal.id}`}>Life goal · {goal.title}</RelationChip>
            ) : (
              <RelationChip>Life goal in Trash</RelationChip>
            )
          ) : null}
          {skill ? (
            <RelationChip to="/career/skills">
              Skill · {skill.name} · {SKILL_LEVELS[skill.currentLevel]}
            </RelationChip>
          ) : m.skillId ? (
            <RelationChip>Skill in Trash</RelationChip>
          ) : null}
          {category ? (
            <RelationChip>
              {category.type} · {category.name}
            </RelationChip>
          ) : null}
          {m.templateId ? <RelationChip>Recurring mission</RelationChip> : null}
          {!m.strategicGoalId && !skill && !category && !m.templateId ? (
            <p className="text-sm text-muted">No relationships yet.</p>
          ) : null}
        </div>
      </Card>

      {sessions.length > 0 ? (
        <Card>
          <CardHeader title="Study sessions" />
          <ul className="divide-y divide-line">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="num text-xs text-muted">{s.startTime.slice(0, 10)}</span>
                <span className="num text-xs">{Math.round(s.durationSec / 60)} min</span>
                {s.notes ? <p className="w-full text-muted">{s.notes}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <FormDialog
        open={editingLinks}
        title="Edit mission links"
        submitLabel="Save links"
        onClose={() => setEditingLinks(false)}
        onSubmit={async () => {
          await updateMissionLinks(m.id, { strategicGoalId: goalId || null, skillId: skillId || null })
        }}
      >
        <Field label="Life goal (optional)">
          <select className={inputClass} value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">None</option>
            {data.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Skill (optional)">
          <select className={inputClass} value={skillId} onChange={(e) => setSkillId(e.target.value)}>
            <option value="">None</option>
            {data.skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <p className="-mt-2 text-xs text-muted">
          Both links are optional. Leave them empty for small administrative tasks.
        </p>
      </FormDialog>
    </div>
  )
}
