import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  cleanEnergyCheckIn,
  cleanMissionSize,
  cleanPriorityAreas,
  cleanStyle,
  cleanTimeRange,
  defaultEstimateFor,
  energyForDate,
  isHHMM,
  isQuietTime,
  minutesLeftInWindow,
  plannedMinutesNow,
  priorityGoalIds,
  timeInRange,
} from '../../src/services/planning'

describe('planning preference values', () => {
  it('accepts valid styles and mission sizes, and falls back on bad values', () => {
    expect(cleanStyle('quick')).toBe('quick')
    expect(cleanStyle('deep')).toBe('deep')
    expect(cleanStyle('turbo')).toBe('balanced')
    expect(cleanStyle(null)).toBe('balanced')
    expect(cleanMissionSize('short')).toBe('short')
    expect(cleanMissionSize('long')).toBe('long')
    expect(cleanMissionSize('huge')).toBe('medium')
    expect(defaultEstimateFor('short')).toBe(15)
    expect(defaultEstimateFor('medium')).toBe(30)
    expect(defaultEstimateFor('long')).toBe(60)
  })

  it('keeps only known, unique priority areas', () => {
    expect(cleanPriorityAreas(['career', 'career', 'health', 'nope'])).toEqual(['career', 'health'])
    expect(cleanPriorityAreas('career')).toEqual([])
    expect(cleanPriorityAreas(null)).toEqual([])
  })

  it('checks and cleans time ranges', () => {
    expect(isHHMM('09:30')).toBe(true)
    expect(isHHMM('24:00')).toBe(false)
    expect(isHHMM('9:30')).toBe(false)
    expect(cleanTimeRange({ start: '09:00', end: '17:00' })).toEqual({ start: '09:00', end: '17:00' })
    expect(cleanTimeRange({ start: '09:00', end: '09:00' })).toBeNull()
    expect(cleanTimeRange({ start: '09:00' })).toBeNull()
    expect(cleanTimeRange('09:00-17:00')).toBeNull()
  })

  it('checks ranges with and without overnight wrap', () => {
    const work = { start: '09:00', end: '17:00' }
    expect(timeInRange('09:00', work)).toBe(true)
    expect(timeInRange('16:59', work)).toBe(true)
    expect(timeInRange('17:00', work)).toBe(false)
    expect(timeInRange('08:59', work)).toBe(false)

    const quiet = { start: '22:00', end: '07:00' }
    expect(isQuietTime('23:30', quiet)).toBe(true)
    expect(isQuietTime('06:59', quiet)).toBe(true)
    expect(isQuietTime('07:00', quiet)).toBe(false)
    expect(isQuietTime('12:00', quiet)).toBe(false)
    expect(isQuietTime('12:00', null)).toBe(false)
  })

  it('counts minutes left in a window, including across midnight', () => {
    expect(minutesLeftInWindow('15:30', { start: '09:00', end: '17:00' })).toBe(90)
    expect(minutesLeftInWindow('18:00', { start: '09:00', end: '17:00' })).toBeNull()
    expect(minutesLeftInWindow('23:00', { start: '22:00', end: '07:00' })).toBe(480)
    expect(minutesLeftInWindow('06:00', { start: '22:00', end: '07:00' })).toBe(60)
    expect(minutesLeftInWindow('12:00', null)).toBeNull()
  })
})

describe('energy check-in', () => {
  it('accepts a dated level and drops bad values', () => {
    expect(cleanEnergyCheckIn({ date: '2026-12-18', level: 'low' })).toEqual({ date: '2026-12-18', level: 'low' })
    expect(cleanEnergyCheckIn({ date: 'today', level: 'low' })).toBeNull()
    expect(cleanEnergyCheckIn({ date: '2026-12-18', level: 'tired' })).toBeNull()
    expect(cleanEnergyCheckIn(null)).toBeNull()
  })

  it('counts only for its own day', () => {
    const checkIn = { date: '2026-12-18', level: 'low' }
    expect(energyForDate(checkIn, '2026-12-18')).toBe('low')
    expect(energyForDate(checkIn, '2026-12-19')).toBeNull()
    expect(energyForDate(null, '2026-12-18')).toBeNull()
  })
})

describe('planned minutes now', () => {
  it('uses the shortest preferred duration, or the mission size when there is none', () => {
    const prefs = { missionSize: 'long' as const, workingHours: null }
    expect(plannedMinutesNow(prefs, '10:00', [45, 25])).toBe(25)
    expect(plannedMinutesNow(prefs, '10:00')).toBe(60)
    expect(plannedMinutesNow(DEFAULT_PREFERENCES, '10:00')).toBe(30)
  })

  it('caps to the time left in working hours, rounded down to 5 minutes and at least 5', () => {
    const prefs = { missionSize: 'long' as const, workingHours: { start: '09:00', end: '17:00' } }
    expect(plannedMinutesNow(prefs, '10:00', [45])).toBe(45)
    expect(plannedMinutesNow(prefs, '16:48', [45])).toBe(10)
    expect(plannedMinutesNow(prefs, '16:58', [45])).toBe(5)
    expect(plannedMinutesNow(prefs, '18:00', [45])).toBe(45)
  })
})

describe('priority areas', () => {
  it('returns the ids of life goals in the chosen areas', () => {
    const goals = [
      { id: 'g1', domain: 'career' as const },
      { id: 'g2', domain: 'health' as const },
      { id: 'g3', domain: 'career' as const },
    ]
    expect(priorityGoalIds(goals, ['career'])).toEqual(['g1', 'g3'])
    expect(priorityGoalIds(goals, [])).toEqual([])
    expect(priorityGoalIds(goals)).toEqual([])
  })
})
