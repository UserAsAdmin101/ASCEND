import { describe, expect, it } from 'vitest'
import {
  accountBalance,
  categoryBreakdown,
  duplicateKey,
  goalProgress,
  holdingFor,
  holdingValue,
  liabilityOutstanding,
  monthSummary,
  netWorth,
  portfolio,
  previousMonths,
  type LedgerData,
} from '../../src/services/calculations/finance'
import { buildPreview, guessMapping, parseCsv, parseDate, toCsv } from '../../src/services/import/csv'
import type {
  Category,
  FinancialGoal,
  GoalContribution,
  InvestmentTransaction,
  Transaction,
} from '../../src/database/schema'

const rs = (r: number) => Math.round(r * 100) // rupees -> paise
let n = 0
const base = () => ({
  id: `id${String(++n).padStart(4, '0')}`,
  createdAt: `2026-11-01T00:00:${String(n % 60).padStart(2, '0')}Z`,
  updatedAt: '',
  deletedAt: null,
})

const tx = (
  accountId: string,
  type: Transaction['type'],
  rupees: number,
  date: string,
  over: Partial<Transaction> = {},
): Transaction => ({
  ...base(),
  accountId,
  type,
  amount: rs(rupees),
  date,
  categoryId: null,
  paymentMethod: '',
  description: '',
  notes: '',
  recurring: false,
  importBatchId: null,
  ...over,
})
const inv = (
  assetId: string,
  type: InvestmentTransaction['type'],
  units: number,
  priceRupees: number,
  amountRupees: number,
  date: string,
  fundingAccountId: string | null = 'bank',
): InvestmentTransaction => ({
  ...base(),
  assetId,
  type,
  quantity: Math.round(units * 1e6),
  price: Math.round(priceRupees * 1e4),
  amount: rs(amountRupees),
  date,
  fundingAccountId,
  notes: '',
})

function scenario(): LedgerData {
  return {
    accounts: [
      { ...base(), id: 'bank', name: 'Bank', type: 'bank', openingBalance: rs(1000), archived: false, notes: '' },
      { ...base(), id: 'sav', name: 'Savings', type: 'savings', openingBalance: 0, archived: false, notes: '' },
    ],
    transactions: [
      tx('bank', 'income', 50000, '2026-11-01'),
      tx('bank', 'expense', 12000, '2026-11-05'),
      tx('bank', 'transfer_out', 10000, '2026-11-06'),
      tx('sav', 'transfer_in', 10000, '2026-11-06'),
    ],
    assets: [{ ...base(), id: 'fund', name: 'Index fund', type: 'mutual_fund', symbol: '', platform: '', notes: '' }],
    investmentTx: [
      inv('fund', 'buy', 10, 100, 1000, '2026-11-07'),
      inv('fund', 'buy', 5, 120, 600, '2026-11-10'),
      inv('fund', 'sell', 12, 125, 1500, '2026-11-20'),
      inv('fund', 'dividend', 0, 0, 50, '2026-11-21'),
    ],
    valuations: [
      { ...base(), assetId: 'fund', valuationDate: '2026-11-15', marketValue: rs(1800), notes: '' },
      { ...base(), assetId: 'fund', valuationDate: '2026-11-25', marketValue: rs(390), notes: '' },
    ],
    liabilities: [{ ...base(), id: 'loan', name: 'Loan', outstandingAmount: rs(5000), interestRate: null, notes: '' }],
    liabilityPayments: [{ ...base(), liabilityId: 'loan', date: '2026-11-22', amount: rs(1000), accountId: 'bank' }],
  }
}

describe('account balances', () => {
  it('applies income, expenses, transfers, investments and loan payments', () => {
    const d = scenario()
    // 1000 + 50000 - 12000 - 10000 - 1000 - 600 + 1500 + 50 - 1000
    expect(accountBalance('bank', d)).toBe(rs(27950))
    expect(accountBalance('sav', d)).toBe(rs(10000))
  })
  it('can be recomputed for any past date', () => {
    const d = scenario()
    expect(accountBalance('bank', d, '2026-11-05')).toBe(rs(39000))
    expect(accountBalance('bank', d, '2026-11-10')).toBe(rs(27400))
  })
  it('ignores soft-deleted transactions', () => {
    const d = scenario()
    d.transactions[1]!.deletedAt = '2026-11-06T00:00:00Z'
    expect(accountBalance('bank', d, '2026-11-05')).toBe(rs(51000))
  })
})

describe('transfers and purchases never change net worth', () => {
  it('a transfer leaves net worth unchanged', () => {
    const d = scenario()
    expect(netWorth(d, '2026-11-05').netWorth).toBe(netWorth(d, '2026-11-06').netWorth)
  })
  it('an investment purchase is not an expense: without a valuation it is carried at cost', () => {
    const d = scenario()
    d.valuations = []
    const before = netWorth(d, '2026-11-06')
    const after = netWorth(d, '2026-11-07')
    expect(after.netWorth).toBe(before.netWorth)
    expect(after.estimated).toBe(true)
    expect(after.cash).toBe(before.cash - rs(1000))
    expect(after.investments).toBe(rs(1000))
  })
  it('computes full net worth at month end', () => {
    const nw = netWorth(scenario(), '2026-11-30')
    expect(nw.cash).toBe(rs(37950))
    expect(nw.investments).toBe(rs(390))
    expect(nw.liabilities).toBe(rs(4000))
    expect(nw.netWorth).toBe(rs(37950 + 390 - 4000))
    expect(nw.estimated).toBe(false)
  })
})

describe('FIFO holdings', () => {
  it('separates invested money, cost basis, realised and unrealised profit', () => {
    const d = scenario()
    const h = holdingFor('fund', d)
    expect(h.quantity).toBe(3_000_000)
    expect(h.invested).toBe(rs(1600))
    // sold 10 @ 100 (cost 1000) + 2 of the 5 @ 120 (cost 240) = 1240; proceeds 1500
    expect(h.realized).toBe(rs(260))
    expect(h.costBasis).toBe(rs(360))
    expect(h.dividends).toBe(rs(50))
    const v = holdingValue('fund', d)
    expect(v.value).toBe(rs(390))
    expect(v.unrealized).toBe(rs(30))
    expect(v.stale).toBe(false)
  })
  it('does not count deposits as profit', () => {
    const d = scenario()
    const v = holdingValue('fund', d, '2026-11-10')
    expect(v.estimated).toBe(true) // no valuation yet: carried at cost, so unrealised profit is 0
    expect(v.unrealized).toBe(0)
  })
  it('adjusts an old valuation for a later sale and flags it stale', () => {
    const d = scenario()
    d.valuations = d.valuations.slice(0, 1) // only the 15-Nov valuation of the full 15 units
    const v = holdingValue('fund', d, '2026-11-20')
    expect(v.quantity).toBe(3_000_000)
    expect(v.value).toBe(rs(1800 - 1500)) // not the full 1800
    expect(v.stale).toBe(true)
  })
  it('uses the valuation as of the requested date', () => {
    const d = scenario()
    const v = holdingValue('fund', d, '2026-11-18')
    expect(v.value).toBe(rs(1800))
    expect(v.unrealized).toBe(rs(1800 - 1600))
    expect(v.stale).toBe(false)
  })
  it('orders same-day trades and valuations by when they were recorded', () => {
    const d = scenario()
    d.investmentTx = [
      { ...inv('fund', 'buy', 10, 100, 1000, '2026-11-20'), createdAt: '2026-11-20T09:00:00Z' },
      { ...inv('fund', 'sell', 4, 130, 520, '2026-11-20'), createdAt: '2026-11-20T11:00:00Z' },
    ]
    // valuation recorded between the buy and the sale, all on the same day
    d.valuations = [
      {
        ...base(),
        assetId: 'fund',
        valuationDate: '2026-11-20',
        marketValue: rs(1200),
        notes: '',
        createdAt: '2026-11-20T10:00:00Z',
      },
    ]
    const sold = holdingValue('fund', d)
    expect(sold.value).toBe(rs(1200 - 520))
    expect(sold.stale).toBe(true)
    // valuation recorded after the sale reflects the remaining 6 units, so no adjustment
    d.valuations = [{ ...d.valuations[0]!, createdAt: '2026-11-20T12:00:00Z', marketValue: rs(720) }]
    const after = holdingValue('fund', d)
    expect(after.value).toBe(rs(720))
    expect(after.stale).toBe(false)
  })
  it('flags oversold data and values a fully sold holding at zero', () => {
    const d = scenario()
    d.investmentTx.push(inv('fund', 'sell', 5, 130, 650, '2026-11-23'))
    const h = holdingFor('fund', d)
    expect(h.oversold).toBe(true)
    expect(holdingValue('fund', d).value).toBe(0)
  })
  it('rounds partial-lot cost half up without drifting', () => {
    const d = scenario()
    d.investmentTx = [
      inv('fund', 'buy', 3, 33.3333, 100, '2026-11-01'),
      inv('fund', 'sell', 1, 40, 40, '2026-11-02'),
      inv('fund', 'sell', 2, 40, 80, '2026-11-03'),
    ]
    const h = holdingFor('fund', d)
    expect(h.quantity).toBe(0)
    expect(h.costBasis).toBe(0)
    expect(h.realized).toBe(rs(120 - 100)) // all cost is accounted for exactly
  })
  it('builds a portfolio summary', () => {
    const p = portfolio(scenario())
    expect(p.invested).toBe(rs(1600))
    expect(p.currentValue).toBe(rs(390))
    expect(p.realized).toBe(rs(260))
    expect(p.unrealized).toBe(rs(30))
  })
})

describe('liabilities', () => {
  it('reduces outstanding by payments and never goes below zero', () => {
    const d = scenario()
    expect(liabilityOutstanding('loan', d)).toBe(rs(4000))
    expect(liabilityOutstanding('loan', d, '2026-11-21')).toBe(rs(5000))
    d.liabilityPayments.push({ ...base(), liabilityId: 'loan', date: '2026-11-28', amount: rs(9000), accountId: null })
    expect(liabilityOutstanding('loan', d)).toBe(0)
  })
})

describe('month summary', () => {
  it('excludes transfers and investment purchases from income and expenses', () => {
    const m = monthSummary(scenario(), '2026-11')
    expect(m.income).toBe(rs(50000))
    expect(m.expenses).toBe(rs(12000))
    expect(m.saved).toBe(rs(38000))
    expect(m.savingsRate).toBeCloseTo(0.76, 10)
    expect(m.investmentContributions).toBe(rs(1600))
  })
  it('has no savings rate when there is no income', () => {
    const d = scenario()
    expect(monthSummary(d, '2026-10').savingsRate).toBeNull()
    expect(monthSummary(d, '2026-10').saved).toBe(0)
  })
  it('lists previous months across a year boundary', () => {
    expect(previousMonths('2027-02', 4)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02'])
  })
  it('breaks expenses down by category, largest first', () => {
    const d = scenario()
    d.transactions.push(
      tx('bank', 'expense', 300, '2026-11-08', { categoryId: 'food' }),
      tx('bank', 'expense', 900, '2026-11-09', { categoryId: 'food' }),
      tx('bank', 'expense', 100, '2026-11-09', { categoryId: 'bills' }),
    )
    expect(categoryBreakdown(d, '2026-11', 'expense')).toEqual([
      { categoryId: null, amount: rs(12000) },
      { categoryId: 'food', amount: rs(1200) },
      { categoryId: 'bills', amount: rs(100) },
    ])
  })
})

describe('goals', () => {
  const goal = (over: Partial<FinancialGoal> = {}): FinancialGoal => ({
    ...base(),
    id: 'g1',
    title: 'House',
    targetAmount: rs(120000),
    targetDate: '2027-11-23',
    priority: 'high',
    source: 'contributions',
    accountId: null,
    notes: '',
    ...over,
  })
  const contrib = (rupees: number): GoalContribution => ({
    ...base(),
    goalId: 'g1',
    date: '2026-11-01',
    amount: rs(rupees),
    accountId: null,
  })
  it('computes the monthly amount needed, assuming zero return', () => {
    const p = goalProgress(goal(), [contrib(20000)], null, '2026-11-23')
    expect(p.saved).toBe(rs(20000))
    expect(p.remaining).toBe(rs(100000))
    expect(p.monthsLeft).toBe(12)
    expect(p.requiredMonthly).toBe(Math.ceil(rs(100000) / 12))
    expect(p.percent).toBeCloseTo(16.67, 1)
    expect(p.status).toBe('on_plan')
  })
  it('handles achieved, overdue and undated goals', () => {
    expect(goalProgress(goal(), [contrib(130000)], null, '2026-11-23').status).toBe('achieved')
    expect(goalProgress(goal({ targetDate: '2026-11-01' }), [], null, '2026-11-23').status).toBe('overdue')
    const none = goalProgress(goal({ targetDate: null }), [], null, '2026-11-23')
    expect(none.status).toBe('no_date')
    expect(none.requiredMonthly).toBeNull()
  })
  it('can follow a linked account balance and ignores deleted contributions', () => {
    expect(goalProgress(goal({ source: 'account', accountId: 'sav' }), [], rs(30000), '2026-11-23').saved).toBe(
      rs(30000),
    )
    const deleted = { ...contrib(5000), deletedAt: 'x' }
    expect(goalProgress(goal(), [deleted], null, '2026-11-23').saved).toBe(0)
  })
})

describe('duplicate key', () => {
  it('ignores case and spacing in descriptions', () => {
    const a = duplicateKey({
      date: '2026-11-01',
      amount: 100,
      type: 'expense',
      accountId: 'a',
      description: 'Chai  Point',
    })
    const b = duplicateKey({
      date: '2026-11-01',
      amount: 100,
      type: 'expense',
      accountId: 'a',
      description: ' chai point ',
    })
    expect(a).toBe(b)
    expect(
      duplicateKey({ date: '2026-11-02', amount: 100, type: 'expense', accountId: 'a', description: 'chai point' }),
    ).not.toBe(a)
  })
})

describe('CSV parsing', () => {
  it('handles quotes, embedded commas, CRLF, BOM and blank lines', () => {
    const text =
      '\uFEFFDate,Description,Amount\r\n01/11/2026,"Chai, biscuits",-45.50\r\n\r\n02/11/2026,"He said ""hi""",1000\r\n'
    expect(parseCsv(text)).toEqual([
      ['Date', 'Description', 'Amount'],
      ['01/11/2026', 'Chai, biscuits', '-45.50'],
      ['02/11/2026', 'He said "hi"', '1000'],
    ])
  })
  it('detects semicolon and tab delimiters', () => {
    expect(parseCsv('a;b;c\n1;2;3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ])
    expect(parseCsv('a\tb\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })
  it('round-trips through toCsv', () => {
    const rows = [
      ['a', 'b,"c"'],
      ['1', 'line\nbreak'],
    ]
    expect(parseCsv(toCsv(rows))).toEqual(rows)
  })
})

describe('date parsing', () => {
  it('reads common Indian and ISO formats, day first', () => {
    expect(parseDate('2026-11-05')).toBe('2026-11-05')
    expect(parseDate('05/11/2026')).toBe('2026-11-05')
    expect(parseDate('5-11-26')).toBe('2026-11-05')
    expect(parseDate('05 Nov 2026')).toBe('2026-11-05')
    expect(parseDate('5-Nov-26')).toBe('2026-11-05')
  })
  it('rejects impossible or odd dates', () => {
    expect(parseDate('31/02/2026')).toBeNull()
    expect(parseDate('13/13/2026')).toBeNull()
    expect(parseDate('hello')).toBeNull()
    expect(parseDate('')).toBeNull()
    expect(parseDate('01/01/1850')).toBeNull()
  })
})

describe('import preview', () => {
  const cats: Category[] = [{ ...base(), id: 'food', name: 'Food', type: 'expense' }]
  const opts = (existing: string[] = [], positiveIsExpense = false) => ({
    accountId: 'bank',
    existingKeys: new Set(existing),
    categories: cats,
    positiveIsExpense,
  })

  it('maps a single signed amount column', () => {
    const header = ['Date', 'Narration', 'Amount', 'Category']
    expect(guessMapping(header)).toEqual({ date: 0, description: 1, amount: 2, category: 3 })
    const rows = buildPreview(
      [
        ['01/11/2026', 'Chai', '-45.50', 'Food'],
        ['02/11/2026', 'Salary', '50,000', ''],
      ],
      guessMapping(header),
      opts(),
    )
    expect(rows[0]).toMatchObject({
      status: 'ok',
      tx: { date: '2026-11-01', amount: 4550, type: 'expense', categoryId: 'food' },
    })
    expect(rows[1]).toMatchObject({ status: 'ok', tx: { amount: 5000000, type: 'income', categoryId: null } })
  })
  it('maps separate debit and credit columns', () => {
    const header = ['Txn Date', 'Description', 'Debit', 'Credit']
    const m = guessMapping(header)
    expect(m).toMatchObject({ date: 0, description: 1, debit: 2, credit: 3 })
    const rows = buildPreview(
      [
        ['01/11/2026', 'Rent', '15,000.00', ''],
        ['03/11/2026', 'Refund', '', '250'],
        ['04/11/2026', 'Both', '10', '10'],
      ],
      m,
      opts(),
    )
    expect(rows[0]!.tx).toMatchObject({ type: 'expense', amount: 1500000 })
    expect(rows[1]!.tx).toMatchObject({ type: 'income', amount: 25000 })
    expect(rows[2]!.status).toBe('invalid')
  })
  it('rejects bad dates and amounts with a reason, and flags existing duplicates', () => {
    const m = { date: 0, description: 1, amount: 2 }
    const existing = [
      duplicateKey({ date: '2026-11-01', amount: 4550, type: 'expense', accountId: 'bank', description: 'Chai' }),
    ]
    const rows = buildPreview(
      [
        ['99/99/2026', 'x', '10'],
        ['01/11/2026', 'x', 'abc'],
        ['01/11/2026', 'x', '0'],
        ['01/11/2026', 'chai', '-45.50'],
      ],
      m,
      opts(existing),
    )
    expect(rows.map((r) => r.status)).toEqual(['invalid', 'invalid', 'invalid', 'duplicate'])
    expect(rows[0]!.reasons[0]).toContain('date')
    expect(rows[3]!.tx).toBeDefined()
  })
  it('understands type columns, Dr/Cr suffixes, parentheses and positive-is-expense statements', () => {
    const m = { date: 0, description: 1, amount: 2, type: 3 }
    const rows = buildPreview(
      [
        ['01/11/2026', 'a', '100', 'Debit'],
        ['01/11/2026', 'b', '100', 'Credit'],
        ['01/11/2026', 'c', '(75)', ''],
        ['01/11/2026', 'd', '20 Dr', ''],
      ],
      m,
      opts(),
    )
    expect(rows.map((r) => r.tx?.type)).toEqual(['expense', 'income', 'expense', 'expense'])
    const flipped = buildPreview([['01/11/2026', 'e', '100', '']], m, opts([], true))
    expect(flipped[0]!.tx?.type).toBe('expense')
  })
})
