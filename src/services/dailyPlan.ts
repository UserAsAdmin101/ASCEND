import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import type { Mission } from '../database/schema'
import { getSetting, setSetting } from '../database/settings'
import { DEFAULT_ESTIMATE_MIN, suggestMissions, type SuggestOptions } from './calculations/missions'

/** The confirmed part of today's plan: the mission ids the user accepted for one local day. */
export interface DailyPlanState {
  date: string
  accepted: string[]
}

/** Stable fallback for useSetting: a new object each render would look like a change. */
export const NO_DAILY_PLAN: DailyPlanState | null = null

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** A saved plan counts only for its own day. A new day, or damaged data, starts with nothing accepted. */
export function cleanDailyPlan(value: unknown, today: string): DailyPlanState {
  if (!value || typeof value !== 'object') return { date: today, accepted: [] }
  const raw = value as Partial<DailyPlanState>
  if (raw.date !== today || !Array.isArray(raw.accepted)) return { date: today, accepted: [] }
  const seen = new Set<string>()
  const accepted: string[] = []
  for (const id of raw.accepted) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id)
      accepted.push(id)
    }
  }
  return { date: today, accepted }
}

export function planAcceptedIds(value: unknown, today: string): string[] {
  return cleanDailyPlan(value, today).accepted
}

/** Accepts one suggested mission into today's plan. Doing it twice keeps one id. */
export async function acceptPlanMission(
  date: string,
  missionId: string,
  database: AscendDB = defaultDb,
): Promise<void> {
  if (!DATE.test(date) || !missionId) return
  const saved = cleanDailyPlan(await getSetting<unknown>(database, 'dailyPlan', null), date)
  if (saved.accepted.includes(missionId)) return
  await setSetting(database, 'dailyPlan', { date, accepted: [...saved.accepted, missionId] })
}

/** Accepts a whole set of suggested missions at once (the Confirm plan button). */
export async function confirmDailyPlan(
  date: string,
  missionIds: string[],
  database: AscendDB = defaultDb,
): Promise<void> {
  if (!DATE.test(date)) return
  const saved = cleanDailyPlan(await getSetting<unknown>(database, 'dailyPlan', null), date)
  const accepted = [...saved.accepted]
  for (const id of missionIds) {
    if (typeof id === 'string' && id.length > 0 && !accepted.includes(id)) accepted.push(id)
  }
  await setSetting(database, 'dailyPlan', { date, accepted })
}

/** Clears today's accepted list so the suggestions can be reviewed again. */
export async function reopenDailyPlan(database: AscendDB = defaultDb): Promise<void> {
  await setSetting(database, 'dailyPlan', null)
}

export interface DailyPlanSummary {
  /** Open work already committed: missions in progress, plus accepted planned missions. */
  committed: Mission[]
  /** Suggested open missions that are not committed yet. */
  proposed: Mission[]
  committedMin: number
  proposedMin: number
  /** Estimated workload of the whole plan: committed plus proposed. */
  totalMin: number
  /** True when at least one mission is committed and nothing is left waiting for a decision. */
  confirmed: boolean
  completedCount: number
}

export function missionEstimate(m: Pick<Mission, 'estimateMin'>): number {
  return m.estimateMin ?? DEFAULT_ESTIMATE_MIN
}

const sumEstimate = (list: Mission[]) => list.reduce((sum, m) => sum + missionEstimate(m), 0)

/**
 * Builds the daily plan summary from the existing deterministic suggestion. The planner only
 * suggests open missions for today; the user accepts them one by one or together, and work
 * already in progress counts as committed without asking again.
 */
export function buildDailyPlan(input: {
  missions: Mission[]
  suggested: Mission[]
  accepted: string[]
}): DailyPlanSummary {
  const live = input.missions.filter((m) => m.deletedAt === null)
  const accepted = new Set(input.accepted)
  const open = live.filter((m) => m.status === 'planned' || m.status === 'in_progress')
  const committed = open.filter((m) => m.status === 'in_progress' || accepted.has(m.id))
  const committedIds = new Set(committed.map((m) => m.id))
  const proposed = input.suggested.filter(
    (m) => m.deletedAt === null && m.status === 'planned' && !accepted.has(m.id) && !committedIds.has(m.id),
  )
  const committedMin = sumEstimate(committed)
  const proposedMin = sumEstimate(proposed)
  return {
    committed,
    proposed,
    committedMin,
    proposedMin,
    totalMin: committedMin + proposedMin,
    confirmed: proposed.length === 0 && committed.length > 0,
    completedCount: live.filter((m) => m.status === 'completed').length,
  }
}

export interface AdaptiveDailyPlanSummary extends DailyPlanSummary {
  /** The user's budget for ALL unfinished work, not just additional suggestions. */
  budgetMin: number
  /** Capacity left after commitments, before considering suggestions. */
  remainingMin: number
  /** Capacity still unallocated if the proposed missions are accepted. */
  unusedMin: number
  /** Existing commitments over budget; commitments are never silently dropped. */
  overBudgetMin: number
  /** There is still uncommitted planned work, but none fits the remaining budget. */
  noFit: boolean
}

/**
 * Reserve today's accepted and in-progress work first, then use the existing
 * deterministic planner to fill only the remaining budget. Completed, skipped
 * and trashed missions do not consume it. This calculation never writes data
 * or changes commitment state, even when the selected budget shrinks.
 */
export function buildAdaptiveDailyPlan(input: {
  missions: Mission[]
  availableMin: number
  accepted: string[]
  options?: SuggestOptions
}): AdaptiveDailyPlanSummary {
  const budgetMin = Number.isFinite(input.availableMin) ? Math.max(0, Math.floor(input.availableMin)) : 0
  const base = buildDailyPlan({ missions: input.missions, suggested: [], accepted: input.accepted })
  const remainingMin = Math.max(0, budgetMin - base.committedMin)
  const committedIds = new Set(base.committed.map((m) => m.id))
  const candidates = input.missions.filter(
    (m) => m.deletedAt === null && m.status === 'planned' && !committedIds.has(m.id),
  )
  const { suggested } = suggestMissions(candidates, remainingMin, {
    ...input.options,
    allowOversizeFallback: false,
  })
  const plan = buildDailyPlan({ missions: input.missions, suggested, accepted: input.accepted })
  return {
    ...plan,
    budgetMin,
    remainingMin,
    unusedMin: Math.max(0, budgetMin - plan.totalMin),
    overBudgetMin: Math.max(0, plan.committedMin - budgetMin),
    noFit: candidates.length > 0 && plan.proposed.length === 0,
  }
}
