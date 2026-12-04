import { useState } from 'react'
import { EmptyState } from '../../components/ui/EmptyState'
import { inputClass } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/Progress'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR } from '../../lib/money'
import { categoryBreakdown, monthSummary, netWorth, previousMonths } from '../../services/calculations/finance'
import { monthLabel } from './shared'
import { useLedger } from './useLedger'

export function ReportsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const current = todayIn(tz).slice(0, 7)
  const bundle = useLedger()
  const [month, setMonth] = useState(current)
  if (!bundle) return null
  const { ledger, categories } = bundle
  if (ledger.accounts.filter((a) => a.deletedAt === null).length === 0)
    return (
      <EmptyState title="No data to report on yet">
        Add an account and some transactions, and monthly reports appear here.
      </EmptyState>
    )

  const name = new Map(categories.map((c) => [c.id, c.name]))
  const m = monthSummary(ledger, month)
  const series = previousMonths(current, 12).map((k) => monthSummary(ledger, k))
  const months = [
    ...new Set([current, ...ledger.transactions.filter((t) => t.deletedAt === null).map((t) => t.date.slice(0, 7))]),
  ]
    .sort()
    .reverse()
  const nw = netWorth(ledger, month === current ? undefined : `${month}-31`)
  const incomplete = month === current

  const breakdown = (type: 'expense' | 'income', tone: 'magenta' | 'green', pattern: 'diag' | 'dots') => {
    const rows = categoryBreakdown(ledger, month, type)
    const total = rows.reduce((s, r) => s + r.amount, 0)
    return rows.length === 0 ? (
      <p className="py-3 text-muted">
        No {type === 'expense' ? 'expenses' : 'income'} recorded for {monthLabel(month)}.
      </p>
    ) : (
      <ul className="mt-3 flex flex-col gap-2">
        {rows.map((r) => (
          <li key={String(r.categoryId)} className="grid grid-cols-[110px_1fr_110px_44px] items-center gap-3">
            <span className="mono truncate text-[9.5px] uppercase tracking-[0.06em]">
              {r.categoryId ? (name.get(r.categoryId) ?? 'Other') : 'Uncategorised'}
            </span>
            <ProgressBar
              value={(r.amount / total) * 100}
              label={`${r.categoryId ? name.get(r.categoryId) : 'Uncategorised'} share`}
              tone={tone}
              pattern={pattern}
              height={14}
            />
            <span className="num text-right text-[12px]">{formatINR(r.amount)}</span>
            <span className="mono text-right text-[10px] text-muted">{Math.round((r.amount / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <select
          className={`${inputClass} w-44!`}
          aria-label="Report month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {months.map((k) => (
            <option key={k} value={k}>
              {monthLabel(k)}
            </option>
          ))}
        </select>
        {incomplete ? (
          <span className="tag tag-signal">In progress · partial month</span>
        ) : (
          <span className="tag tag-green">Complete month</span>
        )}
        {nw.estimated ? <span className="tag tag-mute">Investment values include estimates</span> : null}
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-fg pt-5 md:grid-cols-5">
        <div>
          <span className="label mb-1 block text-[8.5px]">Income</span>
          <span className="k-num text-green">{formatINR(m.income)}</span>
        </div>
        <div>
          <span className="label mb-1 block text-[8.5px]">Expenses</span>
          <span className="k-num">{formatINR(m.expenses)}</span>
        </div>
        <div>
          <span className="label mb-1 block text-[8.5px]">Saved</span>
          <span className={`k-num ${m.saved < 0 ? 'text-accent-text' : ''}`}>{formatINR(m.saved)}</span>
        </div>
        <div>
          <span className="label mb-1 block text-[8.5px]">Savings rate</span>
          <span className="k-num">{m.savingsRate === null ? '—' : `${Math.round(m.savingsRate * 100)}%`}</span>
          <span className="mono mt-0.5 block text-[8.5px] uppercase tracking-[0.08em] text-muted">
            {m.savingsRate === null ? 'No income recorded' : 'Saved ÷ income'}
          </span>
        </div>
        <div>
          <span className="label mb-1 block text-[8.5px]">Moved to investments</span>
          <span className="k-num">{formatINR(m.investmentContributions)}</span>
          <span className="mono mt-0.5 block text-[8.5px] uppercase tracking-[0.08em] text-muted">Not an expense</span>
        </div>
      </div>

      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2">
        <section className="border-t border-line pt-4">
          <h2 className="label">Expenses by category</h2>
          {breakdown('expense', 'magenta', 'diag')}
        </section>
        <section className="border-t border-line pt-4">
          <h2 className="label">Income by category</h2>
          {breakdown('income', 'green', 'dots')}
        </section>
      </div>

      <section className="border-t border-line pt-4">
        <h2 className="label mb-2">Last 12 months</h2>
        <table className="tbl">
          <thead>
            <tr>
              <th>Month</th>
              <th className="r">Income</th>
              <th className="r">Expenses</th>
              <th className="r">Saved</th>
              <th className="r">Rate</th>
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((s) => (
              <tr key={s.month}>
                <td>
                  {monthLabel(s.month)}
                  {s.month === current ? <span className="tag tag-mute ml-2">partial</span> : null}
                </td>
                <td className="r">{formatINR(s.income)}</td>
                <td className="r">{formatINR(s.expenses)}</td>
                <td className={`r ${s.saved < 0 ? 'text-accent-text' : ''}`}>{formatINR(s.saved)}</td>
                <td className="r text-muted">{s.savingsRate === null ? '—' : `${Math.round(s.savingsRate * 100)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="mono text-[9px] uppercase tracking-[0.06em] text-muted">
        Every figure is calculated from recorded entries. Transfers are excluded. Dividends and unrealised gains are not
        counted as income.
      </p>
    </div>
  )
}
