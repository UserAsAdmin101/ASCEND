import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Mission, XpEvent, XpReason, XpSourceType } from '../database/schema'

/**
 * The XP ledger (task V090-001).
 *
 * Every XP award is one row in `xpEvents`. There is no editable total anywhere:
 * the current total is always the sum of the live rows, so every point can be
 * traced to a reason, a source record, a rule version and a time. Rows are never
 * edited. A correction is a new row that points at the original through
 * `reversalOf`, and the unique `dedupeKey` means the same completion cannot
 * grant XP twice, even if the award code runs again.
 */

export const XP_RULE_VERSION = 1

export const XP_REASONS: readonly XpReason[] = [
  'mission_completed',
  'focused_practice',
  'assessment',
  'project_milestone',
  'habit_consistency',
  'manual_adjustment',
  'reversal',
]

export const XP_SOURCE_TYPES: readonly XpSourceType[] = [
  'mission',
  'studySession',
  'skillAssessment',
  'milestone',
  'habitLog',
]

export type XpAwardReason = Exclude<XpReason, 'reversal'>

export interface XpAwardInput {
  completedMissionId?: string
  amount: number
  reason: XpAwardReason
  sourceType?: XpSourceType | null
  sourceId?: string | null
  /** Defaults to XP_RULE_VERSION. Raise it when the rule's numbers change. */
  ruleVersion?: number
  /** UTC ISO time the work happened. Defaults to now. */
  occurredAt?: string
  /** Audit note, such as why a manual adjustment was made. */
  note?: string
  /** Required for a manual adjustment; automatic awards derive it from the source. */
  dedupeKey?: string
}

export interface XpAppendResult {
  event: XpEvent
  /** True when an event with the same dedupe key was already in the ledger. */
  duplicate: boolean
}

const MAX_NOTE = 280
const MAX_KEY = 200
const MAX_ID = 120

/**
 * Stable idempotency key: one row per reason and source record. The rule version
 * is stored on the row as provenance, not in the key, so a later app version
 * with new XP numbers cannot grant the same completion a second time.
 */
export function xpDedupeKey(input: {
  reason: XpReason
  sourceType?: XpSourceType | null
  sourceId?: string | null
}): string {
  return `${input.reason}:${input.sourceType ?? 'none'}:${input.sourceId ?? 'none'}`
}

/** Current XP from ledger rows: live rows only, reversals included as negative amounts. */
export function sumXp(events: XpEvent[]): number {
  return events.filter((event) => event.deletedAt === null).reduce((total, event) => total + event.amount, 0)
}

function cleanIsoTime(value: unknown, fallback: string): string | null {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value !== 'string') return null
  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) return null
  return new Date(parsed).toISOString()
}

interface CleanEvent {
  completedMissionId?: string
  amount: number
  reason: XpReason
  ruleVersion: number
  sourceType: XpSourceType | null
  sourceId: string | null
  occurredAt: string
  reversalOf: string | null
  note: string
  dedupeKey: string
}

/** Validates an award before it reaches the ledger. Returns null for anything malformed. */
function cleanAward(input: XpAwardInput, now: string): CleanEvent | null {
  if (!input || typeof input !== 'object') return null
  if (!Number.isInteger(input.amount) || input.amount === 0) return null
  if (!XP_REASONS.includes(input.reason) || (input.reason as string) === 'reversal') return null
  const ruleVersion = input.ruleVersion ?? XP_RULE_VERSION
  if (!Number.isInteger(ruleVersion) || ruleVersion < 1) return null

  const hasSourceType = input.sourceType !== undefined && input.sourceType !== null
  const hasSourceId = input.sourceId !== undefined && input.sourceId !== null
  if (hasSourceType !== hasSourceId) return null
  if (hasSourceType) {
    if (!XP_SOURCE_TYPES.includes(input.sourceType as XpSourceType)) return null
    if (typeof input.sourceId !== 'string' || !input.sourceId.trim()) return null
  }
  const sourceType = hasSourceType ? (input.sourceType as XpSourceType) : null
  const sourceId = hasSourceType ? (input.sourceId as string).trim().slice(0, MAX_ID) : null

  // Automatic awards always come from a source and always add points. Only a manual
  // adjustment may be negative, and it always needs an explicit audit key.
  if (input.reason === 'manual_adjustment') {
    if (sourceType !== null) return null
    if (typeof input.dedupeKey !== 'string' || !input.dedupeKey.trim()) return null
  } else {
    if (sourceType === null || sourceId === null) return null
    if (input.amount < 0) return null
  }

  const occurredAt = cleanIsoTime(input.occurredAt, now)
  if (!occurredAt) return null
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, MAX_NOTE) : ''
  // Only a manual adjustment uses a caller-supplied key. An automatic award always
  // derives its key from the source, so no caller can award the same record twice.
  const dedupeKey =
    input.reason === 'manual_adjustment'
      ? (input.dedupeKey as string).trim().slice(0, MAX_KEY)
      : xpDedupeKey({ reason: input.reason, sourceType, sourceId })

  return {
    ...(input.reason === 'mission_completed' && input.completedMissionId
      ? { completedMissionId: input.completedMissionId }
      : {}),
    amount: input.amount,
    reason: input.reason,
    ruleVersion,
    sourceType,
    sourceId,
    occurredAt,
    reversalOf: null,
    note,
    dedupeKey,
  }
}

function isConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'ConstraintError'
}

async function appendEvent(database: AscendDB, data: CleanEvent): Promise<XpAppendResult> {
  const table = database.xpEvents
  const existing = await table.where('dedupeKey').equals(data.dedupeKey).first()
  if (existing) return { event: existing, duplicate: true }
  try {
    const event = await createRepos(database).xpEvents.create(data)
    return { event, duplicate: false }
  } catch (error) {
    // Two calls raced on the same key: the unique index keeps one row, and both callers see it.
    if (isConstraintError(error)) {
      const winner = await table.where('dedupeKey').equals(data.dedupeKey).first()
      if (winner) return { event: winner, duplicate: true }
    }
    throw error
  }
}

/**
 * Records one XP award. Running it again for the same source returns the existing
 * event with `duplicate: true` and adds no points, even when the rule version or
 * a supplied key differs. Returns null when the input is malformed.
 */
export async function awardXp(input: XpAwardInput, database: AscendDB = defaultDb): Promise<XpAppendResult | null> {
  const clean = cleanAward(input, new Date().toISOString())
  if (!clean) return null
  return appendEvent(database, clean)
}

/**
 * Reverses one event with a new compensating row (same source, negative amount,
 * `reversalOf` pointing at the original). Reversing the same event twice returns
 * the first reversal with `duplicate: true`. A reversal cannot itself be reversed.
 */
export async function reverseXp(
  eventId: string,
  database: AscendDB = defaultDb,
  options: { occurredAt?: string; note?: string } = {},
): Promise<XpAppendResult | null> {
  const original = await database.xpEvents.get(eventId)
  if (!original || original.deletedAt !== null) return null
  if (original.reason === 'reversal' || original.amount === 0) return null
  const now = new Date().toISOString()
  const occurredAt = cleanIsoTime(options.occurredAt, now)
  if (!occurredAt) return null
  const note = typeof options.note === 'string' ? options.note.trim().slice(0, MAX_NOTE) : ''
  return appendEvent(database, {
    amount: -original.amount,
    reason: 'reversal',
    ruleVersion: original.ruleVersion,
    sourceType: original.sourceType,
    sourceId: original.sourceId,
    occurredAt,
    reversalOf: original.id,
    note,
    dedupeKey: `reversal:${original.id}`.slice(0, MAX_KEY),
  })
}

/** Live ledger rows, oldest first, with a stable order for rows at the same time. */
export async function xpLedger(database: AscendDB = defaultDb): Promise<XpEvent[]> {
  const rows = await createRepos(database).xpEvents.list()
  return rows.sort(
    (a, b) =>
      a.occurredAt.localeCompare(b.occurredAt) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  )
}

/** Current XP total, always derived from the live ledger rows. */
export async function xpTotal(database: AscendDB = defaultDb): Promise<number> {
  return sumXp(await database.xpEvents.toArray())
}

/** Live events that point at one source record. */
export async function xpForSource(
  sourceType: XpSourceType,
  sourceId: string,
  database: AscendDB = defaultDb,
): Promise<XpEvent[]> {
  const rows = await database.xpEvents.where('sourceType').equals(sourceType).toArray()
  return rows.filter((event) => event.deletedAt === null && event.sourceId === sourceId)
}

export const MISSION_COMPLETION_XP = 10
export const XP_PER_LEVEL = 100

export function missionXpLevel(total: number) {
  const xp = Math.max(0, Math.floor(total))
  const progress = xp % XP_PER_LEVEL
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1, progress, remaining: XP_PER_LEVEL - progress }
}

export async function awardMissionCompletionXp(
  mission: Pick<Mission, 'id' | 'xpSourceId'>,
  occurredAt: string,
  database: AscendDB = defaultDb,
) {
  return awardXp(
    {
      amount: MISSION_COMPLETION_XP,
      reason: 'mission_completed',
      sourceType: 'mission',
      completedMissionId: mission.id,
      sourceId: mission.xpSourceId ?? mission.id,
      occurredAt,
    },
    database,
  )
}
