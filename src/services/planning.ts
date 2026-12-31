import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { getSetting, setSetting } from '../database/settings'
import type { LifeDomain } from '../database/schema'
import { isBusinessDate } from '../lib/dates'
import { LIFE_DOMAINS } from './onboarding'

export type PlanningStyle = 'balanced' | 'quick' | 'deep'
export type MissionSize = 'short' | 'medium' | 'long'
export type EnergyLevel = 'low' | 'normal' | 'high'

/** Local time range, HH:MM. A range that ends before it starts wraps past midnight (for example quiet hours). */
export interface TimeRange {
  start: string
  end: string
}

/** The optional energy check-in for one local day. */
export interface EnergyCheckIn {
  date: string
  level: EnergyLevel
}

/** An explicit available-time choice for one local day, separate from the accepted missions and preferences. */
export interface DailyTimeBudget {
  date: string
  minutes: number
  kind: 'preset' | 'custom'
}

export const DAILY_TIME_BUDGET_KEY = 'dailyTimeBudget'

export const PLANNING_STYLES: { id: PlanningStyle; label: string; hint: string }[] = [
  { id: 'balanced', label: 'Balanced', hint: 'Highest priority first, then oldest.' },
  { id: 'quick', label: 'Quick wins', hint: 'Shortest missions first.' },
  { id: 'deep', label: 'Deep focus', hint: 'Longest missions that fit first.' },
]

export const MISSION_SIZES: { id: MissionSize; label: string; minutes: number }[] = [
  { id: 'short', label: 'Short (15 min)', minutes: 15 },
  { id: 'medium', label: 'Medium (30 min)', minutes: 30 },
  { id: 'long', label: 'Long (60 min)', minutes: 60 },
]

export const ENERGY_LEVELS: { id: EnergyLevel; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'High' },
]

export const DEFAULT_PLANNING_STYLE: PlanningStyle = 'balanced'
export const DEFAULT_MISSION_SIZE: MissionSize = 'medium'
export const DEFAULT_MISSION_MINUTES = 30

// Stable fallbacks for useSetting: a new object or array on each render would sync effects on every render.
export const NO_RANGE: TimeRange | null = null
export const NO_AREAS: LifeDomain[] = []
export const NO_CHECKIN: EnergyCheckIn | null = null

export interface PlanningPreferences {
  style: PlanningStyle
  missionSize: MissionSize
  workingHours: TimeRange | null
  quietHours: TimeRange | null
  priorityAreas: LifeDomain[]
}

export const DEFAULT_PREFERENCES: PlanningPreferences = {
  style: DEFAULT_PLANNING_STYLE,
  missionSize: DEFAULT_MISSION_SIZE,
  workingHours: null,
  quietHours: null,
  priorityAreas: [],
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function isHHMM(value: unknown): value is string {
  return typeof value === 'string' && HHMM.test(value)
}

export function cleanTimeRange(value: unknown): TimeRange | null {
  if (!value || typeof value !== 'object') return null
  const range = value as Partial<TimeRange>
  if (!isHHMM(range.start) || !isHHMM(range.end) || range.start === range.end) return null
  return { start: range.start, end: range.end }
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

/** True when the local time (HH:MM) is inside the range. Start is included and end is not. */
export function timeInRange(time: string, range: TimeRange | null): boolean {
  const clean = cleanTimeRange(range)
  if (!clean || !isHHMM(time)) return false
  const t = minutesOf(time)
  const s = minutesOf(clean.start)
  const e = minutesOf(clean.end)
  return s < e ? t >= s && t < e : t >= s || t < e
}

export function isQuietTime(time: string, quietHours: TimeRange | null): boolean {
  return timeInRange(time, quietHours)
}

/** Minutes from `time` until the range ends, or null when `time` is outside the range. */
export function minutesLeftInWindow(time: string, range: TimeRange | null): number | null {
  const clean = cleanTimeRange(range)
  if (!clean || !isHHMM(time) || !timeInRange(time, clean)) return null
  const t = minutesOf(time)
  const s = minutesOf(clean.start)
  const e = minutesOf(clean.end)
  if (s < e) return e - t
  return t >= s ? 1440 - t + e : e - t
}

export function cleanStyle(value: unknown): PlanningStyle {
  return PLANNING_STYLES.some((s) => s.id === value) ? (value as PlanningStyle) : DEFAULT_PLANNING_STYLE
}

export function cleanMissionSize(value: unknown): MissionSize {
  return MISSION_SIZES.some((s) => s.id === value) ? (value as MissionSize) : DEFAULT_MISSION_SIZE
}

export function cleanPriorityAreas(value: unknown): LifeDomain[] {
  if (!Array.isArray(value)) return []
  const out: LifeDomain[] = []
  for (const item of value) {
    if (LIFE_DOMAINS.includes(item as LifeDomain) && !out.includes(item as LifeDomain)) out.push(item as LifeDomain)
  }
  return out
}

export function defaultEstimateFor(size: MissionSize): number {
  return MISSION_SIZES.find((s) => s.id === size)?.minutes ?? DEFAULT_MISSION_MINUTES
}

/** Reads the saved preferences. Missing or damaged values fall back to the defaults and write nothing. */
export async function loadPlanningPreferences(database: AscendDB = defaultDb): Promise<PlanningPreferences> {
  const [style, missionSize, workingHours, quietHours, priorityAreas] = await Promise.all([
    getSetting<unknown>(database, 'planningStyle', DEFAULT_PLANNING_STYLE),
    getSetting<unknown>(database, 'missionSize', DEFAULT_MISSION_SIZE),
    getSetting<unknown>(database, 'workingHours', null),
    getSetting<unknown>(database, 'quietHours', null),
    getSetting<unknown>(database, 'priorityAreas', NO_AREAS),
  ])
  return {
    style: cleanStyle(style),
    missionSize: cleanMissionSize(missionSize),
    workingHours: cleanTimeRange(workingHours),
    quietHours: cleanTimeRange(quietHours),
    priorityAreas: cleanPriorityAreas(priorityAreas),
  }
}

export interface PlanningPreferencePatch {
  style?: PlanningStyle
  missionSize?: MissionSize
  workingHours?: TimeRange | null
  quietHours?: TimeRange | null
  priorityAreas?: LifeDomain[]
}

/**
 * Saves only the choices the user made on purpose (the preferences screen or the Today energy check-in).
 * No rule or inference writes these keys. Bad values are ignored; null clears an optional range.
 */
export async function savePlanningPreferences(
  patch: PlanningPreferencePatch,
  database: AscendDB = defaultDb,
): Promise<void> {
  if (patch.style !== undefined) {
    if (PLANNING_STYLES.some((s) => s.id === patch.style)) await setSetting(database, 'planningStyle', patch.style)
  }
  if (patch.missionSize !== undefined) {
    if (MISSION_SIZES.some((s) => s.id === patch.missionSize))
      await setSetting(database, 'missionSize', patch.missionSize)
  }
  if (patch.workingHours !== undefined) {
    if (patch.workingHours === null) await setSetting(database, 'workingHours', null)
    else {
      const range = cleanTimeRange(patch.workingHours)
      if (range) await setSetting(database, 'workingHours', range)
    }
  }
  if (patch.quietHours !== undefined) {
    if (patch.quietHours === null) await setSetting(database, 'quietHours', null)
    else {
      const range = cleanTimeRange(patch.quietHours)
      if (range) await setSetting(database, 'quietHours', range)
    }
  }
  if (patch.priorityAreas !== undefined) {
    await setSetting(database, 'priorityAreas', cleanPriorityAreas(patch.priorityAreas))
  }
}

export function cleanEnergyCheckIn(value: unknown): EnergyCheckIn | null {
  if (!value || typeof value !== 'object') return null
  const checkIn = value as Partial<EnergyCheckIn>
  if (typeof checkIn.date !== 'string' || !DATE.test(checkIn.date)) return null
  if (!ENERGY_LEVELS.some((e) => e.id === checkIn.level)) return null
  return { date: checkIn.date, level: checkIn.level as EnergyLevel }
}

export async function saveEnergyCheckIn(
  level: EnergyLevel,
  date: string,
  database: AscendDB = defaultDb,
): Promise<void> {
  if (!ENERGY_LEVELS.some((e) => e.id === level) || !DATE.test(date)) return
  await setSetting(database, 'energyCheckIn', { date, level })
}

export async function clearEnergyCheckIn(database: AscendDB = defaultDb): Promise<void> {
  await setSetting(database, 'energyCheckIn', null)
}

/** The check-in counts only for its own local day. A stale day counts as skipped, not as low energy. */
export function energyForDate(checkIn: unknown, date: string): EnergyLevel | null {
  const clean = cleanEnergyCheckIn(checkIn)
  return clean && clean.date === date ? clean.level : null
}

/** Invalid or older settings/backup values never override the user's dynamic default. Zero is intentional. */
export function cleanDailyTimeBudget(value: unknown): DailyTimeBudget | null {
  if (!value || typeof value !== 'object') return null
  const budget = value as Partial<DailyTimeBudget>
  if (typeof budget.date !== 'string' || !isBusinessDate(budget.date)) return null
  if (
    typeof budget.minutes !== 'number' ||
    !Number.isInteger(budget.minutes) ||
    budget.minutes < 0 ||
    budget.minutes > 9999 ||
    (budget.kind !== 'preset' && budget.kind !== 'custom')
  )
    return null
  return { date: budget.date, minutes: budget.minutes, kind: budget.kind }
}

export function dailyTimeBudgetForDate(value: unknown, date: string): DailyTimeBudget | null {
  const budget = cleanDailyTimeBudget(value)
  return budget?.date === date ? budget : null
}

/** Only an explicit user choice writes this key; it cannot change the daily plan or planning preferences. */
export async function saveDailyTimeBudget(budget: DailyTimeBudget, database: AscendDB = defaultDb): Promise<void> {
  const clean = cleanDailyTimeBudget(budget)
  if (clean) await setSetting(database, DAILY_TIME_BUDGET_KEY, clean)
}

/** A reset affects only today's own override and never an already saved choice for another local day. */
export async function clearDailyTimeBudget(date: string, database: AscendDB = defaultDb): Promise<void> {
  if (!isBusinessDate(date)) return
  await database.transaction('rw', database.settings, async () => {
    const saved = await getSetting<unknown>(database, DAILY_TIME_BUDGET_KEY, null)
    if (dailyTimeBudgetForDate(saved, date)) await setSetting(database, DAILY_TIME_BUDGET_KEY, null)
  })
}

/**
 * The default "I have" minutes for Today. Inside working/study hours it is capped to the time left
 * (rounded down to 5 minutes, at least 5), so the first suggestion fits the rest of the window.
 */
export function plannedMinutesNow(
  preferences: { missionSize: MissionSize; workingHours: TimeRange | null },
  time: string,
  preferredDurations: number[] = [],
): number {
  const base =
    preferredDurations.length > 0
      ? Math.min(...preferredDurations)
      : defaultEstimateFor(cleanMissionSize(preferences.missionSize))
  const left = minutesLeftInWindow(time, preferences.workingHours)
  if (left === null) return base
  const capped = Math.max(5, Math.floor(left / 5) * 5)
  return Math.min(base, capped)
}

/** Life goal ids whose domain is one of the user's priority areas. */
export function priorityGoalIds(goals: { id: string; domain: LifeDomain }[], areas?: LifeDomain[] | null): string[] {
  if (!areas || areas.length === 0) return []
  return goals.filter((g) => areas.includes(g.domain)).map((g) => g.id)
}
