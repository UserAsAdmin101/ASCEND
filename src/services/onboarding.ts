import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import { setSetting } from '../database/settings'
import type { LifeDomain, Priority } from '../database/schema'

/** Life domains the user can enable or hide. The same list as the life goal domain field (V080-003). */
export const LIFE_DOMAINS: LifeDomain[] = [
  'career',
  'finance',
  'learning',
  'health',
  'relationships',
  'personal',
  'other',
]

export const DOMAIN_LABEL: Record<LifeDomain, string> = {
  career: 'Career',
  finance: 'Finance',
  learning: 'Learning',
  health: 'Health',
  relationships: 'Relationships',
  personal: 'Personal',
  other: 'Other',
}

/** Usual available time windows offered in setup. Stored as start and end local times (HH:MM). */
export const TIME_WINDOWS = [
  { id: 'early', label: 'Early morning', start: '06:00', end: '09:00' },
  { id: 'morning', label: 'Morning', start: '09:00', end: '12:00' },
  { id: 'afternoon', label: 'Afternoon', start: '12:00', end: '17:00' },
  { id: 'evening', label: 'Evening', start: '17:00', end: '21:00' },
  { id: 'night', label: 'Night', start: '21:00', end: '23:00' },
] as const

export type WindowId = (typeof TIME_WINDOWS)[number]['id']

export interface TimeWindow {
  /** Local time, HH:MM. */
  start: string
  /** Local time, HH:MM. */
  end: string
}

/** Preferred mission durations in minutes, offered in setup. */
export const MISSION_DURATIONS = [15, 25, 45, 60, 90]

export interface OnboardingGoal {
  title: string
  domain: LifeDomain
  priority?: Priority
}

export interface OnboardingInput {
  displayName?: string
  timezone?: string
  enabledDomains?: LifeDomain[]
  goals?: OnboardingGoal[]
  windows?: string[]
  durations?: number[]
  /** Marks setup as done so it does not open on its own again. */
  finish?: boolean
}

/** Writes only the parts the user gave; a skipped question leaves its setting unchanged. */
export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone })
    return true
  } catch {
    return false
  }
}

export function cleanDomains(domains: LifeDomain[]): LifeDomain[] {
  return [...new Set(domains.filter((d) => LIFE_DOMAINS.includes(d)))]
}

export function windowsFromIds(ids: string[]): TimeWindow[] {
  const chosen = new Set(ids)
  return TIME_WINDOWS.filter((w) => chosen.has(w.id)).map((w) => ({ start: w.start, end: w.end }))
}

export function cleanDurations(durations: number[]): number[] {
  return [...new Set(durations.filter((n) => MISSION_DURATIONS.includes(n)))].sort((a, b) => a - b)
}

/** Keeps the goals of enabled domains. An empty or missing list means no domain is hidden. */
export function visibleGoals<T extends { domain: LifeDomain }>(goals: T[], enabled?: LifeDomain[] | null): T[] {
  if (!enabled || enabled.length === 0) return goals
  return goals.filter((g) => enabled.includes(g.domain))
}

/**
 * Saves the answers of one setup step (or the final step).
 * Name, timezone, domains, windows and durations use the existing settings keys.
 * Goals become life goals in `strategicGoals`. It never creates finance rows, missions or habits.
 */
export async function saveOnboarding(input: OnboardingInput, database: AscendDB = defaultDb): Promise<void> {
  if (input.displayName !== undefined) {
    await setSetting(database, 'displayName', input.displayName.trim())
  }
  if (input.timezone !== undefined && isValidTimezone(input.timezone)) {
    await setSetting(database, 'timezone', input.timezone)
  }
  if (input.enabledDomains !== undefined) {
    const domains = cleanDomains(input.enabledDomains)
    if (domains.length > 0) await setSetting(database, 'enabledDomains', domains)
  }
  if (input.windows !== undefined) {
    const windows = windowsFromIds(input.windows)
    if (windows.length > 0) await setSetting(database, 'availableWindows', windows)
  }
  if (input.durations !== undefined) {
    const durations = cleanDurations(input.durations)
    if (durations.length > 0) await setSetting(database, 'preferredDurations', durations)
  }

  const repos = createRepos(database)
  const list = input.goals ?? []
  if (list.length > 0) {
    // Pressing Continue again (for example after Back) must not add the same goal twice.
    const goalKey = (title: string, domain: LifeDomain) => `${domain}\n${title.trim().toLowerCase()}`
    const seen = new Set((await repos.strategicGoals.list()).map((g) => goalKey(g.title, g.domain)))
    for (const goal of list) {
      const title = goal.title.trim()
      if (!title) continue
      const domain = LIFE_DOMAINS.includes(goal.domain) ? goal.domain : 'other'
      const key = goalKey(title, domain)
      if (seen.has(key)) continue
      seen.add(key)
      await repos.strategicGoals.create({
        title,
        description: '',
        domain,
        priority: goal.priority ?? 'medium',
        targetDate: null,
        status: 'active',
        successCriteria: '',
        parentId: null,
      })
    }
  }

  if (input.finish) await setSetting(database, 'setupDone', true)
}

/** Leaves setup without writing any answers. The user can open it again from Settings. */
export async function skipOnboarding(database: AscendDB = defaultDb): Promise<void> {
  await setSetting(database, 'setupDone', true)
}
