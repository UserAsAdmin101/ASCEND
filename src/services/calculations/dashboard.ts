import { addDays, format, parseISO } from 'date-fns'
import { localDate, weekRange } from '../../lib/dates'
import type { Milestone, Mission, Priority, Quarter, StudySession } from '../../database/schema'

export interface DailySummary {
  total: number
  completed: number
  percent: number
}

/** Skipped and rescheduled missions are not part of the day workload. */
export function dailySummary(missions: Mission[], date: string): DailySummary {
  const today = missions.filter(
    (m) => m.deletedAt === null && m.scheduledDate === date && m.status !== 'skipped' && m.status !== 'rescheduled',
  )
  const completed = today.filter((m) => m.status === 'completed').length
  return { total: today.length, completed, percent: today.length ? Math.round((completed / today.length) * 100) : 0 }
}

export function studySecondsInWeek(sessions: StudySession[], today: string, tz: string, weekStartsOn: 0 | 1): number {
  const { start, end } = weekRange(today, weekStartsOn)
  return sessions
    .filter((s) => s.deletedAt === null)
    .filter((s) => {
      const day = localDate(s.startTime, tz)
      return day >= start && day <= end
    })
    .reduce((sum, s) => sum + s.durationSec, 0)
}

export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

export function sortForToday(missions: Mission[]): Mission[] {
  return [...missions].sort((a, b) => {
    const doneA = a.status === 'completed' ? 1 : 0
    const doneB = b.status === 'completed' ? 1 : 0
    return (
      doneA - doneB || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt)
    )
  })
}

export function currentMilestone(
  quarters: Quarter[],
  milestones: Milestone[],
  date: string,
): { quarter: Quarter; milestone: Milestone } | null {
  const quarter = quarters.find((q) => q.deletedAt === null && q.startDate <= date && date <= q.endDate)
  if (!quarter) return null
  const open = milestones
    .filter((m) => m.deletedAt === null && m.quarterId === quarter.id && m.status !== 'done')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
  const milestone = open[0]
  return milestone ? { quarter, milestone } : null
}

const ACTIVE = (m: Mission) => m.deletedAt === null && m.status !== 'skipped' && m.status !== 'rescheduled'

/** This week's planned missions up to today, and how many are done. */
export function weekCompletion(
  missions: Mission[],
  today: string,
  weekStartsOn: 0 | 1,
): { done: number; total: number; ratio: number } {
  const { start } = weekRange(today, weekStartsOn)
  const inWeek = missions.filter((m) => ACTIVE(m) && m.scheduledDate >= start && m.scheduledDate <= today)
  const done = inWeek.filter((m) => m.status === 'completed').length
  return { done, total: inWeek.length, ratio: inWeek.length ? done / inWeek.length : 0 }
}

/** Missions from before today that are still open. Skipped and rescheduled ones are closed, so they never count. */
export function openFromEarlier(missions: Mission[], today: string): number {
  return missions.filter(
    (m) => m.deletedAt === null && m.scheduledDate < today && (m.status === 'planned' || m.status === 'in_progress'),
  ).length
}

/** Completed missions per week (by completion day) for the last n weeks, oldest first. */
export function weeklyCompleted(missions: Mission[], today: string, tz: string, weekStartsOn: 0 | 1, n = 12): number[] {
  const { start: thisStart } = weekRange(today, weekStartsOn)
  const weekStarts = Array.from({ length: n }, (_, i) => addDays(parseISO(thisStart), -7 * (n - 1 - i)))
  const keys = weekStarts.map((d) => format(d, 'yyyy-MM-dd'))
  const counts = new Array<number>(n).fill(0)
  for (const m of missions) {
    if (m.deletedAt !== null || m.status !== 'completed' || !m.completedAt) continue
    const day = localDate(m.completedAt, tz)
    for (let i = n - 1; i >= 0; i--) {
      if (day >= keys[i]!) {
        if (day <= format(addDays(weekStarts[i]!, 6), 'yyyy-MM-dd')) counts[i]! += 1
        break
      }
    }
  }
  return counts
}

export interface HeatCell {
  date: string
  count: number
  future: boolean
}

/** Completed missions plus study sessions per day for the last `weeks` weeks. Column-major: week by week, then day. */
export function activityGrid(
  missions: Mission[],
  sessions: StudySession[],
  today: string,
  tz: string,
  weekStartsOn: 0 | 1,
  weeks = 13,
): HeatCell[] {
  const { start: thisStart } = weekRange(today, weekStartsOn)
  const first = addDays(parseISO(thisStart), -7 * (weeks - 1))
  const counts = new Map<string, number>()
  const bump = (day: string) => counts.set(day, (counts.get(day) ?? 0) + 1)
  for (const m of missions)
    if (m.deletedAt === null && m.status === 'completed' && m.completedAt) bump(localDate(m.completedAt, tz))
  for (const s of sessions) if (s.deletedAt === null) bump(localDate(s.startTime, tz))
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = format(addDays(first, i), 'yyyy-MM-dd')
    return { date, count: counts.get(date) ?? 0, future: date > today }
  })
}

export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0
  return Math.max(1, Math.min(4, Math.ceil((count / max) * 4))) as 1 | 2 | 3 | 4
}
