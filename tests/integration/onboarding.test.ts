import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { bootstrap } from '../../src/database/bootstrap'
import { createRepos, type Repos } from '../../src/database/repositories'
import { getSetting, setSetting } from '../../src/database/settings'
import type { LifeDomain } from '../../src/database/schema'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import {
  LIFE_DOMAINS,
  cleanDomains,
  cleanDurations,
  isValidTimezone,
  saveOnboarding,
  skipOnboarding,
  visibleGoals,
  windowsFromIds,
} from '../../src/services/onboarding'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`onboarding-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('onboarding helpers', () => {
  it('checks timezones', () => {
    expect(isValidTimezone('Asia/Kolkata')).toBe(true)
    expect(isValidTimezone('America/Los_Angeles')).toBe(true)
    expect(isValidTimezone('Mars/Olympus')).toBe(false)
  })

  it('cleans domains, windows and durations and drops unknown values', () => {
    expect(cleanDomains(['career', 'career', 'unknown' as LifeDomain, 'health'])).toEqual(['career', 'health'])
    expect(windowsFromIds(['night', 'early', 'early', 'nope'])).toEqual([
      { start: '06:00', end: '09:00' },
      { start: '21:00', end: '23:00' },
    ])
    expect(cleanDurations([90, 25, 25, 7, 45])).toEqual([25, 45, 90])
  })

  it('filters goals by enabled domains, and an empty list hides nothing', () => {
    const goals = [
      { title: 'A', domain: 'career' as const },
      { title: 'B', domain: 'health' as const },
      { title: 'C', domain: 'finance' as const },
    ]
    expect(visibleGoals(goals, ['career', 'finance']).map((g) => g.title)).toEqual(['A', 'C'])
    expect(visibleGoals(goals, [])).toEqual(goals)
    expect(visibleGoals(goals)).toEqual(goals)
  })
})

describe('first launch vs existing install', () => {
  it('starts a fresh install with setup open, and keeps it open on reload', async () => {
    await bootstrap(db)
    expect(await getSetting(db, 'setupDone', null)).toBe(false)
    expect(await getSetting<string | null>(db, 'firstUsedAt', null)).not.toBeNull()

    // A second start of the same new install must not look like an upgrade.
    await bootstrap(db)
    expect(await getSetting(db, 'setupDone', null)).toBe(false)
  })

  it('marks an install from before guided setup as set up', async () => {
    await setSetting(db, 'firstUsedAt', '2026-01-01T00:00:00.000Z')
    await bootstrap(db)
    expect(await getSetting(db, 'setupDone', null)).toBe(true)
  })

  it('leaves an existing setup answer alone', async () => {
    await setSetting(db, 'firstUsedAt', '2026-01-01T00:00:00.000Z')
    await setSetting(db, 'setupDone', false)
    await bootstrap(db)
    expect(await getSetting(db, 'setupDone', null)).toBe(false)
  })
})

describe('guided setup saves only what the user gave', () => {
  it('saves name, timezone, domains, windows, durations, goals and the done flag', async () => {
    await saveOnboarding(
      {
        displayName: '  Asha  ',
        timezone: 'America/Los_Angeles',
        enabledDomains: ['career', 'learning'],
        goals: [
          { title: '  Become a network engineer  ', domain: 'career', priority: 'high' },
          { title: '   ', domain: 'career' },
          { title: 'Run a 10k', domain: 'health' },
        ],
        windows: ['evening'],
        durations: [45, 25],
        finish: true,
      },
      db,
    )

    expect(await getSetting(db, 'displayName', '')).toBe('Asha')
    expect(await getSetting(db, 'timezone', '')).toBe('America/Los_Angeles')
    expect(await getSetting<LifeDomain[]>(db, 'enabledDomains', [])).toEqual(['career', 'learning'])
    expect(await getSetting(db, 'availableWindows', [])).toEqual([{ start: '17:00', end: '21:00' }])
    expect(await getSetting<number[]>(db, 'preferredDurations', [])).toEqual([25, 45])
    expect(await getSetting(db, 'setupDone', false)).toBe(true)

    const goals = await repos.strategicGoals.list()
    // Storage order follows the generated ids, so compare by title, not by position.
    expect(goals.map((g) => g.title).sort()).toEqual(['Become a network engineer', 'Run a 10k'])
    expect(goals.find((g) => g.title === 'Become a network engineer')).toMatchObject({
      domain: 'career',
      priority: 'high',
      status: 'active',
      parentId: null,
    })
    expect(goals.find((g) => g.title === 'Run a 10k')).toMatchObject({ domain: 'health', priority: 'medium' })
  })

  it('does not add the same goal twice when a step is saved again', async () => {
    const goals = [
      { title: 'Become a network engineer', domain: 'career' as const },
      { title: 'become a network engineer', domain: 'career' as const },
      { title: 'Run a 10k', domain: 'health' as const },
    ]
    await saveOnboarding({ goals }, db)
    await saveOnboarding({ goals }, db)

    const saved = await repos.strategicGoals.list()
    expect(saved.map((g) => g.title).sort()).toEqual(['Become a network engineer', 'Run a 10k'])
  })

  it('creates no sample finance rows, missions, habits or achievements', async () => {
    await saveOnboarding(
      { displayName: 'Asha', goals: [{ title: 'Learn OSPF', domain: 'learning' }], finish: true },
      db,
    )

    expect(await repos.accounts.list()).toHaveLength(0)
    expect(await repos.transactions.list()).toHaveLength(0)
    expect(await repos.investmentAssets.list()).toHaveLength(0)
    expect(await repos.financialGoals.list()).toHaveLength(0)
    expect(await repos.missions.list()).toHaveLength(0)
    expect(await repos.habits.list()).toHaveLength(0)
    expect(await repos.careerGoals.list()).toHaveLength(0)
    expect(await repos.strategicGoals.list()).toHaveLength(1)
  })

  it('keeps existing settings when a step is skipped and ignores bad values', async () => {
    await setSetting(db, 'displayName', 'Asha')
    await setSetting(db, 'timezone', 'Asia/Kolkata')
    await setSetting(db, 'enabledDomains', ['career'])
    await setSetting(db, 'availableWindows', [{ start: '09:00', end: '12:00' }])

    await saveOnboarding({ timezone: 'Mars/Olympus', enabledDomains: [], windows: ['nope'], durations: [7] }, db)

    expect(await getSetting(db, 'displayName', '')).toBe('Asha')
    expect(await getSetting(db, 'timezone', '')).toBe('Asia/Kolkata')
    expect(await getSetting(db, 'enabledDomains', [])).toEqual(['career'])
    expect(await getSetting(db, 'availableWindows', [])).toEqual([{ start: '09:00', end: '12:00' }])
    expect(await getSetting(db, 'preferredDurations', null)).toBeNull()
    expect(await getSetting(db, 'setupDone', null)).toBeNull()
    expect(await repos.strategicGoals.list()).toHaveLength(0)
  })

  it('skip setup marks setup done and writes nothing else', async () => {
    await skipOnboarding(db)
    expect(await getSetting(db, 'setupDone', false)).toBe(true)
    expect(await getSetting(db, 'displayName', '')).toBe('')
    expect(await getSetting(db, 'enabledDomains', null)).toBeNull()
    expect(await repos.strategicGoals.list()).toHaveLength(0)
    const keys = (await db.settings.toArray()).map((s) => s.key)
    expect(keys).toEqual(['setupDone'])
  })

  it('onboarding settings survive a backup and restore', async () => {
    await saveOnboarding(
      {
        displayName: 'Asha',
        enabledDomains: ['career'],
        windows: ['morning'],
        durations: [25],
        goals: [{ title: 'Pass CCNA', domain: 'career' }],
        finish: true,
      },
      db,
    )
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    const valid = await validateBackup(backup, db)
    expect(valid.ok).toBe(true)

    await repos.strategicGoals.purge((await repos.strategicGoals.list())[0]!.id)
    await setSetting(db, 'enabledDomains', LIFE_DOMAINS)
    await restoreBackup(db, backup)

    expect(await getSetting<LifeDomain[]>(db, 'enabledDomains', [])).toEqual(['career'])
    expect(await getSetting<number[]>(db, 'preferredDurations', [])).toEqual([25])
    expect((await repos.strategicGoals.list()).map((g) => g.title)).toEqual(['Pass CCNA'])
  })
})
