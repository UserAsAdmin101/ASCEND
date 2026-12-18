import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { getSetting, setSetting } from '../../src/database/settings'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { saveOnboarding } from '../../src/services/onboarding'
import {
  clearEnergyCheckIn,
  energyForDate,
  loadPlanningPreferences,
  saveEnergyCheckIn,
  savePlanningPreferences,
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
