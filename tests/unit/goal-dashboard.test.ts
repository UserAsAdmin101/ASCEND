import { describe, expect, it } from 'vitest'
import {
  GOAL_ATTENTION_DAYS,
  goalProgressCards,
  type GoalDashboardInput,
} from '../../src/services/calculations/goalDashboard'
import { CARD_META, DEFAULT_LAYOUT, normalizeLayout } from '../../src/features/dashboard/layout'
import type {
  CareerGoal,
  FinancialGoal,
  Milestone,
  Mission,
  Skill,
  SkillAssessment,
  StrategicGoal,
  StrategicGoalLink,
} from '../../src/database/schema'

const base = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', deletedAt: null }

const goal = (id: string, over: Partial<StrategicGoal> = {}): StrategicGoal => ({
  ...base,
  id,
  title: id,
  description: '',
  domain: 'career',
  priority: 'medium',
  targetDate: null,
  status: 'active',
  successCriteria: '',
  parentId: null,
  ...over,
})

const mission = (id: string, over: Partial<Mission> = {}): Mission => ({
  ...base,
  id,
  title: id,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  strategicGoalId: null,
  scheduledDate: '2026-12-01',
  status: 'planned',
  priority: 'medium',
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})

const milestone = (id: string, over: Partial<Milestone> = {}): Milestone => ({
  ...base,
  id,
  quarterId: 'q1',
  title: id,
  status: 'todo',
  dueDate: null,
  strategicGoalId: null,
  ...over,
})

const skill = (id: string, over: Partial<Skill> = {}): Skill => ({
  ...base,
  id,
  name: id,
  categoryId: null,
  currentLevel: 2,
  targetLevel: 5,
  status: 'in_progress',
  strategicGoalId: null,
  ...over,
})

const assessment = (id: string, over: Partial<SkillAssessment> = {}): SkillAssessment => ({
  ...base,
  id,
  skillId: 's1',
  score: 80,
  evidence: '',
  date: '2026-12-01',
  ...over,
})

const empty = (): GoalDashboardInput => ({
  goals: [],
  links: [],
  careerGoals: [],
  financialGoals: [],
  missions: [],
  milestones: [],
  skills: [],
  assessments: [],
})

const TODAY = '2026-12-18'
const TZ = 'Asia/Kolkata'

describe('goal progress cards', () => {
  it('ignores paused, achieved, dropped and trashed goals', () => {
    const input = {
      ...empty(),
      goals: [
        goal('active'),
        goal('paused', { status: 'paused' }),
        goal('dropped', { status: 'dropped' }),
        goal('trashed', { deletedAt: '2026-12-01T00:00:00.000Z' }),
      ],
    }
    expect(goalProgressCards(input, TODAY, TZ).map((c) => c.id)).toEqual(['active'])
  })

  it('shows linked mission progress and the earliest open milestone', () => {
    const input = {
      ...empty(),
      goals: [goal('g1')],
      missions: [
        mission('done', { strategicGoalId: 'g1', status: 'completed', completedAt: '2026-12-17T10:00:00Z' }),
        mission('open', { strategicGoalId: 'g1', status: 'planned' }),
        mission('other', { strategicGoalId: 'g2', status: 'completed', completedAt: '2026-12-17T10:00:00Z' }),
      ],
      milestones: [
        milestone('done-ms', { strategicGoalId: 'g1', status: 'done', dueDate: '2026-11-01' }),
        milestone('late', { strategicGoalId: 'g1', status: 'in_progress', dueDate: '2026-12-10' }),
        milestone('later', { strategicGoalId: 'g1', status: 'todo', dueDate: '2027-01-10' }),
        milestone('no-due', { strategicGoalId: 'g1', status: 'todo', dueDate: null }),
        milestone('trashed', {
          strategicGoalId: 'g1',
          status: 'todo',
          dueDate: '2026-12-01',
          deletedAt: '2026-12-01T00:00:00.000Z',
        }),
      ],
    }
    const [card] = goalProgressCards(input, TODAY, TZ)
    expect(card).toMatchObject({
      id: 'g1',
      missionsDone: 1,
      missionsTotal: 2,
      percent: 50,
      milestonesDone: 1,
      milestonesTotal: 4,
      nextMilestone: { id: 'late', title: 'late', dueDate: '2026-12-10', quarterId: 'q1' },
    })
  })

  it('returns no next milestone when all are done, and handles goals with no milestones', () => {
    const input = {
      ...empty(),
      goals: [goal('a'), goal('b')],
      milestones: [milestone('done', { strategicGoalId: 'a', status: 'done' })],
    }
    const cards = goalProgressCards(input, TODAY, TZ)
    expect(cards.find((c) => c.id === 'a')).toMatchObject({
      milestonesDone: 1,
      milestonesTotal: 1,
      nextMilestone: null,
    })
    expect(cards.find((c) => c.id === 'b')).toMatchObject({
      milestonesDone: 0,
      milestonesTotal: 0,
      nextMilestone: null,
    })
  })

  it('collects recent evidence from completed missions and linked skill assessments only', () => {
    const input = {
      ...empty(),
      goals: [goal('g1')],
      missions: [
        mission('m-new', {
          strategicGoalId: 'g1',
          status: 'completed',
          completedAt: '2026-12-17T20:30:00Z', // 2026-12-18 in IST
        }),
        mission('m-planned', { strategicGoalId: 'g1', status: 'planned' }),
        mission('m-deleted', {
          strategicGoalId: 'g1',
          status: 'completed',
          completedAt: '2026-12-17T05:00:00Z',
          deletedAt: '2026-12-18T00:00:00.000Z',
        }),
      ],
      skills: [
        skill('s1', { name: 'OSPF', strategicGoalId: 'g1' }),
        skill('s-other', { name: 'Guitar', strategicGoalId: 'g2' }),
        skill('s-gone', { name: 'Old skill', strategicGoalId: 'g1', deletedAt: '2026-12-01T00:00:00.000Z' }),
      ],
      assessments: [
        assessment('a1', { skillId: 's1', evidence: 'Built a multi-area lab', date: '2026-12-16' }),
        assessment('a-trashed', {
          skillId: 's1',
          evidence: 'Old',
          date: '2026-12-17',
          deletedAt: '2026-12-17T00:00:00.000Z',
        }),
        assessment('a-other-skill', { skillId: 's-other', evidence: 'Fingerpicking', date: '2026-12-17' }),
        assessment('a-gone-skill', { skillId: 's-gone', evidence: 'Should not show', date: '2026-12-17' }),
      ],
    }
    const [card] = goalProgressCards(input, TODAY, TZ)
    expect(card!.evidence.map((e) => [e.kind, e.title, e.date])).toEqual([
      ['mission', 'm-new', '2026-12-18'],
      ['assessment', 'OSPF', '2026-12-16'],
    ])
    expect(card!.evidence[1]!.detail).toBe('Built a multi-area lab')
    expect(card!.lastActivityDate).toBe('2026-12-18')
    expect(card!.idleDays).toBe(0)
    expect(card!.needsAttention).toBe(false)
  })

  it('keeps only the three newest evidence items', () => {
    const input = {
      ...empty(),
      goals: [goal('g1')],
      missions: Array.from({ length: 5 }, (_, i) =>
        mission(`m${i}`, {
          strategicGoalId: 'g1',
          status: 'completed',
          completedAt: `2026-12-1${i}T06:00:00Z`,
        }),
      ),
    }
    const [card] = goalProgressCards(input, TODAY, TZ)
    expect(card!.evidence).toHaveLength(3)
    expect(card!.evidence.map((e) => e.title)).toEqual(['m4', 'm3', 'm2'])
  })

  it('marks goals with no activity or old activity as attention items, first in the list', () => {
    expect(GOAL_ATTENTION_DAYS).toBe(14)
    const input = {
      ...empty(),
      goals: [
        goal('fresh', { title: 'Fresh', priority: 'low' }),
        goal('quiet', { title: 'Quiet', priority: 'medium' }),
        goal('never', { title: 'Never', priority: 'low' }),
      ],
      missions: [
        mission('recent', {
          strategicGoalId: 'fresh',
          status: 'completed',
          completedAt: '2026-12-10T06:00:00Z',
        }),
        mission('old', {
          strategicGoalId: 'quiet',
          status: 'completed',
          completedAt: '2026-12-03T06:00:00Z',
        }),
      ],
    }
    const cards = goalProgressCards(input, TODAY, TZ)
    // Attention items first, then priority order inside each group.
    expect(cards.map((c) => c.id)).toEqual(['quiet', 'never', 'fresh'])
    expect(cards.find((c) => c.id === 'never')).toMatchObject({
      lastActivityDate: null,
      idleDays: null,
      needsAttention: true,
    })
    expect(cards.find((c) => c.id === 'quiet')).toMatchObject({
      lastActivityDate: '2026-12-03',
      idleDays: 15,
      needsAttention: true,
    })
    expect(cards.find((c) => c.id === 'fresh')).toMatchObject({
      lastActivityDate: '2026-12-10',
      idleDays: 8,
      needsAttention: false,
    })
  })

  it('uses the configured timezone for the evidence day and idle days across midnight', () => {
    const input = {
      ...empty(),
      goals: [goal('g1')],
      missions: [
        mission('m', {
          strategicGoalId: 'g1',
          status: 'completed',
          // 2026-12-31 in UTC, already 2027-01-01 in Kolkata.
          completedAt: '2026-12-31T20:00:00.000Z',
        }),
      ],
    }
    const [utc] = goalProgressCards(input, '2027-01-01', 'UTC')
    expect(utc).toMatchObject({ lastActivityDate: '2026-12-31', idleDays: 1, needsAttention: false })
    const [ist] = goalProgressCards(input, '2027-01-01', 'Asia/Kolkata')
    expect(ist).toMatchObject({ lastActivityDate: '2027-01-01', idleDays: 0, needsAttention: false })
    expect(ist!.evidence[0]!.date).toBe('2027-01-01')
  })

  it('counts evidence dated exactly GOAL_ATTENTION_DAYS ago as needing attention', () => {
    const input = {
      ...empty(),
      goals: [goal('g1')],
      missions: [
        mission('m', {
          strategicGoalId: 'g1',
          status: 'completed',
          completedAt: '2026-12-04T06:00:00Z',
        }),
      ],
    }
    const [card] = goalProgressCards(input, TODAY, TZ)
    expect(card!.idleDays).toBe(14)
    expect(card!.needsAttention).toBe(true)
  })

  it('keeps goal progress as a customizable dashboard card and adds it to saved layouts', () => {
    expect(CARD_META.goals.title).toBe('Goal progress')
    expect(DEFAULT_LAYOUT.map((c) => c.id)).toContain('goals')
    const old = [
      { id: 'tips', hidden: false },
      { id: 'daily', hidden: true },
      { id: 'removed-card', hidden: false },
    ]
    const layout = normalizeLayout(old)
    expect(layout.slice(0, 2).map((c) => [c.id, c.hidden])).toEqual([
      ['tips', false],
      ['daily', true],
    ])
    expect(layout.map((c) => c.id)).toContain('goals')
    expect(layout.map((c) => c.id)).not.toContain('removed-card')
  })

  it('carries linked career and finance goal progress through', () => {
    const career: CareerGoal = {
      ...base,
      id: 'c1',
      title: 'Network engineer role',
      targetDate: null,
      status: 'active',
      notes: '',
    }
    const fin: FinancialGoal = {
      ...base,
      id: 'f1',
      title: 'Emergency fund',
      targetAmount: 100,
      targetDate: null,
      priority: 'high',
      source: 'contributions',
      accountId: null,
      notes: '',
    }
    const link = (id: string, targetType: 'career' | 'financial', targetId: string): StrategicGoalLink => ({
      ...base,
      id,
      strategicGoalId: 'g1',
      targetType,
      targetId,
    })
    const input: GoalDashboardInput = {
      ...empty(),
      goals: [goal('g1')],
      links: [link('l1', 'career', 'c1'), link('l2', 'financial', 'f1')],
      careerGoals: [career],
      financialGoals: [fin],
    }
    expect(goalProgressCards(input, TODAY, TZ)).toHaveLength(1)
  })
})
