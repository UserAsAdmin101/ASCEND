import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Check, Pause, Play, SkipForward, Square, Trash2 } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { repos } from '../../database/repositories'
import type { Mission, Priority } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { useTimer } from '../../hooks/useTimer'
import { todayIn } from '../../lib/dates'
import { DEFAULT_ESTIMATE_MIN, formatClock, suggestMissions } from '../../services/calculations/missions'
import { sortForToday } from '../../services/calculations/dashboard'
import { skipMission } from '../../services/missionActions'
import { useUi } from '../../stores/ui'
import { FinishDialog, RescheduleDialog } from './dialogs'
import { GoalWhy } from '../../components/ui/GoalWhy'
import { trash } from '../../lib/trash'

const TIMES = [20, 45, 90, 120]

export function TodayTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [preferred] = useSetting<number[]>('preferredDurations', [])
  const today = todayIn(tz)
  const missions = useLiveQuery(() => repos.missions.forDate(today), [today])
  const goals = useLiveQuery(() => repos.strategicGoals.list(), [])
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const t = useTimer()
  const [picked, setPicked] = useState<number | null>(null)
  const [custom, setCustom] = useState('')
  const [finishing, setFinishing] = useState<Mission | null>(null)
  const [rescheduling, setRescheduling] = useState<Mission | null>(null)

  const available = picked ?? preferred[0] ?? 45
  const times = [...new Set([...preferred, ...TIMES])].sort((a, b) => a - b)
  const minutes = custom ? Number(custom) || 0 : available
  const suggestion = useMemo(() => suggestMissions(missions ?? [], minutes), [missions, minutes])
  const suggestedIds = new Set(suggestion.suggested.map((m) => m.id))

  if (!missions) return null
  const open = sortForToday(missions.filter((m) => m.status === 'planned' || m.status === 'in_progress'))
  const done = missions.filter((m) => m.status === 'completed')
  const timerMission = t.timer ? missions.find((m) => m.id === t.timer!.missionId) : undefined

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
              {suggestedIds.has(m.id) ? (
                <span className="ml-2 rounded-md bg-elevated px-1.5 py-0.5 text-xs text-accent-text">Suggested</span>
              ) : null}
            </p>
            <p className="num text-xs text-muted">
              {m.estimateMin ?? DEFAULT_ESTIMATE_MIN} min{m.estimateMin ? '' : ' (assumed)'}
              {m.actualMin ? ` · ${m.actualMin} min spent` : ''}
            </p>
            <GoalWhy goalId={m.strategicGoalId} goals={goals} />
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
              onClick={() => {
                setCustom('')
                setPicked(x)
              }}
            >
              {x < 120 ? `${x} min` : '2 hours'}
            </button>
          ))}
          <input
            className={`${inputClass} w-28!`}
            inputMode="numeric"
            aria-label="Custom minutes"
            placeholder="Custom min"
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
        </div>
        <p className="mt-3 text-muted" role="status">
          {open.length === 0
            ? 'Nothing open to suggest.'
            : suggestion.suggested.length === 0
              ? 'No suggestion.'
              : `Suggested: ${suggestion.suggested.map((m) => m.title).join(', ')} (${suggestion.totalMin} min). These are recommendations, not limits.`}
        </p>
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
                <Link to={`/missions/mission/${m.id}`} className="text-muted line-through hover:text-accent-text">
                  {m.title}
                </Link>
                <span className="num text-xs text-muted">{m.actualMin ? `${m.actualMin} min` : ''}</span>
                <Button variant="ghost" onClick={() => void repos.missions.setStatus(m.id, 'planned')}>
                  Reopen
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <FinishDialog
        mission={finishing}
        suggestedMinutes={finishing && t.timer?.missionId === finishing.id ? Math.round(t.seconds / 60) : 0}
        startedAt={finishing && t.timer?.missionId === finishing.id ? t.timer.firstStartedAt : undefined}
        onClose={() => setFinishing(null)}
      />
      <RescheduleDialog mission={rescheduling} today={today} onClose={() => setRescheduling(null)} />
    </div>
  )
}
