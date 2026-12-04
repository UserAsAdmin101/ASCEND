import { differenceInCalendarMonths, parseISO } from 'date-fns'
import type {
  Account,
  FinancialGoal,
  GoalContribution,
  InvestmentAsset,
  InvestmentTransaction,
  Liability,
  LiabilityPayment,
  Transaction,
  Valuation,
} from '../../database/schema'
import type { Paise } from '../../lib/money'

export interface LedgerData {
  accounts: Account[]
  transactions: Transaction[]
  assets: InvestmentAsset[]
  investmentTx: InvestmentTransaction[]
  valuations: Valuation[]
  liabilities: Liability[]
  liabilityPayments: LiabilityPayment[]
}

const live = <T extends { deletedAt: string | null }>(rows: T[]): T[] => rows.filter((r) => r.deletedAt === null)
const upTo = (date: string, asOf?: string) => asOf === undefined || date <= asOf

/** Integer division rounding half up, for non-negative values. */
function divRound(a: bigint, b: bigint): number {
  return Number((2n * a + b) / (2n * b))
}

/**
 * Account balance in paise. Income and incoming transfers add; expenses and outgoing transfers subtract.
 * Investment buys and loan payments reduce the funding account; sells and dividends increase it.
 * Deleted records are ignored. `asOf` makes any past date recomputable from the ledger.
 */
export function accountBalance(accountId: string, data: LedgerData, asOf?: string): Paise {
  const account = data.accounts.find((a) => a.id === accountId && a.deletedAt === null)
  if (!account) return 0
  let balance = account.openingBalance
  for (const t of live(data.transactions)) {
    if (t.accountId !== accountId || !upTo(t.date, asOf)) continue
    balance += t.type === 'income' || t.type === 'transfer_in' ? t.amount : -t.amount
  }
  for (const t of live(data.investmentTx)) {
    if (t.fundingAccountId !== accountId || !upTo(t.date, asOf)) continue
    balance += t.type === 'buy' ? -t.amount : t.amount
  }
  for (const p of live(data.liabilityPayments)) {
    if (p.accountId === accountId && upTo(p.date, asOf)) balance -= p.amount
  }
  return balance
}

export interface Holding {
  /** Micro-units still held. */
  quantity: number
  /** Cost of the units still held (FIFO), in paise. */
  costBasis: Paise
  /** All money put in through buys, in paise. */
  invested: Paise
  realized: Paise
  dividends: Paise
  /** True if a sale exceeded the units held; the data needs fixing. */
  oversold: boolean
}

/** Holding for one asset using FIFO lots. Realised profit is proceeds minus the FIFO cost of the units sold. */
export function holdingFor(assetId: string, data: LedgerData, asOf?: string): Holding {
  const txs = live(data.investmentTx)
    .filter((t) => t.assetId === assetId && upTo(t.date, asOf))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
  const lots: { qty: number; cost: number }[] = []
  const h: Holding = { quantity: 0, costBasis: 0, invested: 0, realized: 0, dividends: 0, oversold: false }
  for (const t of txs) {
    if (t.type === 'buy') {
      lots.push({ qty: t.quantity, cost: t.amount })
      h.invested += t.amount
    } else if (t.type === 'dividend') {
      h.dividends += t.amount
    } else {
      let toSell = t.quantity
      let removedCost = 0
      while (toSell > 0 && lots.length > 0) {
        const lot = lots[0]!
        const take = Math.min(lot.qty, toSell)
        const cost = take === lot.qty ? lot.cost : divRound(BigInt(lot.cost) * BigInt(take), BigInt(lot.qty))
        lot.qty -= take
        lot.cost -= cost
        removedCost += cost
        toSell -= take
        if (lot.qty === 0) lots.shift()
      }
      if (toSell > 0) h.oversold = true
      h.realized += t.amount - removedCost
    }
  }
  h.quantity = lots.reduce((s, l) => s + l.qty, 0)
  h.costBasis = lots.reduce((s, l) => s + l.cost, 0)
  return h
}

export function latestValuation(assetId: string, data: LedgerData, asOf?: string): Valuation | undefined {
  return live(data.valuations)
    .filter((v) => v.assetId === assetId && upTo(v.valuationDate, asOf))
    .sort((a, b) => b.valuationDate.localeCompare(a.valuationDate) || b.createdAt.localeCompare(a.createdAt))[0]
}

export interface HoldingValue extends Holding {
  assetId: string
  value: Paise
  /** True when no valuation exists, so the value falls back to remaining cost. */
  estimated: boolean
  /** True when buys or sells happened after the latest valuation, so the value is adjusted and a fresh valuation is advisable. */
  stale: boolean
  unrealized: Paise
}

/**
 * Current value of a holding. Uses the latest manual valuation. If trades happened after it, the valuation is
 * adjusted (plus later buys at cost, minus later sale proceeds) and flagged stale, so a sale can never leave
 * the old, larger valuation counting in full.
 */
export function holdingValue(assetId: string, data: LedgerData, asOf?: string): HoldingValue {
  const h = holdingFor(assetId, data, asOf)
  if (h.quantity === 0) return { ...h, assetId, value: 0, estimated: false, stale: false, unrealized: 0 }
  const v = latestValuation(assetId, data, asOf)
  if (!v) return { ...h, assetId, value: h.costBasis, estimated: true, stale: false, unrealized: 0 }
  // A trade counts as "after" the valuation if it has a later date, or the same date but was recorded later.
  const after = live(data.investmentTx).filter(
    (t) =>
      t.assetId === assetId &&
      (t.type === 'buy' || t.type === 'sell') &&
      upTo(t.date, asOf) &&
      (t.date > v.valuationDate || (t.date === v.valuationDate && t.createdAt > v.createdAt)),
  )
  const adjustment = after.reduce((sum, t) => sum + (t.type === 'buy' ? t.amount : -t.amount), 0)
  const value = Math.max(0, v.marketValue + adjustment)
  return { ...h, assetId, value, estimated: false, stale: after.length > 0, unrealized: value - h.costBasis }
}

export interface Portfolio {
  rows: (HoldingValue & { name: string })[]
  invested: Paise
  currentValue: Paise
  unrealized: Paise
  realized: Paise
  dividends: Paise
  estimated: boolean
}

export function portfolio(data: LedgerData, asOf?: string): Portfolio {
  const rows = live(data.assets).map((a) => ({ ...holdingValue(a.id, data, asOf), name: a.name }))
  return {
    rows,
    invested: rows.reduce((s, r) => s + r.invested, 0),
    currentValue: rows.reduce((s, r) => s + r.value, 0),
    unrealized: rows.reduce((s, r) => s + r.unrealized, 0),
    realized: rows.reduce((s, r) => s + r.realized, 0),
    dividends: rows.reduce((s, r) => s + r.dividends, 0),
    estimated: rows.some((r) => r.estimated),
  }
}

export function liabilityOutstanding(liabilityId: string, data: LedgerData, asOf?: string): Paise {
  const l = data.liabilities.find((x) => x.id === liabilityId && x.deletedAt === null)
  if (!l) return 0
  const paid = live(data.liabilityPayments)
    .filter((p) => p.liabilityId === liabilityId && upTo(p.date, asOf))
    .reduce((s, p) => s + p.amount, 0)
  return Math.max(0, l.outstandingAmount - paid)
}

export interface NetWorth {
  cash: Paise
  investments: Paise
  assets: Paise
  liabilities: Paise
  netWorth: Paise
  estimated: boolean
}

/**
 * Net worth = total assets - total liabilities.
 * Transfers cancel out between accounts, and an investment purchase moves cash into a holding, so neither is double counted.
 */
export function netWorth(data: LedgerData, asOf?: string): NetWorth {
  const cash = live(data.accounts).reduce((s, a) => s + accountBalance(a.id, data, asOf), 0)
  const p = portfolio(data, asOf)
  const liabilities = live(data.liabilities).reduce((s, l) => s + liabilityOutstanding(l.id, data, asOf), 0)
  const assets = cash + p.currentValue
  return {
    cash,
    investments: p.currentValue,
    assets,
    liabilities,
    netWorth: assets - liabilities,
    estimated: p.estimated,
  }
}

export interface MonthSummary {
  month: string
  income: Paise
  expenses: Paise
  saved: Paise
  /** saved / income, or null when there was no income. Can be negative. */
  savingsRate: number | null
  /** Money moved into investments this month (not an expense). */
  investmentContributions: Paise
}

/** Transfers are excluded from income and expenses. Investment purchases are not expenses. */
export function monthSummary(data: LedgerData, month: string): MonthSummary {
  let income = 0
  let expenses = 0
  for (const t of live(data.transactions)) {
    if (!t.date.startsWith(month)) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expenses += t.amount
  }
  const investmentContributions = live(data.investmentTx)
    .filter((t) => t.type === 'buy' && t.date.startsWith(month))
    .reduce((s, t) => s + t.amount, 0)
  const saved = income - expenses
  return { month, income, expenses, saved, savingsRate: income > 0 ? saved / income : null, investmentContributions }
}

export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function previousMonths(endMonth: string, n: number): string[] {
  const [y, m] = endMonth.split('-').map(Number) as [number, number]
  return Array.from({ length: n }, (_, i) => {
    const idx = y * 12 + (m - 1) - (n - 1 - i)
    return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
  })
}

export function categoryBreakdown(
  data: LedgerData,
  month: string,
  type: 'income' | 'expense',
): { categoryId: string | null; amount: Paise }[] {
  const by = new Map<string | null, number>()
  for (const t of live(data.transactions)) {
    if (t.type !== type || !t.date.startsWith(month)) continue
    by.set(t.categoryId, (by.get(t.categoryId) ?? 0) + t.amount)
  }
  return [...by.entries()].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount)
}

export interface GoalProgress {
  saved: Paise
  remaining: Paise
  percent: number
  status: 'achieved' | 'on_plan' | 'overdue' | 'no_date'
  monthsLeft: number
  /** Even monthly saving needed to reach the target by the date. Assumes ZERO investment return. */
  requiredMonthly: Paise | null
}

export function goalProgress(
  goal: FinancialGoal,
  contributions: GoalContribution[],
  linkedBalance: Paise | null,
  today: string,
): GoalProgress {
  const saved =
    goal.source === 'account'
      ? Math.max(0, linkedBalance ?? 0)
      : live(contributions)
          .filter((c) => c.goalId === goal.id)
          .reduce((s, c) => s + c.amount, 0)
  const remaining = Math.max(0, goal.targetAmount - saved)
  const percent = goal.targetAmount > 0 ? Math.min(100, (saved / goal.targetAmount) * 100) : 0
  if (remaining === 0) return { saved, remaining, percent: 100, status: 'achieved', monthsLeft: 0, requiredMonthly: 0 }
  if (!goal.targetDate) return { saved, remaining, percent, status: 'no_date', monthsLeft: 0, requiredMonthly: null }
  if (goal.targetDate <= today)
    return { saved, remaining, percent, status: 'overdue', monthsLeft: 0, requiredMonthly: null }
  const monthsLeft = Math.max(1, differenceInCalendarMonths(parseISO(goal.targetDate), parseISO(today)))
  return {
    saved,
    remaining,
    percent,
    status: 'on_plan',
    monthsLeft,
    requiredMonthly: Math.ceil(remaining / monthsLeft),
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/** Key used to spot a transaction that already exists. */
export function duplicateKey(t: {
  date: string
  amount: number
  type: string
  accountId: string
  description: string
}): string {
  return `${t.date}|${t.amount}|${t.type}|${t.accountId}|${norm(t.description)}`
}

/** Income, expenses and investment purchases between two dates, inclusive (YYYY-MM-DD). Transfers are excluded. */
export function rangeSummary(data: LedgerData, start: string, end: string): Omit<MonthSummary, 'month'> {
  let income = 0
  let expenses = 0
  for (const t of live(data.transactions)) {
    if (t.date < start || t.date > end) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expenses += t.amount
  }
  const investmentContributions = live(data.investmentTx)
    .filter((t) => t.type === 'buy' && t.date >= start && t.date <= end)
    .reduce((s, t) => s + t.amount, 0)
  const saved = income - expenses
  return { income, expenses, saved, savingsRate: income > 0 ? saved / income : null, investmentContributions }
}

/** Share of each holding in the current investment value. Holdings worth nothing are left out. */
export function allocation(
  data: LedgerData,
  asOf?: string,
): { assetId: string; name: string; value: Paise; share: number; estimated: boolean }[] {
  const p = portfolio(data, asOf)
  const total = p.currentValue
  return p.rows
    .filter((r) => r.value > 0)
    .map((r) => ({
      assetId: r.assetId,
      name: r.name,
      value: r.value,
      share: total > 0 ? r.value / total : 0,
      estimated: r.estimated,
    }))
    .sort((a, b) => b.value - a.value)
}
