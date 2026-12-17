import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ExternalLink, Link2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { repos } from '../../database/repositories'
import { isHttpUrl } from '../../services/calculations/career'
import { setProjectMilestones, setProjectSkills } from '../../services/projectActions'

export function ProjectDetail() {
  const { projectId = '' } = useParams()
  const data = useLiveQuery(
    async () => ({
      project: await repos.projects.get(projectId),
      goals: await repos.strategicGoals.list(),
      milestones: await repos.milestones.list(),
      skills: await repos.skills.list(),
      quarters: await repos.quarters.list(),
      milestoneLinks: await repos.projectMilestones.list(),
      skillLinks: await repos.projectSkills.list(),
    }),
    [projectId],
  )
  const [milestoneDialog, setMilestoneDialog] = useState(false)
  const [skillDialog, setSkillDialog] = useState(false)
  const [milestoneIds, setMilestoneIds] = useState<string[]>([])
  const [skillIds, setSkillIds] = useState<string[]>([])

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

  const linkedMilestoneIds = new Set(data.milestoneLinks.filter((l) => l.projectId === p.id).map((l) => l.milestoneId))
  const linkedSkillIds = new Set(data.skillLinks.filter((l) => l.projectId === p.id).map((l) => l.skillId))
  const linkedMilestones = data.milestones.filter((m) => linkedMilestoneIds.has(m.id))
  const linkedSkills = data.skills.filter((s) => linkedSkillIds.has(s.id))

  const toggle = (list: string[], id: string, set: (next: string[]) => void) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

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
