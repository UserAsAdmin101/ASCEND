import { SORTED_SUBJECTS, loadSubject, type Subject } from '../content'
import type { AscendDB } from '../database/db'
import { createRepos } from '../database/repositories'

export interface SearchHit {
  kind: string
  id: string
  label: string
  detail: string
  to: string
  meta: [string, string][]
}

const PER_KIND = 6
const has = (text: string, q: string) => text.toLowerCase().includes(q)

/** Searches active (not deleted) records across modules. Queries shorter than 2 characters return nothing. */
export async function searchAll(database: AscendDB, query: string, _today: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const r = createRepos(database)
  const [
    missions,
    skills,
    goals,
    lifeGoals,
    milestones,
    projects,
    habits,
    resources,
    notes,
    journal,
    context,
    content,
  ] = await Promise.all([
    r.missions.list(),
    r.skills.list(),
    r.careerGoals.list(),
    r.strategicGoals.list(),
    r.milestones.list(),
    r.projects.list(),
    r.habits.list(),
    r.resources.list(),
    r.resourceNotes.list(),
    r.journalEntries.list(),
    r.contextItems.list(),
    Promise.all(SORTED_SUBJECTS.map((meta) => loadSubject(meta.id))),
  ])
  const hits: SearchHit[] = []
  const take = <T>(items: T[], f: (x: T) => SearchHit) => hits.push(...items.slice(0, PER_KIND).map(f))

  take(
    missions.filter((m) => has(m.title, q) || has(m.completionNotes, q)),
    (m) => ({
      kind: 'Mission',
      id: m.id,
      label: m.title,
      detail: m.scheduledDate,
      meta: [
        ['Date', m.scheduledDate],
        ['Status', m.status.replace('_', ' ')],
        ['Priority', m.priority],
        ['Estimate', m.estimateMin ? `${m.estimateMin} min` : 'none'],
      ],
      to: `/missions/mission/${m.id}`,
    }),
  )
  take(
    skills.filter((s) => has(s.name, q)),
    (s) => ({
      kind: 'Skill',
      id: s.id,
      label: s.name,
      detail: `level ${s.currentLevel}`,
      to: '/career/skills',
      meta: [
        ['Level', `${s.currentLevel} of 6`],
        ['Target', `${s.targetLevel} of 6`],
      ],
    }),
  )
  take(
    goals.filter((g) => has(g.title, q) || has(g.notes, q)),
    (g) => ({
      kind: 'Goal',
      id: g.id,
      label: g.title,
      detail: g.status,
      to: '/career/overview',
      meta: [
        ['Status', g.status],
        ['Target', g.targetDate ?? 'none'],
      ],
    }),
  )
  take(
    lifeGoals.filter((g) => has(g.title, q) || has(g.description, q) || has(g.successCriteria, q)),
    (g) => ({
      kind: 'Life goal',
      id: g.id,
      label: g.title,
      detail: g.domain,
      to: `/career/goals/${g.id}`,
      meta: [
        ['Domain', g.domain],
        ['Status', g.status],
        ['Target', g.targetDate ?? 'none'],
      ],
    }),
  )
  take(
    milestones.filter((m) => has(m.title, q)),
    (m) => ({
      kind: 'Milestone',
      id: m.id,
      label: m.title,
      detail: m.status.replace('_', ' '),
      to: `/career/roadmap/${m.quarterId}`,
      meta: [
        ['Status', m.status.replace('_', ' ')],
        ['Due', m.dueDate ?? 'none'],
      ],
    }),
  )
  take(
    projects.filter((p) => has(p.title, q) || has(p.description, q)),
    (p) => ({
      kind: 'Project',
      id: p.id,
      label: p.title,
      detail: p.status.replace('_', ' '),
      to: `/career/projects/${p.id}`,
      meta: [
        ['Status', p.status.replace('_', ' ')],
        ['Deadline', p.deadline ?? 'none'],
      ],
    }),
  )
  take(
    habits.filter((h) => has(h.name, q)),
    (h) => ({
      kind: 'Habit',
      id: h.id,
      label: h.name,
      detail: h.unit,
      to: '/missions/habits',
      meta: [
        ['Unit', h.unit],
        ['Weekly target', h.targetPerWeek ? String(h.targetPerWeek) : 'none'],
      ],
    }),
  )

  const noteMatches = new Set(notes.filter((n) => has(n.content, q)).map((n) => n.resourceId))
  take(
    resources.filter((x) => has(x.title, q) || has(x.description, q) || noteMatches.has(x.id)),
    (x) => ({
      kind: 'Resource',
      id: x.id,
      label: x.title,
      detail: x.type,
      to: `/knowledge/${x.id}`,
      meta: [
        ['Type', x.type],
        ['Status', x.status.replace('_', ' ')],
        ['Difficulty', x.difficulty],
        ['Rating', x.rating ? `${x.rating} of 5` : 'unrated'],
      ],
    }),
  )
  take(
    journal.filter((j) => has(j.title, q) || has(j.content, q) || Object.values(j.prompts).some((v) => has(v, q))),
    (j) => ({
      kind: 'Journal',
      id: j.id,
      label: j.title || j.content.slice(0, 60) || 'Journal entry',
      detail: `${j.type} · ${j.date}`,
      to: `/journal/${j.date}?type=${j.type}`,
      meta: [
        ['Type', j.type],
        ['Period', j.date],
        ['Tags', j.tags.join(', ') || 'none'],
      ],
    }),
  )
  take(
    context.filter((c) => has(c.title, q) || has(c.detail, q)),
    (c) => ({
      kind: 'Context',
      id: c.id,
      label: c.title,
      detail: `${c.kind} · ${c.confirmed ? 'confirmed' : 'inferred'}`,
      to: '/settings/profile',
      meta: [
        ['Kind', c.kind],
        ['Source', c.source],
        ['Confirmed', c.confirmedAt ? c.confirmedAt.slice(0, 10) : 'not yet'],
      ],
    }),
  )
  // One hit per subject and per course, not per lesson (docs/LEARNING-KB.md).
  const subjects = content.filter((s): s is Subject => s !== undefined)
  take(
    subjects.filter((s) => has(s.title, q) || has(s.summary, q)),
    (s) => ({
      kind: 'Subject',
      id: s.id,
      label: s.title,
      detail: `${s.courses.length} course${s.courses.length === 1 ? '' : 's'}`,
      to: `/knowledge/learn/${s.id}`,
      meta: [
        ['Courses', String(s.courses.length)],
        ['Lessons', String(s.courses.reduce((n, c) => n + c.lessons.length, 0))],
      ],
    }),
  )
  const courses = subjects.flatMap((s) => s.courses.map((c) => ({ subject: s, course: c })))
  take(
    courses.filter(({ course }) => has(course.title, q) || has(course.summary, q)),
    ({ subject, course }) => ({
      kind: 'Course',
      id: `${subject.id}/${course.id}`,
      label: course.title,
      detail: subject.title,
      to: `/knowledge/learn/${subject.id}`,
      meta: [
        ['Subject', subject.title],
        ['Level', course.level],
        ['Lessons', String(course.lessons.length)],
      ],
    }),
  )
  return hits
}
