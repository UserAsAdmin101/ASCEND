import { db, type AscendDB } from '../database/db'
import type { XpEvent, XpReason } from '../database/schema'
import { awardXp, sumXp, xpLedger, xpTotal } from './xpLedger'

export type XpJournalFilter = 'all' | 'earned' | 'adjustments'
export const XP_ADJUSTMENT_LIMIT = 1000
const REASON_LABELS: Record<XpReason, string> = {
  mission_completed: 'Mission completed',
  focused_practice: 'Focused practice',
  assessment: 'Assessment',
  project_milestone: 'Project milestone',
  habit_consistency: 'Habit consistency',
  manual_adjustment: 'Manual correction',
  reversal: 'Reversal',
}
const isCorrection = (event: XpEvent) => event.reason === 'manual_adjustment' || event.reason === 'reversal'

export async function xpJournal(filter: XpJournalFilter, limit: number, database: AscendDB = db) {
  // Dexie liveQuery observes both reads; no explicit transaction is held across filtering.
  const events = await xpLedger(database)
  const visible = events
    .filter((event) => filter === 'all' || (filter === 'adjustments' ? isCorrection(event) : !isCorrection(event)))
    .reverse()
  const page = visible.slice(0, limit)
  const ids = [
    ...new Set(
      page.flatMap((event) =>
        event.sourceType === 'mission' && event.sourceId ? [event.completedMissionId ?? event.sourceId] : [],
      ),
    ),
  ]
  const missions = new Map(
    (ids.length ? await database.missions.bulkGet(ids) : []).flatMap((mission) =>
      mission ? [[mission.id, mission] as const] : [],
    ),
  )
  // Older awards only stored the chain root. Prefer the matching completion.
  const legacy = new Set(
    page.flatMap((e) =>
      e.sourceType === 'mission' &&
      !e.completedMissionId &&
      e.sourceId &&
      missions.get(e.sourceId)?.status !== 'completed'
        ? [e.sourceId]
        : [],
    ),
  )
  const moved = legacy.size
    ? await database.missions
        .filter((m) => !!m.xpSourceId && legacy.has(m.xpSourceId) && m.status === 'completed')
        .toArray()
    : []
  return {
    total: sumXp(events),
    hasMore: visible.length > page.length,
    rows: page.map((event) => {
      const mission =
        event.sourceType === 'mission' && event.sourceId
          ? event.completedMissionId
            ? missions.get(event.completedMissionId)
            : (moved.find((m) => m.xpSourceId === event.sourceId && m.completedAt === event.occurredAt) ??
              missions.get(event.sourceId))
          : undefined
      const source = mission
        ? {
            title: mission.title + (mission.deletedAt ? ' (in Trash)' : ''),
            href: mission.deletedAt ? null : '/missions/mission/' + encodeURIComponent(mission.id),
          }
        : event.sourceType === 'mission'
          ? { title: 'Mission no longer available', href: null }
          : null
      return { event, title: REASON_LABELS[event.reason] ?? 'XP entry', source }
    }),
  }
}

export async function recordXpAdjustment(amount: number, note: string, requestId: string, database: AscendDB = db) {
  const reason = note.trim()
  if (!Number.isSafeInteger(amount) || amount === 0 || Math.abs(amount) > XP_ADJUSTMENT_LIMIT)
    return { ok: false as const, error: 'Enter a non-zero whole number between -1000 and 1000.' }
  if (!reason || reason.length > 280) return { ok: false as const, error: 'Enter a reason of 1 to 280 characters.' }
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(requestId))
    return { ok: false as const, error: 'Invalid correction. Reopen the form and try again.' }
  return database.transaction('rw', database.xpEvents, async () => {
    const dedupeKey = 'xp-journal:' + requestId
    if (await database.xpEvents.where('dedupeKey').equals(dedupeKey).first())
      return { ok: true as const, duplicate: true }
    if (amount < 0 && (await xpTotal(database)) + amount < 0)
      return { ok: false as const, error: 'This correction would take total XP below zero.' }
    const award = await awardXp({ amount, reason: 'manual_adjustment', note: reason, dedupeKey }, database)
    if (!award) return { ok: false as const, error: 'The correction could not be saved.' }
    return { ok: true as const, duplicate: award.duplicate }
  })
}
