import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { RelationChip } from '../../components/ui/RelationChip'
import { repos } from '../../database/repositories'
import type { Skill, SkillAssessment, SkillLevel } from '../../database/schema'
import { SKILL_LEVELS, levelBlocker, practiceHours } from '../../services/calculations/career'
import { removeSkillEvidence } from '../../services/skillActions'
import { todayIn } from '../../lib/dates'
import { useSetting } from '../../hooks/useSetting'
import { toast } from '../../stores/toasts'
import { trash } from '../../lib/trash'

const LEVELS = [1, 2, 3, 4, 5, 6] as SkillLevel[]

export function SkillsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const data = useLiveQuery(
    async () => ({
      skills: await repos.skills.list(),
      assessments: await repos.skillAssessments.list(),
      sessions: await repos.studySessions.list(),
      resourceLinks: await repos.resourceSkills.list(),
      categories: (await repos.categories.list()).filter((c) => c.type === 'skill'),
      goals: await repos.strategicGoals.list(),
      projects: await repos.projects.list(),
      projectSkills: await repos.projectSkills.list(),
      milestones: await repos.milestones.list(),
      milestoneSkills: await repos.milestoneSkills.list(),
    }),
    [],
  )
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [target, setTarget] = useState<SkillLevel>(5)
  const [goalId, setGoalId] = useState('')
  const [blocked, setBlocked] = useState<Record<string, string>>({})
  const [evidenceFor, setEvidenceFor] = useState<Skill | null>(null)
  const [evText, setEvText] = useState('')
  const [evScore, setEvScore] = useState('')
  const [evDate, setEvDate] = useState('')

  const groups = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    const skills = data.skills.filter((s) => s.name.toLowerCase().includes(q))
    const names = new Map(data.categories.map((c) => [c.id, c.name]))
    const by = new Map<string, Skill[]>()
    for (const s of skills) {
      const key = (s.categoryId && names.get(s.categoryId)) || 'Uncategorised'
      by.set(key, [...(by.get(key) ?? []), s])
    }
    return [...by.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [data, query])

  if (!data) return null

  async function changeLevel(skill: Skill, level: SkillLevel) {
    const mine = data!.assessments.filter((a) => a.skillId === skill.id)
    const message = levelBlocker(level, mine)
    setBlocked((b) => ({ ...b, [skill.id]: message ?? '' }))
    if (message) return
    await repos.skills.update(skill.id, {
      currentLevel: level,
      status: level === 1 ? 'not_started' : level >= 6 ? 'completed' : 'in_progress',
    })
  }

  async function addSkill() {
    if (!name.trim()) return 'Enter a skill name.'
    await repos.skills.create({
      name: name.trim(),
      categoryId: categoryId || null,
      currentLevel: 1,
      targetLevel: target,
      status: 'not_started',
      strategicGoalId: goalId || null,
    })
    setName('')
    setGoalId('')
  }

  async function addEvidence() {
    if (!evidenceFor) return
    if (!evText.trim())
      return 'Describe what you built or did. Evidence must be practical, not just a completed course.'
    const score = evScore === '' ? 0 : Number(evScore)
    if (!Number.isFinite(score) || score < 0 || score > 100) return 'Score must be between 0 and 100.'
    await repos.skillAssessments.create({
      skillId: evidenceFor.id,
      score,
      evidence: evText.trim(),
      date: evDate || todayIn(tz),
    })
    setEvText('')
    setEvScore('')
  }

  async function removeEvidence(a: SkillAssessment) {
    const result = await removeSkillEvidence(a.id)
    if (!result) return
    toast(
      result.lowered
        ? 'Evidence moved to Trash. Skill lowered to level 5 until evidence returns.'
        : 'Evidence moved to Trash',
      {
        action: {
          label: 'Undo',
          run: async () => {
            await repos.skillAssessments.restore(a.id)
            if (result.lowered) await repos.skills.update(result.skillId, { currentLevel: 6, status: 'completed' })
          },
        },
      },
    )
  }

  const evidenceList = evidenceFor
    ? data.assessments.filter((a) => a.skillId === evidenceFor.id).sort((a, b) => b.date.localeCompare(a.date))
    : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          className={`${inputClass} max-w-xs`}
          type="search"
          aria-label="Search skills"
          placeholder="Search skills"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus size={15} aria-hidden /> Add skill
        </Button>
      </div>

      {data.skills.length === 0 ? (
        <Card>
          <EmptyState title="No skills yet">
            Add skills like Subnetting or Windows Server. Levels go up as you record practical evidence; Job-ready
            requires it.
          </EmptyState>
        </Card>
      ) : groups.length === 0 ? (
        <p className="text-muted">No skills match “{query}”.</p>
      ) : (
        groups.map(([group, skills]) => (
          <section key={group} aria-label={group}>
            <h2 className="label mb-2">{group}</h2>
            <ul className="space-y-2">
              {skills.map((s) => {
                const n = data.assessments.filter((a) => a.skillId === s.id).length
                const projects = data.projects.filter((p) =>
                  data.projectSkills.some((l) => l.skillId === s.id && l.projectId === p.id),
                )
                const milestones = data.milestones.filter((m) =>
                  data.milestoneSkills.some((l) => l.skillId === s.id && l.milestoneId === m.id),
                )
                return (
                  <li key={s.id} className="rounded-lg border border-line bg-surface p-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                      <div className="min-w-40 flex-1">
                        <p className="font-medium">{s.name}</p>
                        <GoalWhy goalId={s.strategicGoalId} goals={data.goals} />
                        {projects.length > 0 || milestones.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {projects.map((p) => (
                              <RelationChip key={`p-${p.id}`} to={`/career/projects/${p.id}`}>
                                Project · {p.title}
                              </RelationChip>
                            ))}
                            {milestones.map((m) => (
                              <RelationChip key={`m-${m.id}`} to={`/career/roadmap/${m.quarterId}`}>
                                Milestone · {m.title}
                              </RelationChip>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <label className="flex items-center gap-2 text-sm text-muted">
                        Level
                        <select
                          className={`${inputClass} w-40!`}
                          value={s.currentLevel}
                          onChange={(e) => void changeLevel(s, Number(e.target.value) as SkillLevel)}
                        >
                          {LEVELS.map((l) => (
                            <option key={l} value={l}>
                              {l}. {SKILL_LEVELS[l]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex items-center gap-2 text-sm text-muted">
                        Target
                        <select
                          className={`${inputClass} w-40!`}
                          value={s.targetLevel}
                          onChange={(e) =>
                            void repos.skills.update(s.id, { targetLevel: Number(e.target.value) as SkillLevel })
                          }
                        >
                          {LEVELS.map((l) => (
                            <option key={l} value={l}>
                              {l}. {SKILL_LEVELS[l]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="num text-sm text-muted">{practiceHours(s.id, data.sessions)} h practised</span>
                      <Link
                        className="text-sm text-accent-text underline underline-offset-2"
                        to={`/knowledge?skill=${s.id}`}
                      >
                        {data.resourceLinks.filter((l) => l.skillId === s.id).length} resources
                      </Link>
                      <Button
                        onClick={() => {
                          setEvidenceFor(s)
                          setEvDate(todayIn(tz))
                        }}
                      >
                        Evidence ({n})
                      </Button>
                      <Button
                        variant="ghost"
                        className="size-9! px-0!"
                        aria-label={`Move ${s.name} to Trash`}
                        onClick={() => void trash(repos.skills, s.id)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                    {blocked[s.id] ? (
                      <p role="alert" className="mt-2 text-sm text-warning">
                        {blocked[s.id]}
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}

      <FormDialog
        open={adding}
        title="Add skill"
        submitLabel="Add skill"
        onClose={() => setAdding(false)}
        onSubmit={addSkill}
      >
        <Field label="Skill">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Subnetting"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category">
            <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">None</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Target level">
            <select
              className={inputClass}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value) as SkillLevel)}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}. {SKILL_LEVELS[l]}
                </option>
              ))}
            </select>
          </Field>
        </div>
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
      </FormDialog>

      <FormDialog
        open={evidenceFor !== null}
        title={evidenceFor ? `Evidence: ${evidenceFor.name}` : 'Evidence'}
        submitLabel="Add evidence"
        onClose={() => setEvidenceFor(null)}
        onSubmit={addEvidence}
      >
        {evidenceList.length ? (
          <ul className="max-h-40 space-y-2 overflow-y-auto text-sm">
            {evidenceList.map((a) => (
              <li key={a.id} className="flex items-start gap-2 rounded-lg border border-line p-2">
                <span className="min-w-0 flex-1">
                  <span className="num text-xs text-muted">
                    {a.date} · score {a.score}
                  </span>
                  <br />
                  {a.evidence}
                </span>
                <button
                  type="button"
                  aria-label="Move evidence to Trash"
                  className="text-muted hover:text-danger"
                  onClick={() => void removeEvidence(a)}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No evidence recorded yet.</p>
        )}
        <Field label="What did you build or do?">
          <textarea
            className={`${inputClass} h-20 py-2`}
            value={evText}
            onChange={(e) => setEvText(e.target.value)}
            placeholder="Configured three VLANs with inter-VLAN routing in a lab"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date">
            <input type="date" className={inputClass} value={evDate} onChange={(e) => setEvDate(e.target.value)} />
          </Field>
          <Field label="Score 0-100 (optional)">
            <input
              inputMode="numeric"
              className={inputClass}
              value={evScore}
              onChange={(e) => setEvScore(e.target.value.replace(/[^\d.]/g, ''))}
            />
          </Field>
        </div>
      </FormDialog>
    </div>
  )
}
