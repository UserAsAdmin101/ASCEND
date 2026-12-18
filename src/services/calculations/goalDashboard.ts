import { differenceInCalendarDays, parseISO } from 'date-fns'
import { localDate } from '../../lib/dates'
import type {
  CareerGoal,
  FinancialGoal,
  LifeDomain,
  Milestone,
  Mission,
  Priority,
  Skill,
  SkillAssessment,
  StrategicGoal,
  StrategicGoalLink,
} from '../../database/schema'
import { lifeGoalProgress } from './career'

/** An active goal with no live activity for this many days is an attention item. */
export const GOAL_ATTENTION_DAYS = 14

export interface GoalEvidence {
  id: string
  kind: 'mission' | 'assessment'
  /** Mission title, or the skill name for a piece of evidence. */
  title: string
  detail: string
  /** Local date, YYYY-MM-DD. */
  date: string
}

export interface GoalProgressCard {
  id: string
  title: string
  domain: LifeDomain
  priority: Priority
  targetDate: string | null
  missionsDone: number
  missionsTotal: number
  percent: number
  milestonesDone: number
  milestonesTotal: number
  /** Earliest open milestone, by due date then title. Done, trashed and missing milestones are skipped. */
  nextMilestone: { id: string; title: string; dueDate: string | null; quarterId: string } | null
  /** Local date of the newest live evidence, or null when there is none. */
  lastActivityDate: string | null
  /** Whole days since the newest evidence, or null when there is none. */
  idleDays: number | null
  /** True when there is no activity yet, or the newest activity is GOAL_ATTENTION_DAYS old or older. */
  needsAttention: boolean
  /** Up to three newest pieces of evidence. */
  evidence: GoalEvidence[]
}

export interface GoalDashboardInput {
  goals: StrategicGoal[]
  links: StrategicGoalLink[]
  careerGoals: CareerGoal[]
  financialGoals: FinancialGoal[]
  missions: Mission[]
  milestones: Milestone[]
  skills: Skill[]
  assessments: SkillAssessment[]
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
const MAX_EVIDENCE = 3

/** Milestones of one goal: done count and the earliest open one. Trashed rows are ignored. */
function milestoneSummary(goalId: string, milestones: Milestone[]) {
  const live = milestones.filter((m) => m.deletedAt === null && m.strategicGoalId === goalId)
  const done = live.filter((m) => m.status === 'done').length
  const open = live
    .filter((m) => m.status !== 'done')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.title.localeCompare(b.title))
  const first = open[0]
  return {
    done,
    total: live.length,
    next: first ? { id: first.id, title: first.title, dueDate: first.dueDate, quarterId: first.quarterId } : null,
  }
}

/**
 * Progress cards for every active life goal. Each card carries mission progress, milestone
 * progress, the next open milestone, the newest evidence (completed missions and skill
 * assessments linked to the goal) and whether the goal needs attention because it has gone quiet.
 */
export function goalProgressCards(input: GoalDashboardInput, today: string, tz: string): GoalProgressCard[] {
  const liveGoals = input.goals.filter((g) => g.deletedAt === null && g.status === 'active')
  const cards = liveGoals.map((goal): GoalProgressCard => {
    const progress = lifeGoalProgress(goal.id, {
      missions: input.missions,
      links: input.links,
      careerGoals: input.careerGoals,
      financialGoals: input.financialGoals,
    })
    const ms = milestoneSummary(goal.id, input.milestones)
    const evidence: GoalEvidence[] = []
    for (const m of input.missions) {
      if (m.deletedAt !== null || m.strategicGoalId !== goal.id || m.status !== 'completed' || !m.completedAt) continue
      evidence.push({
        id: `mission:${m.id}`,
        kind: 'mission',
        title: m.title,
        detail: 'Mission completed',
        date: localDate(m.completedAt, tz),
      })
    }
    const goalSkills = new Map(
      input.skills.filter((s) => s.deletedAt === null && s.strategicGoalId === goal.id).map((s) => [s.id, s]),
    )
    for (const a of input.assessments) {
      if (a.deletedAt !== null) continue
      const skill = goalSkills.get(a.skillId)
      if (!skill) continue
      evidence.push({
        id: `assessment:${a.id}`,
        kind: 'assessment',
        title: skill.name,
        detail: a.evidence.trim(),
        date: a.date,
      })
    }
    evidence.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    const recent = evidence.slice(0, MAX_EVIDENCE)
    const lastActivityDate = recent[0]?.date ?? null
    const rawIdle = lastActivityDate ? differenceInCalendarDays(parseISO(today), parseISO(lastActivityDate)) : null
    const idleDays = rawIdle === null ? null : Math.max(0, rawIdle)
    const needsAttention = idleDays === null || idleDays >= GOAL_ATTENTION_DAYS
    return {
      id: goal.id,
      title: goal.title,
      domain: goal.domain,
      priority: goal.priority,
      targetDate: goal.targetDate,
      missionsDone: progress.missionsDone,
      missionsTotal: progress.missionsTotal,
      percent: progress.percent,
      milestonesDone: ms.done,
      milestonesTotal: ms.total,
      nextMilestone: ms.next,
      lastActivityDate,
      idleDays,
      needsAttention,
      evidence: recent,
    }
  })
  return cards.sort(
    (a, b) =>
      Number(b.needsAttention) - Number(a.needsAttention) ||
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      a.title.localeCompare(b.title),
  )
}
