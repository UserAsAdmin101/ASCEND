import { Link, useOutletContext } from 'react-router'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { EmptyState } from '../../components/ui/EmptyState'
import type { Pattern, Tone } from '../../components/ui/Progress'
import { habitTotalsByBucket, missionRate, missionRateByBucket } from '../../services/calculations/analytics'
import type { AnalyticsCtx } from './AnalyticsLayout'
import { useAnalyticsData } from './useAnalyticsData'

const STYLES: { tone: Tone; pattern: Pattern }[] = [
  { tone: 'blue', pattern: 'diag' },
  { tone: 'green', pattern: 'dots' },
  { tone: 'magenta', pattern: 'cross' },
  { tone: 'teal', pattern: 'horiz' },
  { tone: 'amber', pattern: 'vert' },
]

export function HabitsAnalytics() {
  const { buckets, today, granularity } = useOutletContext<AnalyticsCtx>()
  const d = useAnalyticsData()
  if (!d) return null
  const habits = d.habits.filter((h) => h.deletedAt === null)
  const rates = missionRateByBucket(d.missions, buckets, today)
  const overall = missionRate(d.missions, buckets[0]!.start, buckets[buckets.length - 1]!.end, today)

  return (
    <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
      <section
        className="panel col-span-12 lg:col-span-7 [border-top-color:var(--c-fg)]"
        aria-label="Mission completion"
      >
        <h2 className="label">Mission completion</h2>
        <p className="serif num mt-3 text-[56px] leading-none">
          {overall.rate === null ? '—' : Math.round(overall.rate * 100)}
          {overall.rate === null ? null : <span className="k-unit">%</span>}
        </p>
        <p className="vh-meta mb-4 mt-1">
          {overall.completed} of {overall.scheduled} planned missions · skipped and rescheduled are not counted
        </p>
        <ColumnChart
          buckets={buckets}
          series={[
            {
              name: 'Completed %',
              values: rates.map((r) => (r === null ? null : Math.round(r * 100))),
              tone: 'accent',
              pattern: 'diag',
            },
          ]}
          format={(n) => `${n}%`}
          label="Share of planned missions completed per period"
          height={120}
        />
      </section>

      {habits.length === 0 ? (
        <section className="panel col-span-12 lg:col-span-5 [border-top-color:var(--c-fg)]">
          <EmptyState
            title="No habits tracked"
            action={
              <Link
                className="mono text-[10px] uppercase tracking-[0.08em] underline underline-offset-[3px]"
                to="/missions/habits"
              >
                Set up habits
              </Link>
            }
          >
            Fitness, reading, Japanese and guitar charts appear once you log them.
          </EmptyState>
        </section>
      ) : null}

      {habits.map((h, i) => {
        const totals = habitTotalsByBucket(d.habitLogs, h.id, buckets)
        const sum = totals.reduce((a, b) => a + b, 0)
        const style = STYLES[i % STYLES.length]!
        return (
          <section key={h.id} className="panel col-span-12 lg:col-span-6" aria-label={h.name}>
            <h2 className="label">
              {h.name} · {h.unit}
            </h2>
            <p className="vh-meta mb-3 mt-2">
              {sum} {h.unit} in this window · average {Math.round((sum / buckets.length) * 10) / 10} per period
              {granularity === 'week' && h.targetPerWeek ? ` · target ${h.targetPerWeek} a week` : ''}
            </p>
            <ColumnChart
              buckets={buckets}
              series={[{ name: h.name, values: totals, ...style }]}
              format={(n) => String(Math.round(n * 10) / 10)}
              label={`${h.name} ${h.unit} per period`}
              height={110}
            />
          </section>
        )
      })}
    </div>
  )
}
