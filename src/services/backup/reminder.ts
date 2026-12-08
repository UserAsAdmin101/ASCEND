/**
 * Backup reminder (plan task A20).
 *
 * Pure decision logic, so the rules are tested without a browser: a reminder is
 * only worth showing once there is data to lose, the app has been in use for at
 * least a week, and either a fortnight has passed since the last backup or
 * enough new records have been made since then.
 */

/** Forget about it for this long after "Remind me later". */
export const SNOOZE_DAYS = 7
/** A new user gets a week before being nudged; nothing is at risk yet. */
export const QUIET_FIRST_DAYS = 7
/** "N days": how long a backup stays fresh. */
export const REMIND_AFTER_DAYS = 14
/** "M new records": enough new work to be worth saving, whichever comes first. */
export const REMIND_AFTER_RECORDS = 50

const DAY_MS = 86_400_000

export interface ReminderInput {
  now: Date
  /** When this install first ran; the baseline for someone who has never backed up. */
  firstUsedAt: string | null
  lastBackupAt: string | null
  snoozedUntil: string | null
  /** Every record, including items in Trash. */
  records: number
  /** Record count written when the last backup was made. */
  recordsAtLastBackup: number
}

export type QuietReason = 'no-data' | 'settling-in' | 'snoozed' | 'recent-backup'

export type ReminderDecision =
  { show: false; reason: QuietReason } | { show: true; never: boolean; daysSinceBackup: number; newRecords: number }

/** Whole days between two instants, so a timezone or a DST change cannot move the result. */
function wholeDays(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / DAY_MS)
}

export function backupReminder(input: ReminderInput): ReminderDecision {
  // Nothing recorded yet: losing it would cost nothing, so stay quiet.
  if (input.records === 0) return { show: false, reason: 'no-data' }

  const snoozedUntil = input.snoozedUntil ? new Date(input.snoozedUntil) : null
  if (snoozedUntil && !Number.isNaN(snoozedUntil.getTime()) && input.now < snoozedUntil) {
    return { show: false, reason: 'snoozed' }
  }

  const baseline = input.lastBackupAt ?? input.firstUsedAt
  if (!baseline) return { show: false, reason: 'settling-in' }

  const daysSinceBackup = wholeDays(new Date(baseline), input.now)
  if (!input.lastBackupAt && daysSinceBackup < QUIET_FIRST_DAYS) {
    return { show: false, reason: 'settling-in' }
  }

  const newRecords = Math.max(0, input.records - input.recordsAtLastBackup)
  if (daysSinceBackup >= REMIND_AFTER_DAYS || newRecords >= REMIND_AFTER_RECORDS) {
    return { show: true, never: !input.lastBackupAt, daysSinceBackup, newRecords }
  }
  return { show: false, reason: 'recent-backup' }
}

/** Where "Remind me later" parks the banner. */
export function nextSnoozeEnd(now: Date, days = SNOOZE_DAYS): string {
  return new Date(now.getTime() + days * DAY_MS).toISOString()
}

/** The sentence the banner shows, kept here so it can be tested as text. */
export function reminderMessage(decision: Extract<ReminderDecision, { show: true }>): string {
  if (decision.never) {
    const single = decision.newRecords === 1
    return `You have not backed up yet. ${decision.newRecords} ${single ? 'record lives' : 'records live'} only in this browser, and clearing site data removes ${single ? 'it' : 'them'}.`
  }
  const days = decision.daysSinceBackup === 1 ? 'day' : 'days'
  const records =
    decision.newRecords === 0
      ? ''
      : ` ${decision.newRecords} ${decision.newRecords === 1 ? 'record has' : 'records have'} been added since then.`
  return `Your last backup was ${decision.daysSinceBackup} ${days} ago.${records}`
}
