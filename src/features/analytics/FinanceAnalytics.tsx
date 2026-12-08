import { Link, useOutletContext } from 'react-router'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { HBarList } from '../../components/charts/HBarList'
import { DitherSpark } from '../../components/dither/DitherSpark'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { db } from '../../database/db'
import { formatCompactINR, formatINR, formatINRWhole } from '../../lib/money'
import { accountBalance, allocation, goalProgress, rangeSummary } from '../../services/calculations/finance'
import { rebuildSnapshots } from '../../services/financeActions'
import { toast } from '../../stores/toasts'
import type { AnalyticsCtx } from './AnalyticsLayout'
import { useAnalyticsData } from './useAnalyticsData'

export function FinanceAnalytics() {
  const { buckets, today } = useOutletContext<AnalyticsCtx>()
  const d = useAnalyticsData()
  if (!d) return null
  const { ledger } = d
  if (ledger.accounts.filter((a) => a.deletedAt === null).length === 0)
    return (
      <EmptyState
        title="No finance data yet"
        action={
          <Link
            className="mono text-[10px] uppercase tracking-[0.08em] underline underline-offset-[3px]"
            to="/finance/accounts"
          >
            Add an account
          </Link>
        }
      >
        Income, savings and net worth charts appear once you record accounts and transactions.
      </EmptyState>
    )

  const rows = buckets.map((b) => ({ b, ...rangeSummary(ledger, b.start, b.end) }))
  const alloc = allocation(ledger)
  const history = d.snapshots.filter((s) => s.deletedAt === null)
  const goals = d.goals.filter((g) => g.deletedAt === null)

  return (
    <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
      <section
        className="panel col-span-12 lg:col-span-7 [border-top-color:var(--c-fg)]"
        aria-label="Income versus expenses"
      >
        <h2 className="label">Income vs expenses</h2>
        <div className="mt-4">
          <ColumnChart
            buckets={buckets}
            height={170}
            format={formatCompactINR}
            label="Income and expenses per period"
            series={[
              { name: 'Income', values: rows.map((r) => r.income), tone: 'green', pattern: 'dots' },
              { name: 'Expenses', values: rows.map((r) => r.expenses), tone: 'magenta', pattern: 'diag' },
            ]}
          />
        </div>
      </section>
      <section
        className="panel col-span-12 lg:col-span-5 [border-top-color:var(--c-fg)]"
        aria-label="Net worth history"
      >
        <h2 className="label">Net worth history</h2>
        {history.length >= 2 ? (
          <>
            <p className="serif num mt-3 text-[40px] leading-none">
              {formatINRWhole(history[history.length - 1]!.netWorth)}
            </p>
            <div className="mt-3">
              <DitherSpark
                series={history.map((s) => s.netWorth / 100)}
                baseline="min"
                label={`Net worth over ${history.length} snapshots`}
              />
            </div>
            <p className="label mt-1.5 text-[8.5px]">
              {history.length} snapshots · {history[0]!.date} to {history[history.length - 1]!.date}
              {history.some((s) => s.estimated) ? ' · some include estimates' : ''}
            </p>
          </>
        ) : (
          <p className="mt-3 text-muted">Not enough history yet.</p>
        )}
        <Button
          className="mt-4"
          onClick={async () => {
            const n = await rebuildSnapshots(today, db)
            toast(`Rebuilt ${n} snapshot${n === 1 ? '' : 's'} from your records`, { tone: 'success' })
          }}
        >
          Rebuild history from records
        </Button>
      </section>

      <section className="panel col-span-12" aria-label="Savings by period">
        <h2 className="label">Saved and savings rate</h2>
        <table className="tbl mt-2">
          <thead>
            <tr>
              <th>Period</th>
              <th className="r">Income</th>
              <th className="r">Expenses</th>
              <th className="r">Saved</th>
              <th className="r">Rate</th>
              <th className="r">To investments</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map(({ b, ...r }) => (
              <tr key={b.key}>
                <td>
                  {b.label}
                  {b.partial ? <span className="tag tag-signal ml-2">partial</span> : null}
                </td>
                <td className="r">{formatINR(r.income)}</td>
                <td className="r">{formatINR(r.expenses)}</td>
                <td className={`r ${r.saved < 0 ? 'text-accent-text' : ''}`}>{formatINR(r.saved)}</td>
                <td className="r text-muted">{r.savingsRate === null ? '—' : `${Math.round(r.savingsRate * 100)}%`}</td>
                <td className="r">{formatINR(r.investmentContributions)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel col-span-12 lg:col-span-6" aria-label="Investment allocation">
        <h2 className="label">Investment allocation · by current value</h2>
        {alloc.length === 0 ? (
          <p className="mt-3 text-muted">No investments with a value yet.</p>
        ) : (
          <HBarList
            max={1}
            label="Share of investment value by holding"
            rows={alloc.map((a) => ({
              label: a.name,
              value: a.share,
              display: `${Math.round(a.share * 100)}%`,
              note: a.estimated ? 'est.' : undefined,
            }))}
          />
        )}
      </section>
      <section className="panel col-span-12 lg:col-span-6" aria-label="Goal progress">
        <h2 className="label">Goal progress</h2>
        {goals.length === 0 ? (
          <p className="mt-3 text-muted">No goals yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-4">
            {goals.map((g) => {
              const p = goalProgress(
                g,
                d.contributions,
                g.accountId ? accountBalance(g.accountId, ledger) : null,
                today,
              )
              return (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between">
                    <span className="font-semibold">{g.title}</span>
                    <span className="num text-[12px] text-muted">
                      {Math.round(p.percent)}% · {formatINRWhole(p.saved)} / {formatINRWhole(g.targetAmount)}
                    </span>
                  </div>
                  <ProgressBar value={p.percent} label={`${g.title} progress`} height={14} />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
