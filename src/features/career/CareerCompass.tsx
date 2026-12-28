import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { repos } from '../../database/repositories'
import { useSetting } from '../../hooks/useSetting'
import { useLocalDay } from '../../hooks/useLocalDay'
import { addCompassPractice, COMPASS_KEY, NO_PRACTICE, PRACTICES, TRACKS } from '../../services/careerCompass'

const STARTER_GOAL = 'starter-infrastructure'
const SIGNALS = ['Application sent', 'Recruiter reply', 'Interview'] as const
const NO_SIGNALS: { kind: (typeof SIGNALS)[number]; date: string }[] = []

export function CareerCompass() {
  const [timezone] = useSetting('timezone', 'Asia/Kolkata')
  const today = useLocalDay(timezone)
  const goals = useLiveQuery(() => repos.careerGoals.list(), [])
  const [savedFocus, saveFocus] = useSetting('careerCompassFocus', '')
  const [entries] = useSetting(COMPASS_KEY, NO_PRACTICE)
  const availableGoals = goals?.filter((goal) => goal.status === 'active') ?? []
  const goal = availableGoals.find((g) => g.id === savedFocus) ?? availableGoals[0]
  const focus = goal?.id ?? STARTER_GOAL
  const [signals, saveSignals] = useSetting('careerCompassSignals:' + focus, NO_SIGNALS)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const relevant = entries.filter((entry) => entry.focus === focus)
  const records = useLiveQuery(async () => {
    const rows = await Promise.all(
      relevant.map(async (entry) => ({ ...entry, mission: await repos.missions.get(entry.missionId) })),
    )
    return { focus, rows }
  }, [focus, entries])
  const rows = records?.focus === focus ? records.rows : []
  const done = rows.filter((row) => row.mission?.status === 'completed')
  const todayMission = rows.find(
    ({ mission }) => mission?.scheduledDate === today && !['skipped', 'rescheduled'].includes(mission.status),
  )?.mission
  const suggestion = PRACTICES.find((practice) => !done.some((row) => row.practice === practice.id))

  async function run(action: () => Promise<unknown>, success: string) {
    setPending(true)
    setMessage('')
    try {
      await action()
      setMessage(success)
    } catch {
      setMessage('Could not save that change. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="lg:col-span-12">
      <CardHeader title="Career Compass" />
      <p className="text-sm text-muted">One goal, several routes. Built-in guidance works offline.</p>
      <div className="my-2 flex flex-wrap gap-3 text-sm">
        <Link className="text-accent-text underline" to="/career/foundation">
          Career profile and vacancies
        </Link>
        <Link className="text-accent-text underline" to="/career/networking">
          Networking Academy
        </Link>
      </div>
      <p className="mt-3 font-medium">{goal?.title ?? 'Move into a better-paying IT support or infrastructure role'}</p>
      {availableGoals.length > 1 ? (
        <select
          aria-label="Active career focus"
          className={inputClass}
          value={focus}
          disabled={pending}
          onChange={(event) => {
            const next = event.target.value
            void run(() => saveFocus(next), 'Career focus changed.')
          }}
        >
          {availableGoals.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      ) : null}

      <ul aria-label="Career routes" className="my-3 flex flex-wrap gap-2">
        {TRACKS.map((track) => (
          <li key={track} className="rounded-md bg-elevated px-2 py-1 text-xs">
            {track}
          </li>
        ))}
      </ul>
      {todayMission ? (
        <p className="text-sm">
          On today’s plan:{' '}
          <Link className="text-accent-text underline" to={'/missions/mission/' + todayMission.id}>
            {todayMission.title}
          </Link>
          {' · '}
          <Link to="/missions/today" className="text-accent-text underline">
            Open Today
          </Link>
        </p>
      ) : suggestion ? (
        <div className="rounded-md border border-line p-3">
          <p className="label">Suggested next step</p>
          <p className="mt-1 font-medium">
            {suggestion.title} ({suggestion.minutes} min)
          </p>
          <p className="mt-1 text-sm text-muted">
            {suggestion.why} {suggestion.proof}
          </p>
          <p className="mt-1 text-xs text-muted">Useful for: {suggestion.tracks.join(', ')}</p>
          <Button
            className="mt-2"
            disabled={pending || !records || !goals}
            onClick={() =>
              void run(() => addCompassPractice(focus, suggestion, today), 'Career practice is on today’s plan.')
            }
          >
            Add to Today
          </Button>
        </div>
      ) : (
        <p className="text-sm">Starter practice complete. Review your notes before picking a new challenge.</p>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium">Practice evidence ({done.length})</summary>
        {done.length ? (
          <ul className="mt-2 space-y-2">
            {done.map(
              ({ mission }) =>
                mission && (
                  <li key={mission.id} className="text-sm">
                    <Link className="text-accent-text underline" to={'/missions/mission/' + mission.id}>
                      {mission.title}
                    </Link>
                    <p className="text-muted">{mission.completionNotes || 'Completed; no evidence note recorded.'}</p>
                  </li>
                ),
            )}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Finish a practice mission and add a note to record your proof.</p>
        )}
      </details>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium">Hiring signals ({signals.length})</summary>
        <p className="mt-2 text-sm text-muted">
          Log real outcomes yourself. Practice missions never count as hiring signals.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SIGNALS.map((kind) => (
            <Button
              key={kind}
              disabled={pending}
              onClick={() => void run(() => saveSignals([...signals, { kind, date: today }]), 'Hiring signal saved.')}
            >
              {kind}
            </Button>
          ))}
          {signals.length ? (
            <Button
              disabled={pending}
              onClick={() => void run(() => saveSignals(signals.slice(0, -1)), 'Last signal removed.')}
            >
              Undo last
            </Button>
          ) : null}
        </div>
        <ul className="mt-2 space-y-1">
          {SIGNALS.map((kind) => (
            <li key={kind} className="text-sm">
              {kind}: {signals.filter((signal) => signal.kind === kind).length}
            </li>
          ))}
        </ul>
      </details>
      <p role="status" className="mt-2 text-sm text-muted">
        {message}
      </p>
    </Card>
  )
}
