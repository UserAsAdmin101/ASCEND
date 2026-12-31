import { describe, expect, it } from 'vitest'
import {
  describeRecurrence,
  elapsedSec,
  explainMissionWhy,
  formatClock,
  matchesRecurrence,
  pauseTimer,
  resumeTimer,
  startTimer,
  suggestMissions,
} from '../../src/services/calculations/missions'
import type { Mission } from '../../src/database/schema'

const m = (id: string, over: Partial<Mission>): Mission => ({
  id,
  createdAt: id,
  updatedAt: '',
  deletedAt: null,
  title: id,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  scheduledDate: '2026-11-17',
  status: 'planned',
  priority: 'medium',
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})

describe('suggestions', () => {
  const list = [
    m('a', { priority: 'low', estimateMin: 20 }),
    m('b', { priority: 'high', estimateMin: 45 }),
    m('c', { estimateMin: 30 }),
    m('d', { status: 'completed' }),
  ]
  it('fills the time by priority and ignores done missions', () => {
    expect(suggestMissions(list, 90).suggested.map((x) => x.id)).toEqual(['b', 'c'])
    expect(suggestMissions(list, 120).suggested.map((x) => x.id)).toEqual(['b', 'c', 'a'])
  })
  it('offers the shortest mission when nothing fits', () => {
    expect(suggestMissions(list, 10).suggested.map((x) => x.id)).toEqual(['a'])
    expect(suggestMissions([], 45).suggested).toEqual([])
    expect(suggestMissions(list, 10, { allowOversizeFallback: false })).toEqual({ suggested: [], totalMin: 0 })
  })
  it('uses a default estimate when none is set', () => {
    expect(suggestMissions([m('x', { estimateMin: null })], 20).suggested).toHaveLength(1)
    expect(suggestMissions([m('x', { estimateMin: null })], 30).totalMin).toBe(25)
  })

  it('follows the planning style', () => {
    const quick = suggestMissions(list, 60, { style: 'quick' })
    expect(quick.suggested.map((x) => x.id)).toEqual(['a', 'c'])
    const deep = suggestMissions([...list], 60, { style: 'deep' })
    expect(deep.suggested.map((x) => x.id)).toEqual(['b'])
    expect(deep.totalMin).toBe(45)
    const balanced = suggestMissions(list, 60, { style: 'balanced' })
    expect(balanced.suggested.map((x) => x.id)).toEqual(['b'])
  })

  it('favours short missions on low energy and during quiet hours, not on normal or high', () => {
    expect(suggestMissions(list, 60, { energy: 'low' }).suggested.map((x) => x.id)).toEqual(['a', 'c'])
    expect(suggestMissions(list, 60, { quiet: true }).suggested.map((x) => x.id)).toEqual(['a', 'c'])
    expect(suggestMissions(list, 60, { energy: 'normal' }).suggested.map((x) => x.id)).toEqual(['b'])
    expect(suggestMissions(list, 60, { energy: 'high', quiet: false }).suggested.map((x) => x.id)).toEqual(['b'])
  })

  it('puts missions linked to priority-area goals first', () => {
    const linked = [
      m('plain', { priority: 'high', estimateMin: 20 }),
      m('goal', { priority: 'low', estimateMin: 30, strategicGoalId: 'g-priority' }),
      m('other', { priority: 'high', estimateMin: 20, strategicGoalId: 'g-other' }),
    ]
    const result = suggestMissions(linked, 90, { priorityGoalIds: ['g-priority'] })
    expect(result.suggested.map((x) => x.id)).toEqual(['goal', 'other', 'plain'])
    expect(suggestMissions(linked, 90).suggested.map((x) => x.id)).toEqual(['other', 'plain', 'goal'])
  })
})

describe('why a mission matters', () => {
  const goals = [
    {
      id: 'g1',
      title: 'Become a network engineer',
      domain: 'career' as const,
      parentId: null,
      deletedAt: null,
    },
    { id: 'g2', title: 'Pass CCNA', domain: 'learning' as const, parentId: 'g1', deletedAt: null },
  ]
  const skills = [
    {
      id: 's1',
      name: 'OSPF',
      currentLevel: 3 as const,
      targetLevel: 5 as const,
      deletedAt: null,
    },
  ]
  const projects = [
    { id: 'p1', title: 'Home lab', status: 'in_progress' as const, strategicGoalId: 'g1', deletedAt: null },
    { id: 'p2', title: 'Other', status: 'planned' as const, strategicGoalId: 'g2', deletedAt: null },
  ]
  const milestones = [
    {
      id: 'ms1',
      title: 'Lab routing',
      status: 'todo' as const,
      dueDate: '2027-01-31',
      quarterId: 'q1',
      strategicGoalId: 'g1',
      deletedAt: null,
    },
  ]
  const data = { goals, skills, projects, milestones }

  it('explains the goal, parent goal, skill, projects and milestones that share the goal', () => {
    const why = explainMissionWhy({ strategicGoalId: 'g1', skillId: 's1' }, data)
    expect(why.lines).toEqual([
      'Works toward your life goal “Become a network engineer”.',
      'Builds OSPF (level 3 of 6, target 5).',
      'Supports project for the same goal: Home lab.',
      'Moves milestone for the same goal: Lab routing.',
    ])
    expect(why.relations.projects.map((p) => p.id)).toEqual(['p1'])
    expect(why.relations.milestones.map((x) => x.id)).toEqual(['ms1'])
  })

  it('names a parent goal and keeps goal-less administrative missions valid', () => {
    const nested = explainMissionWhy({ strategicGoalId: 'g2', skillId: null }, data)
    expect(nested.lines[0]).toBe('Works toward your life goal “Pass CCNA”.')
    expect(nested.lines[1]).toBe('That goal sits under “Become a network engineer”.')

    const plain = explainMissionWhy({ strategicGoalId: null, skillId: null }, data)
    expect(plain.lines).toEqual(['No life goal linked. That is fine for small administrative tasks.'])
    expect(plain.relations.projects).toEqual([])
    expect(plain.relations.milestones).toEqual([])
  })

  it('says when a linked goal or skill is in Trash', () => {
    const why = explainMissionWhy({ strategicGoalId: 'gone', skillId: 'gone' }, data)
    expect(why.lines).toEqual([
      'The linked life goal is in Trash. Pick another, or leave the mission unlinked.',
      'The linked skill is in Trash.',
    ])
    expect(why.relations.goalGone).toBe(true)
    expect(why.relations.skillGone).toBe(true)
  })
})

describe('recurrence rules', () => {
  it('matches daily, weekdays and chosen weekdays', () => {
    // 2026-11-16 is a Monday, 2026-11-21 a Saturday
    expect(matchesRecurrence('daily', '2026-11-21')).toBe(true)
    expect(matchesRecurrence('weekdays', '2026-11-16')).toBe(true)
    expect(matchesRecurrence('weekdays', '2026-11-21')).toBe(false)
    expect(matchesRecurrence('weekly:1,3', '2026-11-18')).toBe(true)
    expect(matchesRecurrence('weekly:1,3', '2026-11-17')).toBe(false)
    expect(matchesRecurrence('bogus', '2026-11-17')).toBe(false)
    expect(describeRecurrence('weekly:1,3,5')).toBe('Mon, Wed, Fri')
  })
})

describe('timer', () => {
  it('accumulates across pause and resume', () => {
    const t0 = new Date('2026-11-17T10:00:00Z')
    let t = startTimer('m', t0)
    expect(elapsedSec(t, new Date('2026-11-17T10:10:00Z'))).toBe(600)
    t = pauseTimer(t, new Date('2026-11-17T10:10:00Z'))
    expect(elapsedSec(t, new Date('2026-11-17T11:00:00Z'))).toBe(600)
    t = resumeTimer(t, new Date('2026-11-17T11:00:00Z'))
    expect(elapsedSec(t, new Date('2026-11-17T11:05:00Z'))).toBe(900)
  })
  it('formats the clock', () => {
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(3725)).toBe('1:02:05')
  })
})
