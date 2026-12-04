import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from 'date-fns'
import type { HabitLog, JournalEntry, JournalTag, JournalType, Mission, StudySession } from '../../database/schema'
import { localDate, weekRange } from '../../lib/dates'

export type Granularity = 'week' | 'month' | 'quarter' | 'year'

export interface Bucket {
  key: string
  label: string
  start: string
  end: string
  /** The period has not finished yet, so its numbers are incomplete. */ partial: boolean
}

const fmt = (d: Date) => format(d, 'yyyy-MM-dd')

/** The last `count` periods ending with the one that contains today, oldest first. */
export function periodBuckets(today: string, granularity: Granularity, count: number, weekStartsOn: 0 | 1): Bucket[] {
  const t = parseISO(today)
  return Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i
    let start: Date, end: Date, label: string
    if (granularity === 'week') {
      start = addDays(parseISO(weekRange(today, weekStartsOn).start), -7 * back)
      end = addDays(start, 6)
      label = format(start, 'd MMM')
    } else if (granularity === 'month') {
      start = startOfMonth(addMonths(t, -back))
      end = endOfMonth(start)
      label = format(start, 'MMM yy')
    } else if (granularity === 'quarter') {
      start = startOfQuarter(addMonths(t, -3 * back))
      end = endOfQuarter(start)
      label = `Q${Math.floor(start.getMonth() / 3) + 1} ${format(start, 'yy')}`
    } else {
      start = startOfYear(addMonths(t, -12 * back))
      end = endOfYear(start)
      label = format(start, 'yyyy')
    }
    return { key: fmt(start), label, start: fmt(start), end: fmt(end), partial: fmt(end) > today }
  })
}

const sessionDay = (s: StudySession, tz: string) => localDate(s.startTime, tz)

export function studySecondsByBucket(sessions: StudySession[], buckets: Bucket[], tz: string): number[] {
  const out = new Array<number>(buckets.length).fill(0)
  for (const s of sessions) {
    if (s.deletedAt !== null) continue
    const day = sessionDay(s, tz)
    const i = buckets.findIndex((b) => day >= b.start && day <= b.end)
    if (i !== -1) out[i]! += s.durationSec
  }
  return out
}

/** Study seconds per skill (null = not linked to a skill) inside a date range, largest first. */
export function studySecondsBySkill(
  sessions: StudySession[],
  start: string,
  end: string,
  tz: string,
): { skillId: string | null; seconds: number }[] {
  const by = new Map<string | null, number>()
  for (const s of sessions) {
    if (s.deletedAt !== null) continue
    const day = sessionDay(s, tz)
    if (day < start || day > end) continue
    by.set(s.skillId, (by.get(s.skillId) ?? 0) + s.durationSec)
  }
  return [...by.entries()].map(([skillId, seconds]) => ({ skillId, seconds })).sort((a, b) => b.seconds - a.seconds)
}

export interface MissionRate {
  scheduled: number
  completed: number
  rate: number | null
}

/** Skipped and rescheduled missions are not part of the plan. Days after today are not counted yet. */
export function missionRate(missions: Mission[], start: string, end: string, today: string): MissionRate {
  const last = end < today ? end : today
  const planned = missions.filter(
    (m) =>
      m.deletedAt === null &&
      m.status !== 'skipped' &&
      m.status !== 'rescheduled' &&
      m.scheduledDate >= start &&
      m.scheduledDate <= last,
  )
  const completed = planned.filter((m) => m.status === 'completed').length
  return { scheduled: planned.length, completed, rate: planned.length ? completed / planned.length : null }
}

export interface Consistency {
  activeDays: number
  days: number
  rate: number
}

/** Days with at least one completed mission, study session or habit log, out of the days elapsed in the range. */
export function consistency(
  missions: Mission[],
  sessions: StudySession[],
  logs: HabitLog[],
  start: string,
  end: string,
  today: string,
  tz: string,
): Consistency {
  const last = end < today ? end : today
  const days = last < start ? 0 : differenceInCalendarDays(parseISO(last), parseISO(start)) + 1
  const active = new Set<string>()
  const add = (d: string) => {
    if (d >= start && d <= last) active.add(d)
  }
  for (const m of missions)
    if (m.deletedAt === null && m.status === 'completed' && m.completedAt) add(localDate(m.completedAt, tz))
  for (const s of sessions) if (s.deletedAt === null) add(sessionDay(s, tz))
  for (const l of logs) if (l.deletedAt === null && l.amount > 0) add(l.date)
  return { activeDays: active.size, days, rate: days ? active.size / days : 0 }
}

export function habitTotalsByBucket(logs: HabitLog[], habitId: string, buckets: Bucket[]): number[] {
  return buckets.map((b) =>
    logs
      .filter((l) => l.deletedAt === null && l.habitId === habitId && l.date >= b.start && l.date <= b.end)
      .reduce((s, l) => s + l.amount, 0),
  )
}

export function missionRateByBucket(missions: Mission[], buckets: Bucket[], today: string): (number | null)[] {
  return buckets.map((b) => missionRate(missions, b.start, b.end, today).rate)
}

/* ---------- Journal ---------- */

/** The period key an entry of this type belongs to, for any date. */
export function journalKey(type: JournalType, date: string, weekStartsOn: 0 | 1): string {
  if (type === 'daily') return date
  if (type === 'weekly') return weekRange(date, weekStartsOn).start
  return `${date.slice(0, 7)}-01`
}

export function findJournalEntry(entries: JournalEntry[], type: JournalType, key: string): JournalEntry | undefined {
  return entries.find((e) => e.deletedAt === null && e.type === type && e.date === key)
}

export function searchJournal(entries: JournalEntry[], query: string, tag: JournalTag | 'all'): JournalEntry[] {
  const q = query.trim().toLowerCase()
  return entries
    .filter((e) => e.deletedAt === null)
    .filter((e) => tag === 'all' || e.tags.includes(tag))
    .filter(
      (e) =>
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        Object.values(e.prompts).some((v) => v.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
}

/** An entry with no title, text, prompt answers or tags is not worth saving. */
export function isBlankEntry(e: Pick<JournalEntry, 'title' | 'content' | 'prompts' | 'tags'>): boolean {
  return !e.title.trim() && !e.content.trim() && e.tags.length === 0 && Object.values(e.prompts).every((v) => !v.trim())
}

export const PROMPTS: { id: string; label: string }[] = [
  { id: 'accomplished', label: 'What did I accomplish?' },
  { id: 'learned', label: 'What did I learn?' },
  { id: 'slowed', label: 'What slowed me down?' },
  { id: 'improve', label: 'What should I improve tomorrow?' },
  { id: 'avoiding', label: 'What am I avoiding?' },
]
