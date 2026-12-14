import { differenceInCalendarDays, parseISO } from 'date-fns'

/**
 * Option C of the AI plan: small rules that read local facts and print one
 * line of advice. No model, no download, no network call. Every tip names the
 * screen that fixes it, so the advice is never a dead end.
 */
export interface TipFacts {
  /** Missions planned for today, in any status. */
  todayTotal: number
  /** Missions from earlier days still open. */
  earlierOpen: number
  weekDone: number
  weekTotal: number
  activeGoals: number
  /** Habits that already reached their weekly target. */
  habitsMet: number
  habitsTotal: number
  /** Accounts that are not soft deleted. */
  accounts: number
  lastBackupAt: string | null
}

export interface Tip {
  id: string
  text: string
  to: string
  link: string
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** Highest priority first. At most three lines, so the card stays readable. */
export function buildTips(f: TipFacts, now: Date = new Date()): Tip[] {
  const tips: Tip[] = []

  if (f.earlierOpen > 0) {
    tips.push({
      id: 'earlier',
      text: `${f.earlierOpen} ${plural(f.earlierOpen, 'mission', 'missions')} from earlier ${plural(f.earlierOpen, 'is', 'are')} still open. Reschedule or close ${plural(f.earlierOpen, 'it', 'them')}.`,
      to: '/missions',
      link: 'Open missions',
    })
  }

  if (f.weekTotal === 0 && f.habitsTotal === 0) {
    tips.push({
      id: 'start',
      text: 'Nothing is planned yet. Add a mission and a habit to start the record.',
      to: '/missions',
      link: 'Plan the week',
    })
  } else if (f.todayTotal === 0 && f.weekTotal > 0) {
    tips.push({
      id: 'empty-day',
      text: 'Nothing is planned for today. Add one mission and finish the day.',
      to: '/missions',
      link: 'Plan today',
    })
  }

  const backupDays = f.lastBackupAt ? differenceInCalendarDays(now, parseISO(f.lastBackupAt)) : null
  if (backupDays === null) {
    tips.push({
      id: 'no-backup',
      text: 'No backup yet. Save one so the record survives a lost phone.',
      to: '/settings/backup',
      link: 'Save a backup',
    })
  } else if (backupDays >= 7) {
    tips.push({
      id: 'old-backup',
      text: `Last backup was ${backupDays} days ago. Save a fresh one.`,
      to: '/settings/backup',
      link: 'Save a backup',
    })
  }

  if (f.habitsTotal > 0 && f.habitsMet < f.habitsTotal) {
    tips.push({
      id: 'habits',
      text: `${f.habitsMet} of ${f.habitsTotal} habit ${plural(f.habitsTotal, 'target', 'targets')} met this week. Log what you did.`,
      to: '/missions/habits',
      link: 'Log a habit',
    })
  }

  if (f.accounts === 0) {
    tips.push({
      id: 'accounts',
      text: 'No accounts recorded yet. Add one to see net worth and savings rate.',
      to: '/finance/accounts',
      link: 'Add an account',
    })
  }

  if (f.weekTotal > 0 && f.weekDone / f.weekTotal < 0.5) {
    tips.push({
      id: 'week',
      text: `${f.weekDone} of ${f.weekTotal} missions done this week. Move one to today.`,
      to: '/missions/upcoming',
      link: 'Open upcoming',
    })
  }

  if (f.activeGoals === 0 && f.weekTotal > 0) {
    tips.push({
      id: 'goals',
      text: 'No active goal is set. Pick one and the roadmap can track it.',
      to: '/career',
      link: 'Set a goal',
    })
  }

  return tips.slice(0, 3)
}
