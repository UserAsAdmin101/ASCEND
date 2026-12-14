import { describe, expect, it } from 'vitest'
import { buildTips, type TipFacts } from '../../src/lib/tips'

const NOW = new Date('2026-12-14T12:00:00')

/** Facts that trigger nothing: a planned day, a fresh backup, everything in place. */
const QUIET: TipFacts = {
  todayTotal: 2,
  earlierOpen: 0,
  weekDone: 1,
  weekTotal: 2,
  activeGoals: 1,
  habitsMet: 1,
  habitsTotal: 1,
  accounts: 2,
  lastBackupAt: '2026-12-14T09:00:00',
}

const build = (change: Partial<TipFacts>, now: Date = NOW) => buildTips({ ...QUIET, ...change }, now)
const ids = (facts: Partial<TipFacts>) => build(facts).map((t) => t.id)

/** Everything wrong at once, to see which three lines win. */
const ALL_WRONG: Partial<TipFacts> = {
  todayTotal: 0,
  earlierOpen: 2,
  weekDone: 1,
  weekTotal: 10,
  activeGoals: 0,
  habitsMet: 0,
  habitsTotal: 2,
  accounts: 0,
  lastBackupAt: null,
}

describe('desk notes', () => {
  it('says nothing when nothing needs attention', () => {
    expect(buildTips(QUIET, NOW)).toEqual([])
  })

  it('has no line without a screen to fix it', () => {
    const tips = buildTips({ ...QUIET, ...ALL_WRONG }, NOW)
    expect(tips.length).toBe(3)
    for (const tip of tips) {
      expect(tip.to.startsWith('/')).toBe(true)
      expect(tip.link.length).toBeGreaterThan(0)
      expect(tip.text.length).toBeGreaterThan(0)
    }
  })

  it('keeps one tip per condition', () => {
    expect(ids({ todayTotal: 0 })).toEqual(['empty-day'])
    expect(ids({ accounts: 0 })).toEqual(['accounts'])
    expect(ids({ habitsMet: 0 })).toEqual(['habits'])
  })
})

describe('missions left open', () => {
  it('counts them and reads as plural', () => {
    expect(build({ earlierOpen: 2 })).toEqual([
      {
        id: 'earlier',
        text: '2 missions from earlier are still open. Reschedule or close them.',
        to: '/missions',
        link: 'Open missions',
      },
    ])
  })

  it('reads as singular for one', () => {
    expect(build({ earlierOpen: 1 }).map((t) => t.text)).toEqual([
      '1 mission from earlier is still open. Reschedule or close it.',
    ])
  })

  it('comes before every other line', () => {
    expect(ids({ earlierOpen: 1 }).at(0)).toBe('earlier')
    expect(ids({ earlierOpen: 1, weekTotal: 0, habitsTotal: 0 }).at(0)).toBe('earlier')
  })
})

describe('an empty plan', () => {
  it('asks for a first mission and habit when there is nothing at all', () => {
    expect(ids({ weekTotal: 0, habitsTotal: 0 })).toEqual(['start'])
  })

  it('asks for today only when the week has work and today does not', () => {
    expect(ids({ todayTotal: 0 })).toEqual(['empty-day'])
    expect(ids({ todayTotal: 1 })).toEqual([])
  })

  it('does not ask for a first habit when a mission is planned', () => {
    expect(ids({ weekTotal: 1, habitsTotal: 0 })).toEqual([])
  })
})

describe('backups', () => {
  it('asks for the first backup when there is none', () => {
    expect(build({ lastBackupAt: null })[0]).toMatchObject({ id: 'no-backup', to: '/settings/backup' })
  })

  it('leaves a backup from today or yesterday alone', () => {
    expect(ids({ lastBackupAt: '2026-12-14T01:00:00' })).toEqual([])
    expect(ids({ lastBackupAt: '2026-12-13T23:00:00' })).toEqual([])
  })

  it('asks for a fresh one at seven days, not at six', () => {
    expect(ids({ lastBackupAt: '2026-12-08T09:00:00' })).toEqual([])
    expect(build({ lastBackupAt: '2026-12-07T09:00:00' })[0]).toEqual({
      id: 'old-backup',
      text: 'Last backup was 7 days ago. Save a fresh one.',
      to: '/settings/backup',
      link: 'Save a backup',
    })
  })

  it('counts whole days, so a backup this morning is not old', () => {
    expect(ids({ lastBackupAt: '2026-12-07T23:00:00' })).toEqual(['old-backup'])
    expect(ids({ lastBackupAt: '2026-12-08T00:30:00' })).toEqual([])
  })
})

describe('habits', () => {
  it('nags only while a target is unmet', () => {
    expect(build({ habitsMet: 0, habitsTotal: 2 })[0]).toMatchObject({
      id: 'habits',
      text: '0 of 2 habit targets met this week. Log what you did.',
    })
    expect(ids({ habitsMet: 2, habitsTotal: 2 })).toEqual([])
  })

  it('stays quiet when no habit exists', () => {
    expect(ids({ habitsMet: 0, habitsTotal: 0 })).toEqual([])
  })

  it('uses the singular noun for a single habit', () => {
    expect(
      build({ habitsMet: 0, habitsTotal: 1 })
        .map((t) => t.text)
        .join(),
    ).toContain('1 habit target met')
  })
})

describe('the week', () => {
  it('asks for one mission under half done', () => {
    expect(build({ weekDone: 1, weekTotal: 3 })[0]).toEqual({
      id: 'week',
      text: '1 of 3 missions done this week. Move one to today.',
      to: '/missions/upcoming',
      link: 'Open upcoming',
    })
  })

  it('counts a single unfinished mission as under half, but a finished week as done', () => {
    expect(ids({ weekDone: 0, weekTotal: 1 })).toEqual(['week'])
    expect(ids({ weekDone: 1, weekTotal: 1 })).toEqual([])
  })

  it('speaks at forty percent done, so the cut is half and not lower', () => {
    expect(ids({ weekDone: 2, weekTotal: 5 })).toEqual(['week'])
  })

  it('is quiet at exactly half, or with no missions this week', () => {
    expect(ids({ weekDone: 1, weekTotal: 2 })).toEqual([])
    expect(ids({ weekDone: 0, weekTotal: 0 })).toEqual([])
  })
})

describe('goals', () => {
  it('asks for a goal when the week has work and no goal is active', () => {
    expect(build({ activeGoals: 0 })[0]).toMatchObject({ id: 'goals', to: '/career' })
  })

  it('says nothing while a goal is active, or before any work exists', () => {
    expect(ids({ activeGoals: 1 })).toEqual([])
    expect(ids({ activeGoals: 0, weekTotal: 0, habitsTotal: 0 })).toEqual(['start'])
  })
})

describe('the three-line limit', () => {
  it('keeps the highest priority lines in order', () => {
    expect(ids(ALL_WRONG)).toEqual(['earlier', 'empty-day', 'no-backup'])
  })

  it('stops at three even when more conditions hold', () => {
    const tips = build(ALL_WRONG)
    expect(tips.length).toBe(3)
    expect(ids({ ...ALL_WRONG, todayTotal: 2 })).toEqual(['earlier', 'no-backup', 'habits'])
  })

  it('never repeats a line', () => {
    const list = ids(ALL_WRONG)
    expect(new Set(list).size).toBe(list.length)
  })
})
