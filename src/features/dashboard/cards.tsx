import { Link } from 'react-router'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { Check, Clock, Trash2 } from 'lucide-react'
import { DitherSpark } from '../../components/dither/DitherSpark'
import { Heatmap } from '../../components/dither/Heatmap'
import { Button, IconButton } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/Progress'
import { repos } from '../../database/repositories'
import type { Mission, StudySession } from '../../database/schema'
import { trash } from '../../lib/trash'
import {
  activityGrid,
  currentMilestone,
  dailySummary,
  formatDuration,
  openFromEarlier,
  sortForToday,
  studySecondsInWeek,
  weekCompletion,
  weeklyCompleted,
} from '../../services/calculations/dashboard'
import { formatINR, formatINRWhole } from '../../lib/money'
import { monthSummary, netWorth } from '../../services/calculations/finance'
import { habitWeekTotal } from '../../services/calculations/habits'
import { useUi } from '../../stores/ui'
import { useSetting } from '../../hooks/useSetting'
import { buildTips } from '../../lib/tips'
import type { useDashboardData } from './useDashboardData'

export type Data = NonNullable<ReturnType<typeof useDashboardData>>
interface Ctx {
  data: Data
  today: string
  tz: string
  weekStart: 0 | 1
}

const linkClass =
  'mono text-[9.5px] uppercase tracking-[0.08em] underline underline-offset-[3px] hover:text-accent-text'

export function DailyCard({ data, today, tz, weekStart }: Ctx) {
  const s = dailySummary(data.todays, today)
  const series = weeklyCompleted(data.allMissions, today, tz, weekStart, 12)
  const study = studySecondsInWeek(data.sessions, today, tz, weekStart)
  const goals = data.goals.filter((g) => g.status === 'active').length
  const earlier = openFromEarlier(data.allMissions, today)
  return (
    <div>
      <p className="hero-num">
        {s.completed}
        <span className="serif ml-1 text-[0.38em] text-muted">/{s.total}</span>
      </p>
      <p className="vh-meta mb-[18px]">
        {s.total === 0
          ? 'No missions planned for today'
          : `${s.percent}% of today’s plan · ${s.total - s.completed} still open`}
      </p>
      <DitherSpark series={series} label={`Missions completed per week over 12 weeks: ${series.join(', ')}`} />
      <p className="label mt-1.5 text-[8.5px]">Completed missions · 12 weeks</p>
      <div className="mt-5 grid grid-cols-3 gap-3.5 border-t border-line pt-4">
        <div>
          <span className="label mb-1 block text-[8.5px]">Study · this week</span>
          <span className="k-num">{formatDuration(study)}</span>
        </div>
        <div>
          <span className="label mb-1 block text-[8.5px]">Active goals</span>
          <span className="k-num">{goals}</span>
        </div>
        <div className={earlier > 0 ? 'text-accent-text' : ''}>
          <span className="label mb-1 block text-[8.5px]">Open from earlier</span>
          <span className="k-num">{earlier}</span>
          {earlier > 0 ? (
            <span className="mono mt-0.5 block text-[8.5px] uppercase tracking-[0.1em]">Reschedule or close</span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function CareerCard({ data, today }: Ctx) {
  const current = currentMilestone(data.quarters, data.milestones, today)
  const quarter = data.quarters.find((q) => q.deletedAt === null && q.startDate <= today && today <= q.endDate)
  if (!quarter)
    return (
      <EmptyState
        title="No roadmap yet"
        action={
          <Link className={linkClass} to="/career/roadmap">
            Create the roadmap
          </Link>
        }
      >
        The 12-quarter roadmap and its milestones appear here once created.
      </EmptyState>
    )
  const ms = data.milestones.filter((m) => m.quarterId === quarter.id && m.deletedAt === null)
  const done = ms.filter((m) => m.status === 'done').length
  const pct = ms.length ? Math.round((done / ms.length) * 100) : 0
  return (
    <div>
      <p className="serif mb-2.5 mt-3 text-[56px] leading-none num">
        {pct}
        <span className="k-unit">%</span>
      </p>
      <ProgressBar value={pct} label={`${quarter.title} milestones completed`} height={20} />
      <p className="vh-meta mt-2.5 flex flex-wrap gap-x-2.5">
        <span>
          {done} of {ms.length} milestones
        </span>
        <span>{quarter.title}</span>
      </p>
      <div className="mt-5 border-t border-dashed border-line2 pt-3.5">
        <p className="label">Next milestone</p>
        <p className="mt-2 text-[13px] font-semibold">
          {current ? current.milestone.title : ms.length ? 'All milestones are done' : 'No milestones yet'}
        </p>
        {current?.milestone.dueDate ? <p className="vh-meta mt-1">Due {current.milestone.dueDate}</p> : null}
      </div>
    </div>
  )
}

const HABIT_STYLES = [
  { tone: 'blue', pattern: 'diag' },
  { tone: 'green', pattern: 'dots' },
  { tone: 'magenta', pattern: 'cross' },
  { tone: 'teal', pattern: 'horiz' },
  { tone: 'amber', pattern: 'vert' },
] as const

export function HabitsCard({ data, today, weekStart }: Ctx) {
  if (data.habits.length === 0)
    return (
      <EmptyState
        title="No habits tracked"
        action={
          <Link className={linkClass} to="/missions/habits">
            Set up habits
          </Link>
        }
      >
        Fitness, reading, Japanese and guitar progress appears here once you log it.
      </EmptyState>
    )
  return (
    <ul className="mt-3.5 flex flex-col gap-2">
      {data.habits.map((h, i) => {
        const total = habitWeekTotal(data.habitLogs, h.id, today, weekStart)
        const style = HABIT_STYLES[i % HABIT_STYLES.length]!
        const pct = h.targetPerWeek ? Math.min(100, (total / h.targetPerWeek) * 100) : total > 0 ? 100 : 0
        return (
          <li key={h.id}>
            <Link
              to="/missions/habits"
              className="grid grid-cols-[96px_1fr_92px] items-center gap-3 px-1 py-1.5 hover:bg-elevated"
            >
              <span className="mono truncate text-[9.5px] uppercase tracking-[0.08em]">{h.name}</span>
              <ProgressBar
                value={pct}
                label={`${h.name} this week`}
                tone={style.tone}
                pattern={style.pattern}
                height={16}
              />
              <span className="mono text-right text-[11px]">
                {total}
                {h.targetPerWeek ? <span className="text-muted"> / {h.targetPerWeek}</span> : null}{' '}
                <span className="text-[9px] text-muted">{h.unit.slice(0, 3)}</span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function HeatCard({ data, today, tz, weekStart }: Ctx) {
  const cells = activityGrid(data.allMissions, data.sessions, today, tz, weekStart, 13)
  return (
    <div className="mt-3.5">
      <Heatmap cells={cells} today={today} weeks={13} />
      <p className="label mt-3 text-[8.5px]">Completed missions and study sessions per day</p>
    </div>
  )
}

function MissionRow({ mission }: { mission: Mission }) {
  const done = mission.status === 'completed'
  return (
    <li className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-3 border-b border-line px-1 py-3 last:border-b-0 hover:bg-elevated">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark "${mission.title}" as not done` : `Mark "${mission.title}" as done`}
        onClick={() => void repos.missions.setStatus(mission.id, done ? 'planned' : 'completed')}
        className={`grid size-4 place-items-center border border-fg ${done ? 'bg-fg text-bg' : 'hover:bg-elevated'}`}
      >
        {done ? <Check size={11} strokeWidth={3} aria-hidden /> : null}
      </button>
      <span className={`min-w-0 truncate text-[13px] font-semibold ${done ? 'text-muted line-through' : ''}`}>
        {mission.title}
      </span>
      <span className="flex gap-1.5">
        {mission.priority === 'high' ? <span className="tag tag-signal">High</span> : null}
      </span>
      <span className="mono text-[11px]">{mission.estimateMin ? `${mission.estimateMin}m` : ''}</span>
      <IconButton
        className="size-7 border-transparent text-muted hover:border-transparent hover:bg-elevated hover:text-accent-text"
        aria-label={`Move "${mission.title}" to Trash`}
        onClick={() => void trash(repos.missions, mission.id)}
      >
        <Trash2 size={13} aria-hidden />
      </IconButton>
    </li>
  )
}

export function PrioritiesCard({ data }: Ctx) {
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const list = sortForToday(data.todays.filter((m) => m.status !== 'skipped' && m.status !== 'rescheduled'))
  if (list.length === 0)
    return (
      <EmptyState
        title="Nothing planned for today"
        action={
          <Button variant="primary" onClick={openQuickAdd}>
            Add your first mission
          </Button>
        }
      >
        Add a mission and it appears here, with today’s progress updating as you complete it.
      </EmptyState>
    )
  return (
    <ul className="mt-2 flex flex-col">
      {list.map((m) => (
        <MissionRow key={m.id} mission={m} />
      ))}
    </ul>
  )
}

export function FinanceCard({ data, today }: Ctx) {
  const accounts = data.ledger.accounts.filter((a) => a.deletedAt === null)
  if (accounts.length === 0)
    return (
      <EmptyState
        title="No finance data yet"
        action={
          <Link className={linkClass} to="/finance/accounts">
            Add an account
          </Link>
        }
      >
        Net worth, income and savings appear here once you record them. Figures only ever come from entries you make.
      </EmptyState>
    )
  const nw = netWorth(data.ledger)
  const ms = monthSummary(data.ledger, today.slice(0, 7))
  return (
    <div>
      <p className="serif num mb-1 mt-3 text-[48px] leading-none">{formatINRWhole(nw.netWorth)}</p>
      <p className="vh-meta flex flex-wrap items-center gap-2">
        Net worth {nw.estimated ? <span className="tag tag-signal">Includes estimates</span> : null}
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3.5">
        <div>
          <dt className="label text-[8.5px]">Income · month</dt>
          <dd className="num font-semibold text-green">{formatINR(ms.income)}</dd>
        </div>
        <div>
          <dt className="label text-[8.5px]">Expenses</dt>
          <dd className="num font-semibold">{formatINR(ms.expenses)}</dd>
        </div>
        <div>
          <dt className="label text-[8.5px]">Saved</dt>
          <dd className={`num font-semibold ${ms.saved < 0 ? 'text-accent-text' : ''}`}>{formatINR(ms.saved)}</dd>
        </div>
      </dl>
      <p className="mono mt-3 text-[9px] uppercase tracking-[0.06em] text-muted">
        {ms.savingsRate === null
          ? 'No income recorded this month'
          : `Savings rate ${Math.round(ms.savingsRate * 100)}%`}{' '}
        · {formatINR(ms.investmentContributions)} moved to investments
      </p>
    </div>
  )
}

interface ActivityItem {
  at: string
  text: string
  kind: 'mission' | 'study'
}

function activityItems(missions: Mission[], sessions: StudySession[]): ActivityItem[] {
  const done = missions
    .filter((m) => m.status === 'completed' && m.completedAt)
    .map((m) => ({ at: m.completedAt!, text: `Completed “${m.title}”`, kind: 'mission' as const }))
  const study = sessions.map((s) => ({
    at: s.startTime,
    text: `Studied for ${formatDuration(s.durationSec)}`,
    kind: 'study' as const,
  }))
  return [...done, ...study].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
}

export function TipsCard({ data, today, weekStart }: Ctx) {
  const [lastBackupAt] = useSetting<string | null>('lastBackupAt', null)
  const s = dailySummary(data.todays, today)
  const wk = weekCompletion(data.allMissions, today, weekStart)
  const habitsMet = data.habits.filter((h) => {
    const total = habitWeekTotal(data.habitLogs, h.id, today, weekStart)
    return h.targetPerWeek ? total >= h.targetPerWeek : total > 0
  }).length
  const tips = buildTips({
    todayTotal: s.total,
    earlierOpen: openFromEarlier(data.allMissions, today),
    weekDone: wk.done,
    weekTotal: wk.total,
    activeGoals: data.goals.filter((g) => g.status === 'active').length,
    habitsMet,
    habitsTotal: data.habits.length,
    accounts: data.ledger.accounts.filter((a) => a.deletedAt === null).length,
    lastBackupAt,
  })
  if (tips.length === 0) return <EmptyState title="All clear">Nothing needs attention right now.</EmptyState>
  return (
    <ul className="mt-2 flex flex-col">
      {tips.map((t) => (
        <li
          key={t.id}
          className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-dashed border-line px-1 py-3 last:border-b-0"
        >
          <span className="min-w-0 flex-1 text-[13px]">{t.text}</span>
          <Link to={t.to} className={linkClass}>
            {t.link}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function ActivityCard({ data }: Ctx) {
  const items = activityItems(data.allMissions, data.sessions)
  if (items.length === 0)
    return <EmptyState title="No activity yet">Completed missions and study sessions will be listed here.</EmptyState>
  return (
    <ul className="mt-2">
      {items.map((i) => (
        <li
          key={i.at + i.text}
          className="flex items-center gap-2.5 border-b border-dashed border-line px-1 py-2.5 last:border-b-0"
        >
          <span className="grid size-[26px] shrink-0 place-items-center border border-line">
            {i.kind === 'mission' ? <Check size={12} aria-hidden /> : <Clock size={12} aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px]">{i.text}</span>
            <span className="label mt-0.5 block text-[8.5px] tracking-[0.08em]">
              {formatDistanceToNow(parseISO(i.at), { addSuffix: true })}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
