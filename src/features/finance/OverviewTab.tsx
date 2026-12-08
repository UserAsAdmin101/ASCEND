import { Link } from 'react-router'
import { DitherSpark } from '../../components/dither/DitherSpark'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR, formatINRWhole } from '../../lib/money'
import {
  accountBalance,
  goalProgress,
  monthSummary,
  netWorth,
  previousMonths,
} from '../../services/calculations/finance'
import { rebuildSnapshots } from '../../services/financeActions'
import { toast } from '../../stores/toasts'
import { monthLabel } from './shared'
import { useLedger } from './useLedger'

export function OverviewTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const month = today.slice(0, 7)
  const bundle = useLedger()
  if (!bundle) return null
  const { ledger, goals, contributions, snapshots } = bundle
  const accounts = ledger.accounts.filter((a) => a.deletedAt === null)
  if (accounts.length === 0)
    return (
      <EmptyState
        title="Start with an account"
        action={
          <Link to="/finance/accounts">
            <Button variant="primary">Add an account</Button>
          </Link>
        }
      >
        Net worth, cash flow and goals appear here once you record where your money is kept.
      </EmptyState>
    )

  const nw = netWorth(ledger)
  const ms = monthSummary(ledger, month)
  const flow = previousMonths(month, 6).map((k) => monthSummary(ledger, k))
  const max = Math.max(1, ...flow.flatMap((f) => [f.income, f.expenses]))
  const history = snapshots.filter((s) => s.deletedAt === null).map((s) => s.netWorth / 100)
  const activeGoals = goals.filter((g) => g.deletedAt === null).slice(0, 3)

  return (
    <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
      <section className="panel col-span-12 lg:col-span-7 [border-top-color:var(--c-fg)]" aria-label="Net worth">
        <h2 className="label">Net worth · today</h2>
        <p className="hero-num !text-[clamp(52px,6.4vw,92px)]">{formatINRWhole(nw.netWorth)}</p>
        <p className="vh-meta mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Assets {formatINRWhole(nw.assets)}</span>
          <span>Liabilities {formatINRWhole(nw.liabilities)}</span>
          {nw.estimated ? (
            <span className="tag tag-signal">Includes estimates</span>
          ) : (
            <span className="tag tag-green">From records</span>
          )}
        </p>
        {history.length >= 2 ? (
          <>
            <DitherSpark series={history} baseline="min" label={`Net worth history over ${history.length} snapshots`} />
            <p className="label mt-1.5 text-[8.5px]">Net worth history · {history.length} snapshots</p>
          </>
        ) : (
          <div className="border border-dashed border-line2 p-4">
            <p className="text-[12.5px] text-muted">
              History builds as you use the app. You can also rebuild it now from your recorded transactions and
              valuations.
            </p>
            <Button
              className="mt-3"
              onClick={async () => {
                const n = await rebuildSnapshots(today, db)
                toast(`Rebuilt ${n} snapshot${n === 1 ? '' : 's'}`, { tone: 'success' })
              }}
            >
              Rebuild history
            </Button>
          </div>
        )}
        <div className="mt-5 grid grid-cols-3 gap-3.5 border-t border-line pt-4">
          <div>
            <span className="label mb-1 block text-[8.5px]">Cash and savings</span>
            <span className="k-num">{formatINRWhole(nw.cash)}</span>
          </div>
          <div>
            <span className="label mb-1 block text-[8.5px]">Investments</span>
            <span className="k-num">{formatINRWhole(nw.investments)}</span>
          </div>
          <div>
            <span className="label mb-1 block text-[8.5px]">Liabilities</span>
            <span className="k-num">{formatINRWhole(nw.liabilities)}</span>
          </div>
        </div>
      </section>

      <section className="panel col-span-12 lg:col-span-5 [border-top-color:var(--c-fg)]" aria-label="This month">
        <h2 className="label">{monthLabel(month)} · in progress</h2>
        <dl className="mt-3 space-y-3">
          <div className="flex items-baseline justify-between">
            <dt className="label">Income</dt>
            <dd className="serif num text-[28px] leading-none text-green">{formatINR(ms.income)}</dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="label">Expenses</dt>
            <dd className="serif num text-[28px] leading-none">{formatINR(ms.expenses)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-line2 pt-3">
            <dt className="label">Saved</dt>
            <dd className={`serif num text-[28px] leading-none ${ms.saved < 0 ? 'text-accent-text' : ''}`}>
              {formatINR(ms.saved)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="label">Savings rate</dt>
            <dd className="num">
              {ms.savingsRate === null ? 'No income yet' : `${Math.round(ms.savingsRate * 100)}%`}
            </dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="label">Moved to investments</dt>
            <dd className="num">{formatINR(ms.investmentContributions)}</dd>
          </div>
        </dl>
        <h3 className="label mt-6">Accounts</h3>
        <ul className="mt-2">
          {accounts.slice(0, 5).map((a) => (
            <li key={a.id} className="flex items-center justify-between border-b border-dashed border-line py-2">
              <span>{a.name}</span>
              <span className="num font-semibold">{formatINR(accountBalance(a.id, ledger))}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel col-span-12 lg:col-span-7" aria-label="Cash flow">
        <h2 className="label">Monthly cash flow · 6 months</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {flow.map((f) => (
            <li key={f.month} className="grid grid-cols-[64px_1fr_96px] items-center gap-3">
              <span className="mono text-[9.5px] uppercase tracking-[0.06em]">
                {monthLabel(f.month).replace(' 20', ' ’')}
              </span>
              <span className="flex flex-col gap-1">
                <ProgressBar
                  value={(f.income / max) * 100}
                  label={`${monthLabel(f.month)} income`}
                  tone="green"
                  pattern="dots"
                  height={9}
                />
                <ProgressBar
                  value={(f.expenses / max) * 100}
                  label={`${monthLabel(f.month)} expenses`}
                  tone="magenta"
                  pattern="diag"
                  height={9}
                />
              </span>
              <span className="num text-right text-[11px]">
                <span className="block text-green">{formatINRWhole(f.income)}</span>
                <span className="block">{formatINRWhole(f.expenses)}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="label mt-3 text-[8.5px]">Green dots income · pink hatch expenses</p>
      </section>

      <section className="panel col-span-12 lg:col-span-5" aria-label="Goals">
        <div className="panel-head">
          <h2 className="label">Goals</h2>
          <Link
            to="/finance/goals"
            className="mono text-[9.5px] uppercase tracking-[0.08em] underline underline-offset-[3px] hover:text-accent-text"
          >
            Open
          </Link>
        </div>
        {activeGoals.length === 0 ? (
          <p className="mt-3 text-muted">No goals yet.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {activeGoals.map((g) => {
              const p = goalProgress(g, contributions, g.accountId ? accountBalance(g.accountId, ledger) : null, today)
              return (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between">
                    <span className="font-semibold">{g.title}</span>
                    <span className="num text-[12px] text-muted">
                      {formatINRWhole(p.saved)} / {formatINRWhole(g.targetAmount)}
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
