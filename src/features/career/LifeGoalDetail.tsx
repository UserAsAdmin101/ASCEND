import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Link2 } from 'lucide-react'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { RelationChip } from '../../components/ui/RelationChip'
import { repos } from '../../database/repositories'
import type { GoalStatus, LifeDomain, Priority } from '../../database/schema'
import { lifeGoalProgress, lifeGoalRelations } from '../../services/calculations/career'

const DOMAIN_LABEL: Record<LifeDomain, string> = {
  career: 'Career',
  finance: 'Finance',
  learning: 'Learning',
  health: 'Health',
  relationships: 'Relationships',
  personal: 'Personal',
  other: 'Other',
}
const STATUS_LABEL: Record<GoalStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  achieved: 'Achieved',
  dropped: 'Dropped',
}
const PRIORITY_LABEL: Record<Priority, string> = { high: 'High', medium: 'Medium', low: 'Low' }

function Chips({ items, empty }: { items: ReactNode[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>
  return <div className="flex flex-wrap gap-1.5">{items}</div>
}

export function LifeGoalDetail() {
  const { goalId = '' } = useParams()
  const data = useLiveQuery(
    async () => ({
      goal: await repos.strategicGoals.get(goalId),
      goals: await repos.strategicGoals.list(),
      links: await repos.strategicGoalLinks.list(),
      careerGoals: await repos.careerGoals.list(),
      financialGoals: await repos.financialGoals.list(),
      missions: await repos.missions.list(),
      milestones: await repos.milestones.list(),
      projects: await repos.projects.list(),
      projectTasks: await repos.projectTasks.list(),
      skills: await repos.skills.list(),
    }),
    [goalId],
  )

  if (!data) return null
  const g = data.goal
  if (!g)
    return (
      <EmptyState
        title="Life goal not found"
        action={
          <Link className="text-accent-text underline" to="/career/goals">
            Back to life goals
          </Link>
        }
      >
        It may have been moved to Trash.
      </EmptyState>
    )

  const parent = g.parentId ? data.goals.find((x) => x.id === g.parentId) : undefined
  const progress = lifeGoalProgress(g.id, {
    missions: data.missions,
    links: data.links,
    careerGoals: data.careerGoals,
    financialGoals: data.financialGoals,
  })
  const rel = lifeGoalRelations(g.id, {
    goals: data.goals,
    missions: data.missions,
    milestones: data.milestones,
    projects: data.projects,
    projectTasks: data.projectTasks,
    skills: data.skills,
  })

  return (
    <div className="space-y-4">
      <Link to="/career/goals" className="inline-flex items-center gap-1 text-muted hover:text-fg">
        <ArrowLeft size={15} aria-hidden /> Life goals
      </Link>

      <Card>
        <h2 className="serif text-[30px] leading-tight">{g.title}</h2>
        <p className="mt-1 text-xs text-muted">
          {DOMAIN_LABEL[g.domain]} · {STATUS_LABEL[g.status]} · {PRIORITY_LABEL[g.priority]} priority
          {g.targetDate ? ` · target ${g.targetDate}` : ''}
        </p>
        {g.parentId ? (
          <p className="mt-2 text-sm">
            <span className="text-muted">Part of: </span>
            {parent ? (
              <Link to={`/career/goals/${parent.id}`} className="text-accent-text underline underline-offset-2">
                {parent.title}
              </Link>
            ) : (
              'Parent goal in Trash'
            )}
          </p>
        ) : null}
        {g.description ? <p className="mt-2 text-muted">{g.description}</p> : null}
        {g.successCriteria ? (
          <p className="mt-2 text-sm">
            <span className="text-muted">Success looks like: </span>
            {g.successCriteria}
          </p>
        ) : null}
        <div className="mt-3 max-w-sm">
          <p className="flex items-center justify-between gap-3 text-xs">
            <span className="text-muted">Missions done</span>
            <span className="num">
              {progress.missionsTotal > 0 ? `${progress.missionsDone} of ${progress.missionsTotal}` : 'none linked yet'}
            </span>
          </p>
          {progress.missionsTotal > 0 ? (
            <div className="mt-1">
              <ProgressBar value={progress.percent} label={`${g.title} linked missions done`} height={8} tone="green" />
            </div>
          ) : null}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Linked goals" />
          <Chips
            empty="No career or finance goals linked yet."
            items={[...progress.activeGoals, ...progress.inactiveGoals].map((t) => (
              <RelationChip key={`${t.kind}-${t.id}`}>
                <Link2 size={11} aria-hidden />
                {t.kind === 'career' ? 'Career' : 'Finance'} · {t.title}
                {t.active ? '' : t.status ? ` (${t.status})` : ' (not active)'}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Sub-goals" />
          <Chips
            empty="No sub-goals yet."
            items={rel.subGoals.map((s) => (
              <RelationChip key={s.id} to={`/career/goals/${s.id}`}>
                {s.title} · {s.status}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Projects" />
          <Chips
            empty="No projects linked to this goal yet."
            items={rel.projects.map((p) => (
              <RelationChip key={p.id} to={`/career/projects/${p.id}`}>
                {p.title} · {p.status.replace('_', ' ')}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Milestones" />
          <Chips
            empty="No milestones linked to this goal yet."
            items={rel.milestones.map((m) => (
              <RelationChip key={m.id} to={`/career/roadmap/${m.quarterId}`}>
                {m.title} · {m.status.replace('_', ' ')}
                {m.dueDate ? ` · due ${m.dueDate}` : ''}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Missions" />
          <Chips
            empty="No missions linked to this goal yet."
            items={rel.missions.map((m) => (
              <RelationChip key={m.id} to={`/missions/mission/${m.id}`}>
                {m.title} · {m.status.replace('_', ' ')} · {m.scheduledDate}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Project tasks" />
          <Chips
            empty="No project tasks linked to this goal yet."
            items={rel.tasks.map((t) => (
              <RelationChip key={t.id} to={`/career/projects/${t.projectId}`}>
                {t.title} · {t.status} · {t.projectTitle}
              </RelationChip>
            ))}
          />
        </Card>

        <Card>
          <CardHeader title="Skills" />
          <Chips
            empty="No skills linked to this goal yet."
            items={rel.skills.map((s) => (
              <RelationChip key={s.id} to="/career/skills">
                {s.name} · level {s.currentLevel} of 6 · target {s.targetLevel}
              </RelationChip>
            ))}
          />
        </Card>
      </div>
    </div>
  )
}
