import { describe, expect, it } from 'vitest'
import { localDate, weekRange } from '../../src/lib/dates'
import { dailySummary, formatDuration, studySecondsInWeek } from '../../src/services/calculations/dashboard'
import type { Mission, StudySession } from '../../src/database/schema'

const base = { id: 'x', createdAt: '', updatedAt: '', deletedAt: null }
const mission = (over: Partial<Mission>): Mission => ({
  ...base,
  title: 't',
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  scheduledDate: '2026-11-16',
  status: 'planned',
  priority: 'medium',
  estimateMin: null,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})

describe('dates', () => {
  it('converts UTC timestamps to the Asia/Kolkata calendar day', () => {
    expect(localDate('2026-11-15T20:30:00Z', 'Asia/Kolkata')).toBe('2026-11-16')
    expect(localDate('2026-11-15T10:00:00Z', 'Asia/Kolkata')).toBe('2026-11-15')
  })
  it('computes the week range for either week start', () => {
    expect(weekRange('2026-11-18', 1)).toEqual({ start: '2026-11-16', end: '2026-11-22' })
    expect(weekRange('2026-11-18', 0)).toEqual({ start: '2026-11-15', end: '2026-11-21' })
  })
})

describe('dashboard calculations', () => {
  it('counts only active missions for the day and ignores skipped, rescheduled and deleted', () => {
    const list = [
      mission({ status: 'completed' }),
      mission({ status: 'planned' }),
      mission({ status: 'skipped' }),
      mission({ status: 'rescheduled' }),
      mission({ status: 'completed', deletedAt: '2026-11-16T00:00:00Z' }),
      mission({ scheduledDate: '2026-11-17', status: 'completed' }),
    ]
    expect(dailySummary(list, '2026-11-16')).toEqual({ total: 2, completed: 1, percent: 50 })
    expect(dailySummary([], '2026-11-16')).toEqual({ total: 0, completed: 0, percent: 0 })
  })
  it('sums study time for the local week', () => {
    const s = (startTime: string, durationSec: number): StudySession => ({
      ...base,
      skillId: null,
      missionId: null,
      startTime,
      endTime: null,
      durationSec,
      notes: '',
    })
    const sessions = [s('2026-11-16T05:00:00Z', 1800), s('2026-11-22T20:00:00Z', 600), s('2026-11-10T05:00:00Z', 999)]
    // 2026-11-22T20:00Z is 2026-11-23 in IST, so it falls outside the week
    expect(studySecondsInWeek(sessions, '2026-11-18', 'Asia/Kolkata', 1)).toBe(1800)
  })
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0m')
    expect(formatDuration(5400)).toBe('1h 30m')
    expect(formatDuration(7200)).toBe('2h')
  })
})

import {
  activityGrid,
  heatLevel,
  openFromEarlier,
  weekCompletion,
  weeklyCompleted,
} from '../../src/services/calculations/dashboard'

describe('dashboard design data', () => {
  const done = (date: string, completedAt: string): Mission =>
    mission({ scheduledDate: date, status: 'completed', completedAt })
  it("computes this week's completion up to today", () => {
    const list = [
      mission({ scheduledDate: '2026-11-16', status: 'completed' }),
      mission({ scheduledDate: '2026-11-17', status: 'planned' }),
      mission({ scheduledDate: '2026-11-19' }),
      mission({ scheduledDate: '2026-11-09', status: 'completed' }),
      mission({ scheduledDate: '2026-11-17', status: 'skipped' }),
    ]
    expect(weekCompletion(list, '2026-11-18', 1)).toEqual({ done: 1, total: 2, ratio: 0.5 })
    expect(weekCompletion([], '2026-11-18', 1).ratio).toBe(0)
  })
  it('counts only open past missions, never skipped, rescheduled or deleted', () => {
    const list = [
      mission({ scheduledDate: '2026-11-10' }),
      mission({ scheduledDate: '2026-11-10', status: 'skipped' }),
      mission({ scheduledDate: '2026-11-10', status: 'rescheduled' }),
      mission({ scheduledDate: '2026-11-10', deletedAt: 'x' }),
      mission({ scheduledDate: '2026-11-18' }),
      mission({ scheduledDate: '2026-11-11', status: 'in_progress' }),
    ]
    expect(openFromEarlier(list, '2026-11-18')).toBe(2)
  })
  it('buckets completions into weeks, oldest first', () => {
    const list = [
      done('2026-11-16', '2026-11-17T05:00:00Z'),
      done('2026-11-16', '2026-11-18T05:00:00Z'),
      done('2026-11-09', '2026-11-10T05:00:00Z'),
      done('2026-01-01', '2026-01-02T05:00:00Z'),
    ]
    const series = weeklyCompleted(list, '2026-11-18', 'Asia/Kolkata', 1, 4)
    expect(series).toEqual([0, 0, 1, 2])
  })
  it('builds a 13-week activity grid that ends this week', () => {
    const grid = activityGrid([done('2026-11-16', '2026-11-17T05:00:00Z')], [], '2026-11-18', 'Asia/Kolkata', 1, 13)
    expect(grid).toHaveLength(91)
    expect(grid[0]!.date).toBe('2026-08-24')
    expect(grid.find((c) => c.date === '2026-11-17')!.count).toBe(1)
    expect(grid.find((c) => c.date === '2026-11-19')!.future).toBe(true)
    expect(grid.at(-1)!.date).toBe('2026-11-22')
  })
  it('maps counts to heat levels', () => {
    expect([0, 1, 2, 3, 4].map((c) => heatLevel(c, 4))).toEqual([0, 1, 2, 3, 4])
    expect(heatLevel(1, 0)).toBe(0)
  })
})
