import { addDays, format, getDay, parseISO } from 'date-fns'
import type { Milestone, Mission, Priority, Project, Skill, StrategicGoal } from '../../database/schema'
import type { EnergyLevel, PlanningStyle } from '../planning'

export const DEFAULT_ESTIMATE_MIN = 25
const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

export interface SuggestOptions {
  /** Default is `balanced`: priority first, then oldest. */
  style?: PlanningStyle
  /** A low energy check-in favours the shortest missions. Null or missing leaves the style alone. */
  energy?: EnergyLevel | null
  /** During quiet hours the planner also favours the shortest missions. */
  quiet?: boolean
  /** Life goal ids in the user's priority areas. Missions linked to them come first. */
  priorityGoalIds?: string[]
  /** Default preserves the original shortest-task suggestion when nothing fits. */
  allowOversizeFallback?: boolean
}

/**
 * Recommends missions that fit the time available. The default order is highest priority first.
 * Planning style, a low energy check-in, quiet hours and priority areas change the order.
 * By default, if nothing fits, the shortest open mission is offered. A strict planner can disable that fallback.
 */
export function suggestMissions(
  missions: Mission[],
  availableMin: number,
  options: SuggestOptions = {},
): { suggested: Mission[]; totalMin: number } {
  const est = (m: Mission) => m.estimateMin ?? DEFAULT_ESTIMATE_MIN
  const areas = new Set(options.priorityGoalIds ?? [])
  const areaRank = (m: Mission) => (m.strategicGoalId && areas.has(m.strategicGoalId) ? 0 : 1)
  const shortFirst = options.energy === 'low' || options.quiet === true || options.style === 'quick'
  const deepFirst = !shortFirst && options.style === 'deep'
  const open = missions
    .filter((m) => m.deletedAt === null && (m.status === 'planned' || m.status === 'in_progress'))
    .sort((a, b) => {
      const area = areaRank(a) - areaRank(b)
      if (area !== 0) return area
      if (shortFirst) {
        return est(a) - est(b) || ORDER[a.priority] - ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt)
      }
      if (deepFirst) {
        return est(b) - est(a) || ORDER[a.priority] - ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt)
      }
      return ORDER[a.priority] - ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt)
    })
  const suggested: Mission[] = []
  let total = 0
  for (const m of open) {
    if (total + est(m) <= availableMin) {
      suggested.push(m)
      total += est(m)
    }
  }
  if (options.allowOversizeFallback !== false && suggested.length === 0 && open.length > 0) {
    const shortest = [...open].sort((a, b) => est(a) - est(b))[0]!
    return { suggested: [shortest], totalMin: est(shortest) }
  }
  return { suggested, totalMin: total }
}

export interface MissionWhyRelations {
  goal?: Pick<StrategicGoal, 'id' | 'title' | 'domain' | 'parentId'>
  parentGoal?: Pick<StrategicGoal, 'id' | 'title'>
  skill?: Pick<Skill, 'id' | 'name' | 'currentLevel' | 'targetLevel'>
  projects: Pick<Project, 'id' | 'title' | 'status'>[]
  milestones: Pick<Milestone, 'id' | 'title' | 'status' | 'dueDate' | 'quarterId'>[]
  goalGone: boolean
  skillGone: boolean
}

/**
 * Computed explanation of why a mission matters, plus the projects and milestones that
 * work toward the same life goal. A mission with no goal is valid: small administrative
 * tasks do not need one.
 */
export function explainMissionWhy(
  mission: Pick<Mission, 'strategicGoalId' | 'skillId'>,
  data: {
    goals: Pick<StrategicGoal, 'id' | 'title' | 'domain' | 'parentId' | 'deletedAt'>[]
    skills: Pick<Skill, 'id' | 'name' | 'currentLevel' | 'targetLevel' | 'deletedAt'>[]
    projects: Pick<Project, 'id' | 'title' | 'status' | 'strategicGoalId' | 'deletedAt'>[]
    milestones: Pick<Milestone, 'id' | 'title' | 'status' | 'dueDate' | 'quarterId' | 'strategicGoalId' | 'deletedAt'>[]
  },
): { lines: string[]; relations: MissionWhyRelations } {
  const goalId = mission.strategicGoalId ?? null
  const goal = goalId ? data.goals.find((g) => g.id === goalId && g.deletedAt === null) : undefined
  const parentGoal = goal?.parentId ? data.goals.find((g) => g.id === goal.parentId && g.deletedAt === null) : undefined
  const skill = mission.skillId ? data.skills.find((s) => s.id === mission.skillId && s.deletedAt === null) : undefined
  const projects = goal ? data.projects.filter((p) => p.deletedAt === null && p.strategicGoalId === goal.id) : []
  const milestones = goal ? data.milestones.filter((m) => m.deletedAt === null && m.strategicGoalId === goal.id) : []
  const lines: string[] = []
  if (goal) {
    lines.push(`Works toward your life goal “${goal.title}”.`)
    if (parentGoal) lines.push(`That goal sits under “${parentGoal.title}”.`)
  } else if (goalId) {
    lines.push('The linked life goal is in Trash. Pick another, or leave the mission unlinked.')
  } else {
    lines.push('No life goal linked. That is fine for small administrative tasks.')
  }
  if (skill) {
    lines.push(`Builds ${skill.name} (level ${skill.currentLevel} of 6, target ${skill.targetLevel}).`)
  } else if (mission.skillId) {
    lines.push('The linked skill is in Trash.')
  }
  if (projects.length > 0) {
    lines.push(
      `Supports ${projects.length === 1 ? 'project' : 'projects'} for the same goal: ${projects.map((p) => p.title).join(', ')}.`,
    )
  }
  if (milestones.length > 0) {
    lines.push(
      `Moves ${milestones.length === 1 ? 'milestone' : 'milestones'} for the same goal: ${milestones.map((m) => m.title).join(', ')}.`,
    )
  }
  return {
    lines,
    relations: {
      goal: goal ? { id: goal.id, title: goal.title, domain: goal.domain, parentId: goal.parentId } : undefined,
      parentGoal: parentGoal ? { id: parentGoal.id, title: parentGoal.title } : undefined,
      skill: skill
        ? { id: skill.id, name: skill.name, currentLevel: skill.currentLevel, targetLevel: skill.targetLevel }
        : undefined,
      projects: projects.map((p) => ({ id: p.id, title: p.title, status: p.status })),
      milestones: milestones.map((m) => ({
        id: m.id,
        title: m.title,
        status: m.status,
        dueDate: m.dueDate,
        quarterId: m.quarterId,
      })),
      goalGone: Boolean(goalId && !goal),
      skillGone: Boolean(mission.skillId && !skill),
    },
  }
}

/** Rules: "daily", "weekdays", or "weekly:1,3,5" (0 = Sunday ... 6 = Saturday). */
export function matchesRecurrence(rule: string, date: string): boolean {
  const day = getDay(parseISO(date))
  if (rule === 'daily') return true
  if (rule === 'weekdays') return day >= 1 && day <= 5
  if (rule.startsWith('weekly:')) return rule.slice(7).split(',').map(Number).includes(day)
  return false
}

export function describeRecurrence(rule: string): string {
  if (rule === 'daily') return 'Every day'
  if (rule === 'weekdays') return 'Weekdays'
  if (rule.startsWith('weekly:')) {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return rule
      .slice(7)
      .split(',')
      .map((d) => names[Number(d)])
      .filter(Boolean)
      .join(', ')
  }
  return 'Custom'
}

export function datesFrom(from: string, days: number): string[] {
  return Array.from({ length: days + 1 }, (_, i) => format(addDays(parseISO(from), i), 'yyyy-MM-dd'))
}

export interface TimerState {
  missionId: string
  firstStartedAt: string
  accumulatedSec: number
  runningSince: string | null
}

export const startTimer = (missionId: string, now = new Date()): TimerState => ({
  missionId,
  firstStartedAt: now.toISOString(),
  accumulatedSec: 0,
  runningSince: now.toISOString(),
})

export function pauseTimer(t: TimerState, now = new Date()): TimerState {
  return { ...t, accumulatedSec: elapsedSec(t, now), runningSince: null }
}

export const resumeTimer = (t: TimerState, now = new Date()): TimerState =>
  t.runningSince ? t : { ...t, runningSince: now.toISOString() }

export function elapsedSec(t: TimerState, now = new Date()): number {
  const running = t.runningSince
    ? Math.max(0, Math.floor((now.getTime() - new Date(t.runningSince).getTime()) / 1000))
    : 0
  return t.accumulatedSec + running
}

export function formatClock(totalSec: number): string {
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const p = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`
}
