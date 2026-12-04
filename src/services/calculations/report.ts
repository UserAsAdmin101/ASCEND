import { differenceInCalendarDays, endOfMonth, format, parseISO } from 'date-fns'
import type { Habit, HabitLog, JournalEntry, Mission, StudySession } from '../../database/schema'
import { localDate } from '../../lib/dates'
import { consistency, missionRate } from './analytics'
import { netWorth, rangeSummary, type LedgerData } from './finance'

export interface MonthlyReport {
  month: string
  start: string
  end: string
  /** The month has not finished, so every figure is incomplete. */
  partial: boolean
  studySeconds: number
  missions: { scheduled: number; completed: number; rate: number | null }
  consistency: { activeDays: number; days: number; rate: number }
  habits: { name: string; unit: string; total: number; approxTarget: number | null }[]
  finance: {
    hasAccounts: boolean
    income: number
    expenses: number
    saved: number
    savingsRate: number | null
    investmentContributions: number
    netWorthEnd: number
    netWorthChange: number | null
    estimated: boolean
  }
  journal: { entries: number; highlights: string[] }
}

export interface ReportInput {
  ledger: LedgerData
  missions: Mission[]
  sessions: StudySession[]
  habits: Habit[]
  habitLogs: HabitLog[]
  journal: JournalEntry[]
  today: string
  tz: string
}

const snippet = (e: JournalEntry): string => {
  const text = (e.title || e.content || Object.values(e.prompts)[0] || '').replace(/\s+/g, ' ').trim()
  return text.length > 100 ? `${text.slice(0, 97)}…` : text
}

export function buildMonthlyReport(input: ReportInput, month: string): MonthlyReport {
  const { ledger, today, tz } = input
  const start = `${month}-01`
  const end = format(endOfMonth(parseISO(start)), 'yyyy-MM-dd')
  const partial = end >= today
  const upto = end < today ? end : today
  const days = differenceInCalendarDays(parseISO(end), parseISO(start)) + 1
  const live = <T extends { deletedAt: string | null }>(r: T[]) => r.filter((x) => x.deletedAt === null)

  const studySeconds = live(input.sessions)
    .filter((s) => {
      const d = localDate(s.startTime, tz)
      return d >= start && d <= end
    })
    .reduce((a, s) => a + s.durationSec, 0)
  const habits = live(input.habits).map((h) => ({
    name: h.name,
    unit: h.unit,
    total: live(input.habitLogs)
      .filter((l) => l.habitId === h.id && l.date >= start && l.date <= end)
      .reduce((a, l) => a + l.amount, 0),
    approxTarget: h.targetPerWeek ? Math.round((h.targetPerWeek * days) / 7) : null,
  }))

  const hasAccounts = live(ledger.accounts).length > 0
  const sum = rangeSummary(ledger, start, end)
  const prevEnd = format(new Date(parseISO(start).getTime() - 86_400_000), 'yyyy-MM-dd')
  const nwEnd = netWorth(ledger, upto)
  const nwPrev = netWorth(ledger, prevEnd)

  const inMonth = live(input.journal).filter((e) => e.date.startsWith(month))
  const highlights = inMonth
    .filter((e) => e.tags.includes('achievement') || e.tags.includes('lesson'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(snippet)
    .filter(Boolean)
    .slice(0, 5)

  return {
    month,
    start,
    end,
    partial,
    studySeconds,
    missions: missionRate(input.missions, start, end, today),
    consistency: consistency(input.missions, input.sessions, input.habitLogs, start, end, today, tz),
    habits,
    finance: {
      hasAccounts,
      ...sum,
      netWorthEnd: nwEnd.netWorth,
      netWorthChange: hasAccounts ? nwEnd.netWorth - nwPrev.netWorth : null,
      estimated: nwEnd.estimated,
    },
    journal: { entries: inMonth.length, highlights },
  }
}

const inr = (paise: number) =>
  `${paise < 0 ? '-' : ''}₹${(Math.abs(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const hm = (sec: number) => {
  const m = Math.round(sec / 60)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`
}
const pct = (r: number | null) => (r === null ? 'n/a' : `${Math.round(r * 100)}%`)

export function reportToMarkdown(r: MonthlyReport, title: string): string {
  const lines = [`# ${title}`, '']
  if (r.partial) lines.push('> This month is not finished yet, so these figures are incomplete.', '')
  lines.push(
    '## Learning and missions',
    '',
    `- Study time: ${hm(r.studySeconds)}`,
    `- Missions completed: ${r.missions.completed} of ${r.missions.scheduled} (${pct(r.missions.rate)})`,
    `- Active days: ${r.consistency.activeDays} of ${r.consistency.days} so far (${pct(r.consistency.days ? r.consistency.rate : null)})`,
    '',
  )
  if (r.habits.length) {
    lines.push('## Personal development', '')
    for (const h of r.habits)
      lines.push(`- ${h.name}: ${h.total} ${h.unit}${h.approxTarget ? ` (about ${h.approxTarget} targeted)` : ''}`)
    lines.push('')
  }
  if (r.finance.hasAccounts) {
    const f = r.finance
    lines.push(
      '## Finance',
      '',
      `- Income: ${inr(f.income)}`,
      `- Expenses: ${inr(f.expenses)}`,
      `- Saved: ${inr(f.saved)}${f.savingsRate === null ? '' : ` (${Math.round(f.savingsRate * 100)}% of income)`}`,
      `- Moved to investments: ${inr(f.investmentContributions)}`,
      `- Net worth at the end of the period: ${inr(f.netWorthEnd)}${f.netWorthChange === null ? '' : ` (${f.netWorthChange >= 0 ? '+' : ''}${inr(f.netWorthChange)} for the month)`}${f.estimated ? ' — includes estimated investment values' : ''}`,
      '',
    )
  }
  lines.push('## Journal', '', `- Entries this month: ${r.journal.entries}`)
  for (const h of r.journal.highlights) lines.push(`- ${h}`)
  return lines.join('\n') + '\n'
}
