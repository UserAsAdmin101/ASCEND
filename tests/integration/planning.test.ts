import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { getSetting, setSetting } from '../../src/database/settings'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { saveOnboarding } from '../../src/services/onboarding'
import {
  DAILY_TIME_BUDGET_KEY,
  clearDailyTimeBudget,
  clearEnergyCheckIn,
  dailyTimeBudgetForDate,
  energyForDate,
  loadPlanningPreferences,
  saveDailyTimeBudget,
  saveEnergyCheckIn,
  savePlanningPreferences,
  type DailyTimeBudget,
} from '../../src/services/planning'
import { DEFAULT_PREFERENCES } from '../../src/services/planning'

let n = 0
let db: AscendDB

beforeEach(async () => {
  db = new AscendDB(`planning-${++n}`)
  await db.open()
})

describe('planning preferences', () => {
  it('loads defaults without writing anything', async () => {
    expect(await loadPlanningPreferences(db)).toEqual(DEFAULT_PREFERENCES)
    expect(await db.settings.toArray()).toHaveLength(0)
  })

  it('saves a change and keeps it after reload', async () => {
    await savePlanningPreferences(
      {
        style: 'quick',
        missionSize: 'short',
        workingHours: { start: '09:00', end: '17:00' },
        quietHours: { start: '22:00', end: '07:00' },
        priorityAreas: ['career', 'health'],
      },
      db,
    )
    expect(await loadPlanningPreferences(db)).toEqual({
      style: 'quick',
      missionSize: 'short',
      workingHours: { start: '09:00', end: '17:00' },
      quietHours: { start: '22:00', end: '07:00' },
      priorityAreas: ['career', 'health'],
    })
  })

  it('changes preferences again at any time and clears optional ranges', async () => {
    await savePlanningPreferences({ workingHours: { start: '09:00', end: '12:00' }, style: 'deep' }, db)
    await savePlanningPreferences({ workingHours: null, style: 'balanced' }, db)
    const prefs = await loadPlanningPreferences(db)
    expect(prefs.workingHours).toBeNull()
    expect(prefs.style).toBe('balanced')
  })

  it('ignores bad values and damaged stored values fall back to defaults', async () => {
    await savePlanningPreferences({ style: 'quick', missionSize: 'short' }, db)
    await savePlanningPreferences(
      { style: 'turbo' as never, missionSize: 'huge' as never, workingHours: { start: '9:00', end: '17:00' } },
      db,
    )
    expect((await loadPlanningPreferences(db)).style).toBe('quick')
    expect((await loadPlanningPreferences(db)).missionSize).toBe('short')
    expect((await loadPlanningPreferences(db)).workingHours).toBeNull()

    await setSetting(db, 'planningStyle', 'bogus')
    await setSetting(db, 'priorityAreas', ['career', 'nope', 'career'])
    const prefs = await loadPlanningPreferences(db)
    expect(prefs.style).toBe('balanced')
    expect(prefs.priorityAreas).toEqual(['career'])
  })

  it('stores the energy check-in per day and can skip it', async () => {
    expect(energyForDate(await getSetting(db, 'energyCheckIn', null), '2026-12-18')).toBeNull()
    await saveEnergyCheckIn('low', '2026-12-18', db)
    const saved = await getSetting(db, 'energyCheckIn', null)
    expect(energyForDate(saved, '2026-12-18')).toBe('low')
    expect(energyForDate(saved, '2026-12-19')).toBeNull()
    await clearEnergyCheckIn(db)
    expect(await getSetting(db, 'energyCheckIn', null)).toBeNull()
  })

  it('onboarding and a new day do not overwrite explicit preferences', async () => {
    await savePlanningPreferences({ style: 'deep', missionSize: 'long', priorityAreas: ['learning'] }, db)
    await saveEnergyCheckIn('high', '2026-12-18', db)
    await saveOnboarding({ displayName: 'Asha', windows: ['evening'], durations: [25], finish: true }, db)
    const prefs = await loadPlanningPreferences(db)
    expect(prefs.style).toBe('deep')
    expect(prefs.missionSize).toBe('long')
    expect(prefs.priorityAreas).toEqual(['learning'])
    const checkIn = await getSetting(db, 'energyCheckIn', null)
    expect(energyForDate(checkIn, '2026-12-19')).toBeNull()
  })

  it('preferences survive a backup and restore', async () => {
    await savePlanningPreferences(
      {
        style: 'quick',
        missionSize: 'medium',
        workingHours: { start: '08:30', end: '16:30' },
        quietHours: { start: '21:00', end: '06:00' },
        priorityAreas: ['career'],
      },
      db,
    )
    await saveEnergyCheckIn('low', '2026-12-18', db)
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    const valid = await validateBackup(backup, db)
    expect(valid.ok).toBe(true)

    await savePlanningPreferences({ style: 'deep', priorityAreas: [] }, db)
    await clearEnergyCheckIn(db)
    await restoreBackup(db, backup)

    expect(await loadPlanningPreferences(db)).toMatchObject({
      style: 'quick',
      priorityAreas: ['career'],
      quietHours: { start: '21:00', end: '06:00' },
    })
    expect(energyForDate(await getSetting(db, 'energyCheckIn', null), '2026-12-18')).toBe('low')
  })
})

describe('persisted daily time budget', () => {
  const day = '2026-12-18'
  const tomorrow = '2026-12-19'
  const custom = { date: day, minutes: 15, kind: 'custom' } as const

  it('saves explicit choices for their day and restores them after reopening without touching accepted missions, XP or preferences', async () => {
    await savePlanningPreferences(
      { style: 'quick', missionSize: 'long', workingHours: { start: '09:00', end: '17:00' } },
      db,
    )
    await setSetting(db, 'preferredDurations', [25, 45])
    const accepted = { date: day, accepted: ['already-accepted'] }
    await setSetting(db, 'dailyPlan', accepted)
    const preferences = await loadPlanningPreferences(db)
    const before = await db.settings.toArray()
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)).toBeNull()
    expect(await db.settings.toArray()).toEqual(before)
    await saveDailyTimeBudget(custom, db)
    db.close()
    await db.open()
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)).toEqual(custom)
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), tomorrow)).toBeNull()
    expect(await getSetting(db, 'dailyPlan', null)).toEqual(accepted)
    expect(await loadPlanningPreferences(db)).toEqual(preferences)
    expect(await getSetting(db, 'preferredDurations', null)).toEqual([25, 45])
    expect(await db.xpEvents.toArray()).toEqual([])
  })

  it('stores the latest rapid edit, including zero, and clears only the requested day', async () => {
    await Promise.all([
      saveDailyTimeBudget({ date: day, minutes: 25, kind: 'preset' }, db),
      saveDailyTimeBudget(custom, db),
      saveDailyTimeBudget({ date: day, minutes: 0, kind: 'custom' }, db),
    ])
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)?.minutes).toBe(0)
    await clearDailyTimeBudget(tomorrow, db)
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)?.minutes).toBe(0)
    await clearDailyTimeBudget(day, db)
    expect(await getSetting(db, DAILY_TIME_BUDGET_KEY, null)).toBeNull()
    await saveDailyTimeBudget({ date: tomorrow, minutes: 45, kind: 'preset' }, db)
    await clearDailyTimeBudget(day, db)
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), tomorrow)?.minutes).toBe(45)
  })

  it('ignores invalid writes, tolerates damaged stored values and restores valid backups only for their day', async () => {
    await saveDailyTimeBudget(custom, db)
    for (const bad of [
      { ...custom, minutes: -1 },
      { ...custom, minutes: 10000 },
      { ...custom, minutes: 1.5 },
      { ...custom, minutes: NaN },
      { ...custom, kind: 'bogus' },
      { ...custom, date: '2026-02-30' },
    ]) {
      await saveDailyTimeBudget(bad as DailyTimeBudget, db)
    }
    expect(await getSetting(db, DAILY_TIME_BUDGET_KEY, null)).toEqual(custom)
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    expect((await validateBackup(backup, db)).ok).toBe(true)
    await setSetting(db, DAILY_TIME_BUDGET_KEY, { date: day, minutes: '15', kind: 'custom' })
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)).toBeNull()
    await restoreBackup(db, backup)
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), day)).toEqual(custom)
    expect(dailyTimeBudgetForDate(await getSetting(db, DAILY_TIME_BUDGET_KEY, null), tomorrow)).toBeNull()
    await clearDailyTimeBudget(day, db)
    expect(await getSetting(db, DAILY_TIME_BUDGET_KEY, null)).toBeNull()
  })
})
