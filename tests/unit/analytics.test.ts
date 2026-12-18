import { describe, expect, it } from 'vitest'
import {
  consistency,
  findJournalEntry,
  habitTotalsByBucket,
  isBlankEntry,
  journalKey,
  missionRate,
  missionRateByBucket,
  periodBuckets,
  searchJournal,
  studySecondsByBucket,
  studySecondsBySkill,
} from '../../src/services/calculations/analytics'
import { allocation, rangeSummary, type LedgerData } from '../../src/services/calculations/finance'
import { buildMonthlyReport, reportToMarkdown } from '../../src/services/calculations/report'
import type { HabitLog, JournalEntry, Mission, StudySession } from '../../src/database/schema'

const base = { id: 'x', createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', deletedAt: null }
const session = (
  startTime: string,
  durationSec: number,
  skillId: string | null = null,
  over: Partial<StudySession> = {},
): StudySession => ({ ...base, skillId, missionId: null, startTime, endTime: null, durationSec, notes: '', ...over })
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

describe('period buckets', () => {
  it('builds weekly buckets ending with the current week and flags the unfinished one', () => {
    const b = periodBuckets('2026-11-18', 'week', 3, 1)
    expect(b.map((x) => x.start)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16'])
    expect(b[2]).toMatchObject({ end: '2026-11-22', partial: true })
    expect(b[0]!.partial).toBe(false)
  })
  it('builds monthly, quarterly and yearly buckets across boundaries', () => {
    const m = periodBuckets('2027-01-10', 'month', 3, 1)
    expect(m.map((x) => [x.start, x.end])).toEqual([
      ['2026-11-01', '2026-11-30'],
      ['2026-12-01', '2026-12-31'],
      ['2027-01-01', '2027-01-31'],
    ])
    const q = periodBuckets('2026-11-18', 'quarter', 2, 1)
    expect(q.map((x) => [x.start, x.end, x.label])).toEqual([
      ['2026-07-01', '2026-09-30', 'Q3 26'],
      ['2026-10-01', '2026-12-31', 'Q4 26'],
    ])
    const y = periodBuckets('2026-11-18', 'year', 2, 1)
    expect(y.map((x) => x.start)).toEqual(['2025-01-01', '2026-01-01'])
    expect(y[1]!.partial).toBe(true)
  })
  it('marks a period complete once its last day has passed', () => {
    expect(periodBuckets('2026-12-01', 'month', 1, 1)[0]!.partial).toBe(true)
    expect(periodBuckets('2026-12-01', 'month', 2, 1)[0]!.partial).toBe(false)
  })
})

describe('study analytics', () => {
  const sessions = [
    session('2026-11-16T05:00:00Z', 3600, 'a'),
    session('2026-11-17T05:00:00Z', 1800, 'b'),
    session('2026-11-09T05:00:00Z', 600, 'a'),
    session('2026-11-16T05:00:00Z', 999, 'a', { deletedAt: 'x' }),
    session('2026-11-22T20:00:00Z', 60, null),
  ]
  it('sums study time into buckets by local day, ignoring deleted sessions', () => {
    const b = periodBuckets('2026-11-18', 'week', 2, 1)
    // 22 Nov 20:00 UTC is 23 Nov in India, which is outside the current week
    expect(studySecondsByBucket(sessions, b, 'Asia/Kolkata')).toEqual([600, 5400])
  })
  it('groups study time by skill, largest first', () => {
    expect(studySecondsBySkill(sessions, '2026-11-09', '2026-11-30', 'Asia/Kolkata')).toEqual([
      { skillId: 'a', seconds: 4200 },
      { skillId: 'b', seconds: 1800 },
      { skillId: null, seconds: 60 },
    ])
  })
})

describe('mission rate and consistency', () => {
  it('excludes skipped, rescheduled, deleted and future missions', () => {
    const list = [
      mission({ status: 'completed' }),
      mission({ status: 'planned' }),
      mission({ status: 'skipped' }),
      mission({ status: 'rescheduled' }),
      mission({ deletedAt: 'x' }),
      mission({ scheduledDate: '2026-11-25', status: 'planned' }),
    ]
    expect(missionRate(list, '2026-11-16', '2026-11-22', '2026-11-18')).toEqual({
      scheduled: 2,
      completed: 1,
      rate: 0.5,
    })
    expect(missionRate([], '2026-11-16', '2026-11-22', '2026-11-18').rate).toBeNull()
    expect(missionRateByBucket(list, periodBuckets('2026-11-18', 'week', 2, 1), '2026-11-18')).toEqual([null, 0.5])
  })
  it('counts days with any real activity out of the days elapsed', () => {
    const missions = [mission({ status: 'completed', completedAt: '2026-11-16T05:00:00Z' })]
    const sessions = [session('2026-11-17T05:00:00Z', 600)]
    const logs: HabitLog[] = [
      { ...base, habitId: 'h', date: '2026-11-17', amount: 20, notes: '' },
      { ...base, habitId: 'h', date: '2026-11-18', amount: 0, notes: '' },
    ]
    const c = consistency(missions, sessions, logs, '2026-11-16', '2026-11-22', '2026-11-18', 'Asia/Kolkata')
    expect(c).toEqual({ activeDays: 2, days: 3, rate: 2 / 3 })
    expect(consistency([], [], [], '2026-11-23', '2026-11-29', '2026-11-18', 'Asia/Kolkata')).toEqual({
      activeDays: 0,
      days: 0,
      rate: 0,
    })
  })
  it('totals habit logs per bucket', () => {
    const logs: HabitLog[] = [
      { ...base, habitId: 'h', date: '2026-11-10', amount: 30, notes: '' },
      { ...base, habitId: 'h', date: '2026-11-17', amount: 45, notes: '' },
      { ...base, habitId: 'h', date: '2026-11-18', amount: 5, notes: '', deletedAt: 'x' },
      { ...base, habitId: 'other', date: '2026-11-17', amount: 99, notes: '' },
    ]
    expect(habitTotalsByBucket(logs, 'h', periodBuckets('2026-11-18', 'week', 2, 1))).toEqual([30, 45])
  })
})

describe('finance over a date range', () => {
  const data = {
    accounts: [],
    assets: [
      { ...base, id: 'a1', name: 'Fund A', type: 'mutual_fund', symbol: '', platform: '', notes: '' },
      { ...base, id: 'a2', name: 'Fund B', type: 'etf', symbol: '', platform: '', notes: '' },
    ],
    transactions: [
      {
        ...base,
        id: 't1',
        accountId: 'x',
        type: 'income',
        amount: 100000,
        date: '2026-11-02',
        categoryId: null,
        paymentMethod: '',
        description: '',
        notes: '',
        recurring: false,
        importBatchId: null,
      },
      {
        ...base,
        id: 't2',
        accountId: 'x',
        type: 'expense',
        amount: 40000,
        date: '2026-11-10',
        categoryId: null,
        paymentMethod: '',
        description: '',
        notes: '',
        recurring: false,
        importBatchId: null,
      },
      {
        ...base,
        id: 't3',
        accountId: 'x',
        type: 'transfer_out',
        amount: 50000,
        date: '2026-11-11',
        categoryId: null,
        paymentMethod: '',
        description: '',
        notes: '',
        recurring: false,
        importBatchId: null,
      },
      {
        ...base,
        id: 't4',
        accountId: 'x',
        type: 'expense',
        amount: 10000,
        date: '2026-12-01',
        categoryId: null,
        paymentMethod: '',
        description: '',
        notes: '',
        recurring: false,
        importBatchId: null,
      },
    ],
    investmentTx: [
      {
        ...base,
        id: 'i1',
        assetId: 'a1',
        type: 'buy',
        quantity: 1_000_000,
        price: 1_000_000,
        amount: 100000,
        date: '2026-11-05',
        fundingAccountId: null,
        notes: '',
      },
      {
        ...base,
        id: 'i2',
        assetId: 'a2',
        type: 'buy',
        quantity: 1_000_000,
        price: 3_000_000,
        amount: 300000,
        date: '2026-11-06',
        fundingAccountId: null,
        notes: '',
      },
    ],
    valuations: [],
    liabilities: [],
    liabilityPayments: [],
  } as unknown as LedgerData
  it('sums a custom range, excluding transfers and counting purchases separately', () => {
    expect(rangeSummary(data, '2026-11-01', '2026-11-30')).toEqual({
      income: 100000,
      expenses: 40000,
      saved: 60000,
      savingsRate: 0.6,
      investmentContributions: 400000,
    })
    expect(rangeSummary(data, '2026-11-08', '2026-12-31').income).toBe(0)
    expect(rangeSummary(data, '2026-11-08', '2026-12-31').expenses).toBe(50000)
  })
  it("shows each holding's share of investment value, largest first", () => {
    const a = allocation(data)
    expect(a.map((x) => x.name)).toEqual(['Fund B', 'Fund A']) // carried at cost: 3000 vs 1000
    expect(a.map((x) => Math.round(x.share * 100))).toEqual([75, 25])
    expect(a.every((x) => x.estimated)).toBe(true)
  })
})

describe('journal helpers', () => {
  const entry = (over: Partial<JournalEntry>): JournalEntry => ({
    ...base,
    date: '2026-11-16',
    type: 'daily',
    title: '',
    content: '',
    prompts: {},
    tags: [],
    ...over,
  })
  it('maps any date to its period key', () => {
    expect(journalKey('daily', '2026-11-18', 1)).toBe('2026-11-18')
    expect(journalKey('weekly', '2026-11-18', 1)).toBe('2026-11-16')
    expect(journalKey('weekly', '2026-11-18', 0)).toBe('2026-11-15')
    expect(journalKey('monthly', '2026-11-18', 1)).toBe('2026-11-01')
  })
  it('finds an entry by type and period, ignoring deleted ones', () => {
    const list = [entry({ id: 'a' }), entry({ id: 'b', type: 'weekly' }), entry({ id: 'c', deletedAt: 'x' })]
    expect(findJournalEntry(list, 'daily', '2026-11-16')?.id).toBe('a')
    expect(findJournalEntry(list, 'weekly', '2026-11-16')?.id).toBe('b')
    expect(findJournalEntry(list, 'monthly', '2026-11-01')).toBeUndefined()
  })
  it('searches text, titles, prompt answers and tags, newest first', () => {
    const list = [
      entry({ id: '1', date: '2026-11-10', content: 'Finished the VLAN lab' }),
      entry({ id: '2', date: '2026-11-12', title: 'Vlan notes' }),
      entry({ id: '3', date: '2026-11-14', prompts: { learned: 'trunk ports carry vlan tags' }, tags: ['lesson'] }),
      entry({ id: '4', date: '2026-11-15', content: 'unrelated', tags: ['lesson'] }),
      entry({ id: '5', date: '2026-11-16', content: 'vlan', deletedAt: 'x' }),
    ]
    expect(searchJournal(list, 'vlan', 'all').map((e) => e.id)).toEqual(['3', '2', '1'])
    expect(searchJournal(list, '', 'lesson').map((e) => e.id)).toEqual(['4', '3'])
    expect(searchJournal(list, 'vlan', 'lesson').map((e) => e.id)).toEqual(['3'])
  })
  it('recognises blank entries', () => {
    expect(isBlankEntry({ title: ' ', content: '', prompts: { learned: '  ' }, tags: [] })).toBe(true)
    expect(isBlankEntry({ title: '', content: 'x', prompts: {}, tags: [] })).toBe(false)
    expect(isBlankEntry({ title: '', content: '', prompts: {}, tags: ['lesson'] })).toBe(false)
  })
})

describe('monthly report', () => {
  const tx = (type: 'income' | 'expense', amount: number, date: string) => ({
    ...base,
    id: type + date,
    accountId: 'acc',
    type,
    amount,
    date,
    categoryId: null,
    paymentMethod: '',
    description: '',
    notes: '',
    recurring: false,
    importBatchId: null,
  })
  const ledger = {
    accounts: [{ ...base, id: 'acc', name: 'Bank', type: 'bank', openingBalance: 100000, archived: false, notes: '' }],
    transactions: [
      tx('income', 500000, '2026-10-05'),
      tx('expense', 100000, '2026-10-20'),
      tx('income', 600000, '2026-11-03'),
      tx('expense', 200000, '2026-11-10'),
    ],
    assets: [],
    investmentTx: [],
    valuations: [],
    liabilities: [],
    liabilityPayments: [],
  } as unknown as LedgerData
  const input = (today: string) => ({
    ledger,
    today,
    tz: 'Asia/Kolkata',
    missions: [
      mission({ scheduledDate: '2026-10-12', status: 'completed', completedAt: '2026-10-12T05:00:00Z' }),
      mission({ scheduledDate: '2026-10-13', status: 'planned' }),
    ],
    sessions: [session('2026-10-12T05:00:00Z', 5400)],
    habits: [{ ...base, name: 'Japanese', unit: 'minutes' as const, targetPerWeek: 70 }],
    habitLogs: [] as HabitLog[],
    journal: [
      {
        ...base,
        id: 'j1',
        date: '2026-10-15',
        type: 'daily' as const,
        title: 'Passed the lab',
        content: '',
        prompts: {},
        tags: ['achievement' as const],
      },
    ],
  })
  it('combines every module for a finished month, with net worth change from the previous month end', () => {
    const r = buildMonthlyReport(
      {
        ...input('2026-11-20'),
        habitLogs: [{ ...base, habitId: 'hab', date: '2026-10-14', amount: 40, notes: '' }],
        habits: [{ ...base, id: 'hab', name: 'Japanese', unit: 'minutes', targetPerWeek: 70 }],
      },
      '2026-10',
    )
    expect(r.partial).toBe(false)
    expect(r.studySeconds).toBe(5400)
    expect(r.missions).toEqual({ scheduled: 2, completed: 1, rate: 0.5 })
    expect(r.habits).toEqual([{ name: 'Japanese', unit: 'minutes', total: 40, approxTarget: 310 }])
    expect(r.finance).toMatchObject({ income: 500000, expenses: 100000, saved: 400000, savingsRate: 0.8 })
    // end of Sep: 1000; end of Oct: 1000 + 5000 - 1000 = 5000
    expect(r.finance.netWorthEnd).toBe(500000)
    expect(r.finance.netWorthChange).toBe(400000)
    expect(r.journal).toEqual({ entries: 1, highlights: ['Passed the lab'] })
  })
  it('marks the current month partial and counts only days that have happened', () => {
    const r = buildMonthlyReport(input('2026-11-20'), '2026-11')
    expect(r.partial).toBe(true)
    expect(r.finance.income).toBe(600000)
    expect(r.consistency.days).toBe(20)
  })
  it('puts study time in the month of the configured timezone, not UTC', () => {
    const late = session('2026-11-30T20:00:00.000Z', 3600) // 1 Dec in Kolkata, still 30 Nov in UTC
    const ist = buildMonthlyReport({ ...input('2026-12-05'), tz: 'Asia/Kolkata', sessions: [late] }, '2026-12')
    expect(ist.studySeconds).toBe(3600)
    const utc = buildMonthlyReport({ ...input('2026-12-05'), tz: 'UTC', sessions: [late] }, '2026-12')
    expect(utc.studySeconds).toBe(0)
    const november = buildMonthlyReport({ ...input('2026-12-05'), tz: 'UTC', sessions: [late] }, '2026-11')
    expect(november.studySeconds).toBe(3600)
  })

  it('renders Markdown with the partial-month warning', () => {
    const md = reportToMarkdown(buildMonthlyReport(input('2026-11-20'), '2026-11'), 'November 2026')
    expect(md).toContain('# November 2026')
    expect(md).toContain('not finished yet')
    expect(md).toContain('Income: ₹6,000.00')
    expect(md).toContain('Saved: ₹4,000.00 (67% of income)')
    expect(reportToMarkdown(buildMonthlyReport(input('2026-12-05'), '2026-11'), 'x')).not.toContain('not finished')
  })
})
