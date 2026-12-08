import { useState } from 'react'
import { Download } from 'lucide-react'
import { useOutletContext } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { formatINR } from '../../lib/money'
import { periodBuckets } from '../../services/calculations/analytics'
import { formatDuration } from '../../services/calculations/dashboard'
import { buildMonthlyReport, reportToMarkdown } from '../../services/calculations/report'
import { toast } from '../../stores/toasts'
import type { AnalyticsCtx } from './AnalyticsLayout'
import { useAnalyticsData } from './useAnalyticsData'

const monthName = (m: string) =>
  new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })

export function MonthlyReport() {
  const { today, tz, weekStart } = useOutletContext<AnalyticsCtx>()
  const d = useAnalyticsData()
  const months = periodBuckets(today, 'month', 12, weekStart)
    .map((b) => b.start.slice(0, 7))
    .reverse()
  const [month, setMonth] = useState(months[0]!)
  if (!d) return null
  const r = buildMonthlyReport(
    {
      ledger: d.ledger,
      missions: d.missions,
      sessions: d.sessions,
      habits: d.habits,
      habitLogs: d.habitLogs,
      journal: d.journal,
      today,
      tz,
    },
    month,
  )
  const f = r.finance

  function download() {
    const url = URL.createObjectURL(
      new Blob([reportToMarkdown(r, `ASCEND report: ${monthName(month)}`)], { type: 'text/markdown' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `ascend-report-${month}.md`
    a.click()
    URL.revokeObjectURL(url)
    toast('Report downloaded', { tone: 'success' })
  }

  const row = (label: string, value: string, tone = '') => (
    <div className="flex items-baseline justify-between border-b border-dashed border-line py-2.5">
      <dt className="label">{label}</dt>
      <dd className={`num font-semibold ${tone}`}>{value}</dd>
    </div>
  )

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <select
          className={`${inputClass} w-48!`}
          aria-label="Report month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {monthName(m)}
            </option>
          ))}
        </select>
        {r.partial ? (
          <span className="tag tag-signal">In progress · figures are incomplete</span>
        ) : (
          <span className="tag tag-green">Complete month</span>
        )}
        {f.estimated ? <span className="tag tag-mute">Net worth includes estimates</span> : null}
        <span className="flex-1" />
        <Button onClick={download}>
          <Download size={14} aria-hidden /> Download as Markdown
        </Button>
      </div>

      <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
        <section
          className="panel col-span-12 lg:col-span-6 [border-top-color:var(--c-fg)]"
          aria-label="Learning and missions"
        >
          <h2 className="label">Learning and missions</h2>
          <dl className="mt-2">
            {row('Study time', formatDuration(r.studySeconds))}
            {row(
              'Missions completed',
              `${r.missions.completed} of ${r.missions.scheduled}${r.missions.rate === null ? '' : ` (${Math.round(r.missions.rate * 100)}%)`}`,
            )}
            {row('Active days', `${r.consistency.activeDays} of ${r.consistency.days}`)}
          </dl>
          <h3 className="label mt-6">Personal development</h3>
          {r.habits.length === 0 ? (
            <p className="mt-2 text-muted">No habits tracked.</p>
          ) : (
            <dl className="mt-1">
              {r.habits.map((h) =>
                row(h.name, `${h.total} ${h.unit}${h.approxTarget ? ` · about ${h.approxTarget} targeted` : ''}`),
              )}
            </dl>
          )}
        </section>

        <section className="panel col-span-12 lg:col-span-6 [border-top-color:var(--c-fg)]" aria-label="Finance">
          <h2 className="label">Finance</h2>
          {!f.hasAccounts ? (
            <p className="mt-3 text-muted">No accounts recorded.</p>
          ) : (
            <dl className="mt-2">
              {row('Income', formatINR(f.income), 'text-green')}
              {row('Expenses', formatINR(f.expenses))}
              {row(
                'Saved',
                `${formatINR(f.saved)}${f.savingsRate === null ? '' : ` · ${Math.round(f.savingsRate * 100)}%`}`,
                f.saved < 0 ? 'text-accent-text' : '',
              )}
              {row('Moved to investments', formatINR(f.investmentContributions))}
              {row('Net worth', formatINR(f.netWorthEnd))}
              {f.netWorthChange !== null
                ? row(
                    'Change this month',
                    `${f.netWorthChange >= 0 ? '+' : ''}${formatINR(f.netWorthChange)}`,
                    f.netWorthChange < 0 ? 'text-accent-text' : 'text-green',
                  )
                : null}
            </dl>
          )}
        </section>

        <section className="panel col-span-12" aria-label="Journal">
          <h2 className="label">
            Journal · {r.journal.entries} {r.journal.entries === 1 ? 'entry' : 'entries'}
          </h2>
          {r.journal.highlights.length === 0 ? (
            <p className="mt-3 text-muted">
              Tag journal entries as achievements or lessons and they appear here as highlights.
            </p>
          ) : (
            <ul className="mt-2">
              {r.journal.highlights.map((h, i) => (
                <li key={i} className="border-b border-dashed border-line py-2.5">
                  {h}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
