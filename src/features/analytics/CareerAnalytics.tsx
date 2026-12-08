import { useOutletContext } from 'react-router'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { HBarList } from '../../components/charts/HBarList'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { consistency, studySecondsByBucket, studySecondsBySkill } from '../../services/calculations/analytics'
import { formatDuration } from '../../services/calculations/dashboard'
import { practiceHours } from '../../services/calculations/career'
import type { AnalyticsCtx } from './AnalyticsLayout'
import { useAnalyticsData } from './useAnalyticsData'

const hours = (sec: number) => Math.round((sec / 3600) * 10) / 10

export function CareerAnalytics() {
  const { buckets, today, tz } = useOutletContext<AnalyticsCtx>()
  const d = useAnalyticsData()
  if (!d) return null
  const start = buckets[0]!.start
  const end = buckets[buckets.length - 1]!.end
  const secs = studySecondsByBucket(d.sessions, buckets, tz)
  const total = secs.reduce((a, b) => a + b, 0)
  const skillName = new Map(d.skills.map((s) => [s.id, s.name]))
  const bySkill = studySecondsBySkill(d.sessions, start, end, tz)
  const cons = consistency(d.missions, d.sessions, d.habitLogs, start, end, today, tz)
  const consSeries = buckets.map((b) => {
    const c = consistency(d.missions, d.sessions, d.habitLogs, b.start, b.end, today, tz)
    return c.days ? Math.round(c.rate * 100) : null
  })
  const skills = d.skills.filter((s) => s.deletedAt === null)
  const milestones = d.milestones.filter((m) => m.deletedAt === null)
  const projects = d.projects.filter((p) => p.deletedAt === null)
  const resources = d.resources.filter((r) => r.deletedAt === null)
  const evidence = (id: string) =>
    d.assessments.filter((a) => a.skillId === id && a.deletedAt === null && a.evidence.trim()).length

  const kpi = (label: string, done: number, all: number) => (
    <div>
      <span className="label mb-1 block text-[8.5px]">{label}</span>
      <span className="k-num">
        {done}
        <span className="k-unit">/{all}</span>
      </span>
      <div className="mt-2">
        <ProgressBar value={all ? (done / all) * 100 : 0} label={`${label}: ${done} of ${all}`} height={12} />
      </div>
    </div>
  )

  return (
    <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
      <section className="panel col-span-12 lg:col-span-7 [border-top-color:var(--c-fg)]" aria-label="Practice hours">
        <h2 className="label">Practice hours · {formatDuration(total)} in this window</h2>
        <div className="mt-4">
          <ColumnChart
            buckets={buckets}
            series={[{ name: 'Hours', values: secs.map(hours), tone: 'blue', pattern: 'diag' }]}
            format={(n) => `${n}h`}
            label="Practice hours per period"
          />
        </div>
        {total === 0 ? (
          <p className="mt-3 text-[12.5px] text-muted">
            No study sessions recorded in this window. Finish a mission with time logged, or use the timer.
          </p>
        ) : null}
      </section>
      <section
        className="panel col-span-12 lg:col-span-5 [border-top-color:var(--c-fg)]"
        aria-label="Learning consistency"
      >
        <h2 className="label">Learning consistency</h2>
        <p className="serif num mt-3 text-[64px] leading-none">
          {cons.days ? Math.round(cons.rate * 100) : 0}
          <span className="k-unit">%</span>
        </p>
        <p className="vh-meta mb-4 mt-1">
          {cons.activeDays} active days of {cons.days} so far
        </p>
        <ColumnChart
          buckets={buckets}
          series={[{ name: 'Active days %', values: consSeries, tone: 'green', pattern: 'dots' }]}
          format={(n) => `${n}%`}
          label="Share of days with activity per period"
          height={90}
        />
        <p className="label mt-3 text-[8.5px]">A day counts if you completed a mission, studied or logged a habit</p>
      </section>

      <section className="panel col-span-12 lg:col-span-5" aria-label="Practice by subject">
        <h2 className="label">Practice by subject · this window</h2>
        {bySkill.length === 0 ? (
          <p className="mt-3 text-muted">Nothing to show yet.</p>
        ) : (
          <HBarList
            label="Practice time by skill"
            rows={bySkill.map((r) => ({
              label: r.skillId ? (skillName.get(r.skillId) ?? 'Deleted skill') : 'No skill linked',
              value: r.seconds,
              display: formatDuration(r.seconds),
            }))}
          />
        )}
      </section>
      <section className="panel col-span-12 lg:col-span-7" aria-label="Skill progression">
        <h2 className="label">Skill progression · level out of 6</h2>
        {skills.length === 0 ? (
          <EmptyState title="No skills yet">Add skills in Career to track their levels here.</EmptyState>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {skills.map((s) => (
              <li key={s.id} className="grid grid-cols-[130px_1fr_150px] items-center gap-3">
                <span className="mono truncate text-[9.5px] uppercase tracking-[0.06em]">{s.name}</span>
                <ProgressBar
                  value={(s.currentLevel / 6) * 100}
                  label={`${s.name}: level ${s.currentLevel} of 6, target ${s.targetLevel}`}
                  tone={s.currentLevel >= s.targetLevel ? 'green' : 'accent'}
                  height={14}
                />
                <span className="mono text-right text-[10px] text-muted">
                  L{s.currentLevel} → L{s.targetLevel} · {practiceHours(s.id, d.sessions)}h · {evidence(s.id)} evid.
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel col-span-12" aria-label="Completion">
        <h2 className="label">Milestones, projects and resources · all time</h2>
        <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-3">
          {kpi('Milestones done', milestones.filter((m) => m.status === 'done').length, milestones.length)}
          {kpi('Projects completed', projects.filter((p) => p.status === 'completed').length, projects.length)}
          {kpi('Resources completed', resources.filter((r) => r.status === 'completed').length, resources.length)}
        </div>
        <p className="label mt-3 text-[8.5px]">
          Completion dates are not recorded for these, so they show totals rather than change over time
        </p>
      </section>
    </div>
  )
}
