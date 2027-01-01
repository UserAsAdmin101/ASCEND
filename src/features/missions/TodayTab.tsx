import { NextActionHeading } from '../../components/ui/NextActionHeading'
import { readTraining } from '../../services/trainingSessions'
import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Check, Pause, Play, SkipForward, Square, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import { db } from '../../database/db'
import { sumXp } from '../../services/xpLedger'
import { lessonPracticeUrl } from '../../services/coursePractice'
import type { LifeDomain, Mission, Priority } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { useLocalDay } from '../../hooks/useLocalDay'
import { useTimer } from '../../hooks/useTimer'
import { formatLongDate, hhmmIn } from '../../lib/dates'
import { DEFAULT_ESTIMATE_MIN, formatClock } from '../../services/calculations/missions'
import { sortForToday } from '../../services/calculations/dashboard'
import { rescheduleMission, skipMission } from '../../services/missionActions'
import { DOMAIN_LABEL } from '../../services/onboarding'
import {
  DAILY_TIME_BUDGET_KEY,
  DEFAULT_MISSION_SIZE,
  DEFAULT_PLANNING_STYLE,
  ENERGY_LEVELS,
  NO_AREAS,
  NO_CHECKIN,
  NO_RANGE,
  PLANNING_STYLES,
  cleanDailyTimeBudget,
  clearDailyTimeBudget,
  clearEnergyCheckIn,
  dailyTimeBudgetForDate,
  energyForDate,
  isQuietTime,
  plannedMinutesNow,
  priorityGoalIds,
  saveDailyTimeBudget,
  saveEnergyCheckIn,
  type DailyTimeBudget,
  type EnergyCheckIn,
  type MissionSize,
  type PlanningStyle,
  type TimeRange,
} from '../../services/planning'
import {
  acceptPlanMission,
  buildAdaptiveDailyPlan,
  confirmDailyPlan,
  missionEstimate,
  planAcceptedIds,
  reopenDailyPlan,
} from '../../services/dailyPlan'
import { useUi } from '../../stores/ui'
import { FinishDialog, RescheduleDialog } from './dialogs'
import { LogCompletedActivityDialog } from './LogCompletedActivityDialog'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { trash } from '../../lib/trash'
import { adviseNextAction } from '../../services/planCoach'
import { PlanCoachCard } from './PlanCoachCard'

const TIMES = [20, 45, 90, 120]

interface BudgetEdit {
  date: string
  choice: DailyTimeBudget | null
  status: 'saving' | 'saved' | 'failed'
}

export function TodayTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [preferred] = useSetting<number[]>('preferredDurations', [])
  const [style] = useSetting<PlanningStyle>('planningStyle', DEFAULT_PLANNING_STYLE)
  const [missionSize] = useSetting<MissionSize>('missionSize', DEFAULT_MISSION_SIZE)
  const [workingHours] = useSetting<TimeRange | null>('workingHours', NO_RANGE)
  const [quietHours] = useSetting<TimeRange | null>('quietHours', NO_RANGE)
  const [priorityAreas] = useSetting<LifeDomain[]>('priorityAreas', NO_AREAS)
  const [checkIn] = useSetting<EnergyCheckIn | null>('energyCheckIn', NO_CHECKIN)
  // Wait for both persisted planning values before making any new recommendations.
  const planSettings = useLiveQuery(() => db.settings.bulkGet(['dailyPlan', DAILY_TIME_BUDGET_KEY]), [])
  const today = useLocalDay(tz)
  const nowTime = hhmmIn(tz)
  const energy = energyForDate(checkIn, today)
  const quiet = isQuietTime(nowTime, quietHours)
  const missions = useLiveQuery(() => repos.missions.forDate(today), [today])
  const earlier = useLiveQuery(() => repos.missions.openBefore(today), [today])
  const xpEvents = useLiveQuery(() => repos.xpEvents.table.where('sourceType').equals('mission').toArray(), [])
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const categories = useLiveQuery(async () => (await repos.categories.list()).filter((c) => c.type === 'mission'), [])
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const t = useTimer()
  const trainingSession = useLiveQuery(readTraining, [])
  const [budgetEdit, setBudgetEdit] = useState<BudgetEdit | null>(null)
  const [coachDate, setCoachDate] = useState<string | null>(null)
  const [logging, setLogging] = useState(false)
  const [activityMessage, setActivityMessage] = useState('')
  const [finishing, setFinishing] = useState<Mission | null>(null)
  const [rescheduling, setRescheduling] = useState<Mission | null>(null)
  const [carryoverResult, setCarryoverResult] = useState('')
  const [carryoverBusy, setCarryoverBusy] = useState<string | null>(null)
  const [editingPlan, setEditingPlan] = useState<Mission | null>(null)
  const [planTitle, setPlanTitle] = useState('')
  const [planEstimate, setPlanEstimate] = useState('')
  const [planPriority, setPlanPriority] = useState<Priority>('medium')

  if (!missions || !planSettings) return null
  const savedPlan = planSettings[0]?.value
  const savedBudget = dailyTimeBudgetForDate(planSettings[1]?.value, today)
  const edit = budgetEdit?.date === today ? budgetEdit : null
  const matchesSaved = edit?.choice?.minutes === savedBudget?.minutes && edit?.choice?.kind === savedBudget?.kind
  // Keep the input responsive while IndexedDB saves, then hand control back to the observed setting.
  // Ignore an old day's draft even when this page remains mounted overnight.
  if (edit?.status === 'saved' && matchesSaved) setBudgetEdit(null)
  const budgetSaving = edit?.status === 'saving' || (edit?.status === 'saved' && !matchesSaved)
  const budgetChoice = edit && edit.status !== 'failed' ? edit.choice : savedBudget
  const defaultAvailable = plannedMinutesNow({ missionSize, workingHours }, nowTime, preferred)
  const available = budgetChoice?.minutes ?? defaultAvailable
  const custom = budgetChoice?.kind === 'custom' ? String(budgetChoice.minutes) : ''
  const times = [
    ...new Set([
      ...preferred,
      defaultAvailable,
      ...TIMES,
      ...(budgetChoice?.kind === 'preset' ? [budgetChoice.minutes] : []),
    ]),
  ].sort((a, b) => a - b)
  const styleInfo = PLANNING_STYLES.find((s) => s.id === style) ?? PLANNING_STYLES[0]!
  const context = [
    `Style: ${styleInfo.label}`,
    energy ? `Energy: ${ENERGY_LEVELS.find((e) => e.id === energy)?.label ?? energy}` : null,
    quiet && quietHours ? `Quiet hours now (${quietHours.start}–${quietHours.end})` : null,
    workingHours ? `Work/study hours: ${workingHours.start}–${workingHours.end}` : null,
    priorityAreas.length > 0 ? `Priority areas: ${priorityAreas.map((a) => DOMAIN_LABEL[a]).join(', ')}` : null,
  ].filter(Boolean)

  const acceptedIds = planAcceptedIds(savedPlan, today)
  const planOptions = { style, energy, quiet, priorityGoalIds: priorityGoalIds(goals ?? [], priorityAreas) }
  const plan = buildAdaptiveDailyPlan({
    missions,
    availableMin: available,
    accepted: acceptedIds,
    options: planOptions,
  })
  const coachAdvice = adviseNextAction({
    plan,
    options: planOptions,
    goals,
    timer: t.timer ? { missionId: t.timer.missionId, running: t.running } : null,
  })
  const suggestedIds = new Set(plan.proposed.map((m) => m.id))
  const open = sortForToday(missions.filter((m) => m.status === 'planned' || m.status === 'in_progress'))
  const done = missions.filter((m) => m.status === 'completed')
  const completedXp = new Map(
    done.map((m) => [m.id, sumXp((xpEvents ?? []).filter((event) => event.sourceId === (m.xpSourceId ?? m.id)))]),
  )
  const timerMission = t.timer ? missions.find((m) => m.id === t.timer!.missionId) : undefined

  async function chooseBudget(choice: DailyTimeBudget | null) {
    if (choice && !cleanDailyTimeBudget(choice)) return
    const request: BudgetEdit = { date: today, choice, status: 'saving' }
    setBudgetEdit(request)
    try {
      if (choice) await saveDailyTimeBudget(choice)
      else await clearDailyTimeBudget(today)
      setBudgetEdit((current) => (current === request ? { ...request, status: 'saved' } : current))
    } catch {
      setBudgetEdit((current) => (current === request ? { ...request, status: 'failed' } : current))
    }
  }

  async function resolveEarlier(mission: Mission, action: 'move' | 'close') {
    setCarryoverBusy(mission.id)
    setCarryoverResult('')
    try {
      if (action === 'move') await rescheduleMission(mission, today)
      else await skipMission(mission)
      setCarryoverResult(
        action === 'move' ? `Moved ${mission.title} to today.` : `Closed ${mission.title} without completing it.`,
      )
    } catch {
      setCarryoverResult('That change could not be saved. Try again.')
    } finally {
      setCarryoverBusy(null)
    }
  }

  function row(m: Mission) {
    const isTimer = t.timer?.missionId === m.id
    return (
      <li key={m.id} className="py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-48 flex-1">
            <p className="font-medium">
              <Link
                to={`/missions/mission/${m.id}`}
                className="hover:text-accent-text hover:underline hover:underline-offset-2"
              >
                {m.title}
              </Link>
              {acceptedIds.includes(m.id) && m.status === 'planned' ? (
                <span className="ml-2 rounded-md bg-elevated px-1.5 py-0.5 text-xs text-accent-text">Committed</span>
              ) : suggestedIds.has(m.id) ? (
                <span className="ml-2 rounded-md bg-elevated px-1.5 py-0.5 text-xs text-accent-text">Suggested</span>
              ) : null}
            </p>
            <p className="num text-xs text-muted">
              {m.estimateMin ?? DEFAULT_ESTIMATE_MIN} min{m.estimateMin ? '' : ' (assumed)'}
              {m.actualMin ? ` · ${m.actualMin} min spent` : ''}
            </p>
            <GoalWhy goalId={m.strategicGoalId} goals={goals} />
            {m.courseLessonId ? (
              <Link to={lessonPracticeUrl(m.courseLessonId)} className="text-xs text-accent-text underline">
                Open practice lesson
              </Link>
            ) : null}
          </div>
          <select
            aria-label={`Priority for ${m.title}`}
            className={`${inputClass} w-28!`}
            value={m.priority}
            onChange={(e) => void repos.missions.update(m.id, { priority: e.target.value as Priority })}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <div className="flex items-center gap-1">
            {isTimer ? (
              t.running ? (
                <Button onClick={() => void t.pause()}>
                  <Pause size={15} aria-hidden /> Pause
                </Button>
              ) : (
                <Button onClick={() => void t.resume()}>
                  <Play size={15} aria-hidden /> Resume
                </Button>
              )
            ) : (
              <Button
                disabled={t.timer !== null}
                title={t.timer ? 'Finish or discard the running timer first' : undefined}
                onClick={async () => {
                  await repos.missions.update(m.id, { status: 'in_progress' })
                  await t.start(m.id)
                }}
              >
                <Play size={15} aria-hidden /> Start
              </Button>
            )}
            <Button variant="primary" onClick={() => setFinishing(m)}>
              <Check size={15} aria-hidden /> Finish
            </Button>
            <Button
              variant="ghost"
              className="size-9! px-0!"
              aria-label={`Skip ${m.title}`}
              onClick={() => void skipMission(m)}
            >
              <SkipForward size={15} />
            </Button>
            <Button
              variant="ghost"
              className="size-9! px-0!"
              aria-label={`Reschedule ${m.title}`}
              onClick={() => setRescheduling(m)}
            >
              <CalendarClock size={15} />
            </Button>
            <Button
              variant="ghost"
              className="size-9! px-0!"
              aria-label={`Move ${m.title} to Trash`}
              onClick={() => void trash(repos.missions, m.id)}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </div>
      </li>
    )
  }

  return (
    <div className="space-y-4">
      {trainingSession?.active && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <NextActionHeading label="In progress · Training" title={trainingSession.active.routine.name} />
          <Link
            to="/training"
            className="inline-flex min-h-11 items-center border border-fg px-3 text-sm font-semibold hover:bg-elevated"
          >
            Resume workout
          </Link>
        </Card>
      )}
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="label">Already did something?</h2>
          <p className="mt-1 text-sm text-muted">Log it as done, even if it was never on your plan.</p>
        </div>
        <Button
          onClick={() => {
            setActivityMessage('')
            setLogging(true)
          }}
        >
          Log completed activity
        </Button>
      </Card>
      {activityMessage ? (
        <p role="status" className="text-sm text-muted">
          {activityMessage}
        </p>
      ) : null}
      {carryoverResult ? (
        <p role="status" className="text-sm text-muted">
          {carryoverResult}
        </p>
      ) : null}
      {earlier?.length ? (
        <Card id="earlier-missions" aria-labelledby="earlier-missions-title">
          <h2 id="earlier-missions-title" className="label mb-2">
            Open from earlier ({earlier.length})
          </h2>
          <p className="mb-2 text-sm text-muted">These missions stay open until you choose what to do with them.</p>
          <ul className="divide-y divide-line">
            {earlier.map((mission) => (
              <li key={mission.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-44 flex-1">
                  <Link
                    to={`/missions/mission/${mission.id}`}
                    className="font-medium hover:text-accent-text hover:underline"
                  >
                    {mission.title}
                  </Link>
                  <p className="text-xs text-muted">{formatLongDate(mission.scheduledDate)}</p>
                  <GoalWhy goalId={mission.strategicGoalId} goals={goals} />
                </div>
                <Button disabled={carryoverBusy !== null} onClick={() => void resolveEarlier(mission, 'move')}>
                  Move to today
                </Button>
                <Button disabled={carryoverBusy !== null} onClick={() => setRescheduling(mission)}>
                  Pick a date
                </Button>
                <Button
                  variant="ghost"
                  disabled={carryoverBusy !== null}
                  onClick={() => void resolveEarlier(mission, 'close')}
                >
                  Close
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card>
        <CardHeader title="Plan your session" />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Available time">
          <span className="text-muted">I have</span>
          {times.map((x) => (
            <button
              key={x}
              type="button"
              className={`chip-toggle ${!custom && available === x ? 'on' : ''}`}
              aria-pressed={!custom && available === x}
              onClick={() => void chooseBudget({ date: today, minutes: x, kind: 'preset' })}
            >
              {x === 120 ? '2 hours' : `${x} min`}
            </button>
          ))}
          <input
            className={`${inputClass} w-28!`}
            inputMode="numeric"
            aria-label="Custom minutes"
            placeholder="Custom min"
            value={custom}
            onChange={(e) => {
              const value = e.target.value
              if (value === '') void chooseBudget(null)
              else if (/^\d{1,4}$/.test(value))
                void chooseBudget({ date: today, minutes: Number(value), kind: 'custom' })
            }}
          />
          <Button variant="ghost" disabled={!budgetChoice} onClick={() => void chooseBudget(null)}>
            Use default
          </Button>
        </div>
        <p role="status" className={`mt-2 text-xs ${edit?.status === 'failed' ? 'text-warning' : 'text-muted'}`}>
          {edit?.status === 'failed'
            ? 'Time budget could not be saved. Your previous choice is kept; try again.'
            : budgetSaving
              ? 'Saving time budget…'
              : budgetChoice
                ? 'Time budget saved for today.'
                : `Using your planning default (${defaultAvailable} min).`}
        </p>
        <p className="mt-2 text-xs text-muted">
          This is your total time budget for unfinished work, including missions already accepted or in progress.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Energy today">
          <span className="text-muted">Energy today</span>
          {ENERGY_LEVELS.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`chip-toggle ${energy === e.id ? 'on' : ''}`}
              aria-pressed={energy === e.id}
              onClick={() => void saveEnergyCheckIn(e.id, today)}
            >
              {e.label}
            </button>
          ))}
          {energy ? (
            <Button variant="ghost" onClick={() => void clearEnergyCheckIn()}>
              Skip check-in
            </Button>
          ) : null}
          <span className="text-xs text-muted">Optional. Used for today's suggestions only.</span>
        </div>
        <p className="mt-3 text-muted" role="status">
          {open.length === 0
            ? 'Nothing open to suggest.'
            : plan.proposed.length > 0
              ? `Suggested: ${plan.proposed.map((m) => m.title).join(', ')} (${plan.proposedMin} min).`
              : plan.noFit
                ? 'No additional mission fits the remaining time.'
                : 'All open work is already committed.'}
        </p>
        <p className="mt-1 text-xs text-muted">{context.join(' · ')}</p>
      </Card>

      <PlanCoachCard
        advice={coachAdvice}
        expanded={coachDate === today}
        onToggle={() => setCoachDate(coachDate === today ? null : today)}
      />

      <Card>
        <CardHeader
          title="Daily plan"
          action={
            plan.proposed.length > 0 ? (
              <Button
                variant="primary"
                disabled={budgetSaving}
                onClick={() =>
                  void confirmDailyPlan(
                    today,
                    plan.proposed.map((m) => m.id),
                  )
                }
              >
                <Check size={15} aria-hidden /> Confirm plan
              </Button>
            ) : plan.confirmed ? (
              <Button variant="ghost" onClick={() => void reopenDailyPlan()}>
                Reopen plan
              </Button>
            ) : null
          }
        />
        <p className="text-muted" role="status">
          Committed: {plan.committed.length} {plan.committed.length === 1 ? 'mission' : 'missions'} ·{' '}
          {plan.committedMin} min. Suggested: {plan.proposed.length}{' '}
          {plan.proposed.length === 1 ? 'mission' : 'missions'} · {plan.proposedMin} min. Estimated total workload:{' '}
          {plan.totalMin} min
          {plan.completedCount > 0 ? ` · ${plan.completedCount} completed today` : ''}.
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-y border-line py-3 sm:grid-cols-3" aria-label="Time budget">
          <div>
            <dt className="text-xs text-muted">Time budget</dt>
            <dd className="num font-medium">{plan.budgetMin} min</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">After commitments</dt>
            <dd className="num font-medium">{plan.remainingMin} min</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Unallocated after suggestions</dt>
            <dd className="num font-medium">{plan.unusedMin} min</dd>
          </div>
        </dl>
        {plan.overBudgetMin > 0 ? (
          <p role="alert" className="mt-3 text-sm text-warning">
            Committed work exceeds your time budget by {plan.overBudgetMin} min. Your commitments are kept; no new
            missions are suggested until more time is available.
          </p>
        ) : plan.noFit ? (
          <p className="mt-3 text-sm text-muted">
            No additional mission fits the remaining time. You can increase your time budget or adjust a mission.
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted">
          Committed work is in progress or already accepted. Suggested work is not in the plan until you accept it. You
          can still choose what to do from the To do list.
        </p>

        {plan.proposed.length > 0 ? (
          <section className="mt-4" aria-label="Suggested for today's plan">
            <h3 className="label mb-1">Suggested · waiting for your decision</h3>
            <ul className="divide-y divide-line">
              {plan.proposed.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/missions/mission/${m.id}`}
                      className="font-medium hover:text-accent-text hover:underline hover:underline-offset-2"
                    >
                      {m.title}
                    </Link>
                    <p className="num text-xs text-muted">
                      {missionEstimate(m)} min{m.estimateMin ? '' : ' (assumed)'}
                    </p>
                  </div>
                  <Button disabled={budgetSaving} onClick={() => void acceptPlanMission(today, m.id)}>
                    <Check size={15} aria-hidden /> Accept
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPlanTitle(m.title)
                      setPlanEstimate(m.estimateMin === null ? '' : String(m.estimateMin))
                      setPlanPriority(m.priority)
                      setEditingPlan(m)
                    }}
                  >
                    Edit
                  </Button>
                  <Button variant="ghost" onClick={() => void skipMission(m)}>
                    <SkipForward size={15} aria-hidden /> Skip
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {plan.committed.length > 0 ? (
          <section className="mt-4" aria-label="Committed work">
            <h3 className="label mb-1">Committed work</h3>
            <ul className="divide-y divide-line">
              {plan.committed.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <Link
                    to={`/missions/mission/${m.id}`}
                    className="min-w-0 flex-1 font-medium hover:text-accent-text hover:underline hover:underline-offset-2"
                  >
                    {m.title}
                  </Link>
                  <span className="num text-xs text-muted">{missionEstimate(m)} min</span>
                  <span className="rounded-md bg-elevated px-1.5 py-0.5 text-xs text-accent-text">
                    {m.status === 'in_progress' ? 'In progress' : 'Committed'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {plan.confirmed ? (
          <p className="mt-3 text-sm text-accent-text">
            Plan confirmed for today: {plan.committed.length} {plan.committed.length === 1 ? 'mission' : 'missions'},{' '}
            {plan.totalMin} min estimated.
          </p>
        ) : open.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing open to plan today.</p>
        ) : null}
      </Card>

      {t.timer ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 border-accent-text">
          <div>
            <p className="text-xs text-muted">{t.running ? 'Timer running' : 'Timer paused'}</p>
            <p className="font-medium">{timerMission?.title ?? 'Mission not scheduled today'}</p>
          </div>
          <p className="serif num text-[48px] leading-none" aria-live="off">
            {formatClock(t.seconds)}
          </p>
          <div className="flex gap-2">
            {timerMission ? (
              <Button variant="primary" onClick={() => setFinishing(timerMission)}>
                <Square size={14} aria-hidden /> Finish
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => void t.discard()}>
              Discard timer
            </Button>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title={`To do (${open.length})`} action={<Button onClick={openQuickAdd}>Add mission</Button>} />
        {open.length === 0 ? (
          <EmptyState title="Nothing left to do today">Add a mission, or enjoy the day.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">{open.map(row)}</ul>
        )}
      </Card>

      {done.length ? (
        <Card>
          <CardHeader title={`Completed today (${done.length})`} />
          <ul className="divide-y divide-line">
            {done.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <Link to={`/missions/mission/${m.id}`} className="text-muted line-through hover:text-accent-text">
                    {m.title}
                  </Link>
                  {m.categoryId ? (
                    <p className="text-xs text-muted">
                      {categories?.find((category) => category.id === m.categoryId)?.name}
                    </p>
                  ) : null}
                </div>
                <span className="num text-xs text-muted">{m.actualMin ? `${m.actualMin} min` : ''}</span>
                {(completedXp.get(m.id) ?? 0) > 0 ? (
                  <span className="ascend-xp-rise num whitespace-nowrap text-xs font-semibold text-accent-text">
                    +{completedXp.get(m.id)} XP
                  </span>
                ) : null}
                <Button
                  variant="ghost"
                  onClick={async () => {
                    const reopened = await repos.missions.setStatus(m.id, 'planned')
                    if (!reopened)
                      setCarryoverResult(
                        'This mission could not be reopened. Check for another open session for the task.',
                      )
                  }}
                >
                  Reopen
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {logging ? (
        <LogCompletedActivityDialog
          timezone={tz}
          categories={categories}
          goals={goals}
          onClose={() => setLogging(false)}
          onLogged={() => setActivityMessage('Activity added to Completed today.')}
        />
      ) : null}
      <FinishDialog
        mission={finishing}
        suggestedMinutes={finishing && t.timer?.missionId === finishing.id ? Math.round(t.seconds / 60) : 0}
        startedAt={finishing && t.timer?.missionId === finishing.id ? t.timer.firstStartedAt : undefined}
        onClose={() => setFinishing(null)}
      />
      <RescheduleDialog mission={rescheduling} today={today} onClose={() => setRescheduling(null)} />
      <FormDialog
        open={editingPlan !== null}
        title={editingPlan ? `Edit suggestion: ${editingPlan.title}` : 'Edit suggestion'}
        submitLabel="Save changes"
        onClose={() => setEditingPlan(null)}
        onSubmit={async () => {
          if (!editingPlan) return
          const title = planTitle.trim()
          if (!title) return 'Enter a title for the mission.'
          const estimateMin = planEstimate === '' ? null : Number(planEstimate)
          if (estimateMin !== null && (!Number.isFinite(estimateMin) || estimateMin <= 0)) {
            return 'Choose a valid estimate.'
          }
          await repos.missions.update(editingPlan.id, { title, estimateMin, priority: planPriority })
        }}
      >
        <Field label="Title">
          <input
            className={inputClass}
            value={planTitle}
            onChange={(e) => setPlanTitle(e.target.value)}
            maxLength={120}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Estimate">
            <select className={inputClass} value={planEstimate} onChange={(e) => setPlanEstimate(e.target.value)}>
              <option value="">No estimate</option>
              {[...new Set(['10', '15', '20', '30', '45', '60', '90', '120', planEstimate])]
                .filter(Boolean)
                .sort((a, b) => Number(a) - Number(b))
                .map((v) => (
                  <option key={v} value={v}>
                    {v} min
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Priority">
            <select
              className={inputClass}
              value={planPriority}
              onChange={(e) => setPlanPriority(e.target.value as Priority)}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
        </div>
        <p className="-mt-2 text-xs text-muted">
          The change applies to the mission itself, and the total workload updates.
        </p>
      </FormDialog>
    </div>
  )
}
