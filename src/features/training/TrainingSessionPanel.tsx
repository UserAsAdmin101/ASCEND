import { ExerciseLibrary } from './ExerciseLibrary'
import { WorkoutPlanner } from './WorkoutPlanner'
import { NextActionHeading } from '../../components/ui/NextActionHeading'
import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Disclosure } from '../../components/ui/Disclosure'
import { useSetting } from '../../hooks/useSetting'
import { formatClock } from '../../services/calculations/missions'
import {
  blankTraining,
  cancelEmptyTraining,
  completeTrainingSet,
  currentTrainingExercise,
  finishTraining,
  previousExercise,
  readTraining,
  saveTrainingRoutine,
  startTraining,
  type TrainingRoutine,
  type TrainingSession,
} from '../../services/trainingSessions'

export function TrainingSessionPanel() {
  const data = useLiveQuery(readTraining, [])
  const state = data ?? blankTraining
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [draft, edit] = useState<TrainingRoutine | null>(null)
  const editor = useRef<HTMLDetailsElement>(null)
  const [attach, setAttach] = useState<'' | 'planche' | 'lever'>('')
  const [tryExtra, setTryExtra] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [finished, setFinished] = useState(false)
  const routine = draft ?? state.routine
  async function act(work: () => Promise<void>) {
    setMessage('')
    setBusy(true)
    try {
      await work()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }
  const previous = previousExercise(state.last, state.routine.exercises[0]?.name ?? '')
  const active = state.active
  if (active) {
    return (
      <ActiveWorkout
        key={active.id}
        session={active}
        last={state.last}
        busy={busy}
        message={message}
        onRecord={(exercise, set, reps) => void act(() => completeTrainingSet(active.id, exercise, set, reps))}
        onFinish={() =>
          void act(async () => {
            await finishTraining(active.id, tz)
            setFinished(true)
          })
        }
        onCancel={() => void act(() => cancelEmptyTraining(active.id))}
      />
    )
  }

  return (
    <Card>
      <CardHeader title="Today’s session" />
      {finished && (
        <p role="status" className="mb-3 border-l-2 border-accent pl-3 text-sm">
          Workout complete. Your sets are saved and Today and Journal are up to date.
        </p>
      )}
      <NextActionHeading title={state.routine.name} />
      <p className="mt-1 text-sm text-muted">
        {state.routine.exercises.length} exercises ·{' '}
        {state.routine.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)} sets
      </p>
      <ul className="my-3 divide-y divide-line text-sm" aria-label="Today’s exercises">
        {state.routine.exercises.map((exercise, index) => (
          <li key={index} className="flex justify-between gap-2 py-2">
            <span>{exercise.name}</span>
            <span className="mono shrink-0 text-muted">
              {exercise.sets} × {exercise.reps}
            </span>
          </li>
        ))}
      </ul>
      {previous.length > 0 && (
        <div className="mb-3 text-sm text-muted">
          <p>
            Last time · {state.routine.exercises[0]?.name}: {previous.join(' · ')} reps.
          </p>
          <label className="mt-1 inline-flex items-center gap-2">
            <input type="checkbox" checked={tryExtra} onChange={(event) => setTryExtra(event.target.checked)} />
            Try one more rep on the final set (optional)
          </label>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          className="min-h-12 w-full"
          disabled={busy || !data || draft !== null}
          onClick={() => {
            setFinished(false)
            void act(async () => {
              if (!data) return
              const chosen = structuredClone(data.routine)
              if (attach && chosen.exercises.length < 6) {
                chosen.exercises.push({
                  name: attach === 'planche' ? 'Foot-assisted planche leans' : 'Front lever tuck drills',
                  sets: 2,
                  reps: 4,
                })
              }
              await startTraining(chosen, undefined, Date.now(), tryExtra ? data.last : null)
            })
          }}
        >
          Start workout
        </Button>
        <Link to="/missions/today" className="text-sm underline">
          Log a completed workout instead
        </Link>
      </div>
      <div className="mt-3">
        <WorkoutPlanner
          last={state.last}
          onDraft={(value) => {
            edit(value)
            if (editor.current) editor.current.open = true
            setMessage('Suggested routine added as a draft. Edit it and save when ready.')
          }}
        />
        <Disclosure title="Edit routine or add skill practice" compact detailsRef={editor}>
          <div className="mb-3">
            <ExerciseLibrary
              canAdd={routine.exercises.length < 6}
              selectedNames={routine.exercises.map((exercise) => exercise.name)}
              onAdd={(exercise) => {
                edit({
                  ...routine,
                  exercises: [...routine.exercises, { name: exercise.name, sets: 1, reps: exercise.minReps }],
                })
                setMessage(exercise.name + ' added to the draft. Choose Save routine to keep it.')
              }}
            />
          </div>
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void act(async () => {
                await saveTrainingRoutine(routine)
                edit(null)
                setMessage('Routine saved.')
              })
            }}
          >
            <label className="grid gap-1 text-sm">
              Routine name
              <input
                className={inputClass}
                value={routine.name}
                required
                maxLength={60}
                onChange={(event) => edit({ ...routine, name: event.target.value })}
              />
            </label>
            {routine.exercises.map((item, index) => {
              function change(patch: Partial<typeof item>) {
                edit({
                  ...routine,
                  exercises: routine.exercises.map((value, i) => (i === index ? { ...value, ...patch } : value)),
                })
              }
              return (
                <fieldset key={index} className="grid grid-cols-2 gap-2 border border-line p-2">
                  <legend className="px-1 text-xs text-muted">Exercise {index + 1}</legend>
                  <label className="col-span-2 grid gap-1 text-sm">
                    Exercise name
                    <input
                      className={inputClass}
                      value={item.name}
                      required
                      maxLength={60}
                      onChange={(event) => change({ name: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Sets
                    <input
                      className={inputClass}
                      type="number"
                      min={1}
                      max={5}
                      required
                      value={item.sets || ''}
                      onChange={(event) => change({ sets: Number(event.target.value) })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Reps
                    <input
                      className={inputClass}
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={item.reps || ''}
                      onChange={(event) => change({ reps: Number(event.target.value) })}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    className="col-span-2"
                    disabled={routine.exercises.length === 1}
                    onClick={() => edit({ ...routine, exercises: routine.exercises.filter((_, i) => i !== index) })}
                  >
                    Remove exercise {index + 1}
                  </Button>
                </fieldset>
              )
            })}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={routine.exercises.length >= 6}
                onClick={() => edit({ ...routine, exercises: [...routine.exercises, { name: '', sets: 2, reps: 6 }] })}
              >
                Add exercise
              </Button>
              <Button type="submit" variant="secondary" disabled={busy || !data || !draft}>
                Save routine
              </Button>
              {draft && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    edit(null)
                    setMessage('Routine edits discarded.')
                  }}
                >
                  Discard edits
                </Button>
              )}
            </div>
          </form>
          <label className="mt-3 grid gap-1 text-sm">
            Skill drill for this workout
            <select
              className={inputClass}
              value={attach}
              disabled={state.routine.exercises.length >= 6}
              onChange={(event) =>
                setAttach(event.target.value === 'planche' ? 'planche' : event.target.value === 'lever' ? 'lever' : '')
              }
            >
              <option value="">None</option>
              <option value="planche">Planche · foot-assisted leans</option>
              <option value="lever">Front Lever · tuck drills</option>
            </select>
          </label>
        </Disclosure>
      </div>
      <p role="status" className="mt-2 text-sm text-muted">
        {message}
      </p>
    </Card>
  )
}

function ActiveWorkout({
  session,
  last,
  busy,
  message,
  onRecord,
  onFinish,
  onCancel,
}: {
  session: TrainingSession
  last: TrainingSession | null
  busy: boolean
  message: string
  onRecord: (exercise: number, set: number, reps: number) => void
  onFinish: () => void
  onCancel: () => void
}) {
  const [now, setNow] = useState(Date.now)
  const [override, setOverride] = useState<{ key: string; reps: number }>()
  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(handle)
  }, [])
  const index = currentTrainingExercise(session)
  const exercise = session.routine.exercises[index]
  const completed = session.sets.reduce((sum, row) => sum + row.length, 0)
  const total = session.routine.exercises.reduce((sum, item) => sum + item.sets, 0)
  const set = session.sets[index]?.length ?? 0
  const key = index + ':' + set
  const prior = exercise ? previousExercise(last, exercise.name) : []
  const target = session.targets?.[index]?.[set] ?? exercise?.reps ?? 1
  const reps = override?.key === key ? override.reps : target
  const rest = Math.max(0, Math.ceil(((session.restUntil ?? 0) - now) / 1000))
  const elapsed = Math.max(0, Math.floor((now - session.startedAt) / 1000))
  return (
    <Card>
      <CardHeader title={session.routine.name} />
      <div className="mb-3 flex items-center justify-between text-sm">
        <span>
          {completed} of {total} sets
        </span>
        <span className="mono" aria-label="Elapsed workout time">
          {formatClock(elapsed)}
        </span>
      </div>
      <div aria-label={`${completed} of ${total} sets complete`} className="mb-4 flex h-1 gap-0.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`workout-progress-segment flex-1 ${i < completed ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
      {exercise ? (
        <>
          <p className="label">
            Exercise {index + 1} of {session.routine.exercises.length} · Set {set + 1} of {exercise.sets}
          </p>
          <h2 className="serif mt-1 text-3xl">{exercise.name}</h2>
          {prior.length > 0 && <p className="mt-1 text-sm text-muted">Last time: {prior.join(' · ')} reps</p>}
          {session.sets[index]?.length ? (
            <p className="mt-1 text-sm">Sets logged: {session.sets[index]?.join(' · ')}</p>
          ) : null}
          {rest > 0 && (
            <p className="mt-3 text-sm text-muted">
              Rest <span className="mono">{formatClock(rest)}</span> · log the next set when ready
            </p>
          )}
          <div className="my-4 flex items-center justify-center gap-5">
            <Button
              aria-label="Decrease reps"
              variant="secondary"
              disabled={busy || reps <= 1}
              onClick={() => setOverride({ key, reps: reps - 1 })}
            >
              −
            </Button>
            <span className="mono min-w-20 text-center text-4xl tabular-nums" aria-label="Reps">
              {reps}
            </span>
            <Button
              aria-label="Increase reps"
              variant="secondary"
              disabled={busy || reps >= 99}
              onClick={() => setOverride({ key, reps: reps + 1 })}
            >
              +
            </Button>
          </div>
          <Button className="min-h-12 w-full" disabled={busy} onClick={() => onRecord(index, set, reps)}>
            Complete set
          </Button>
        </>
      ) : (
        <p className="mb-3 text-sm">All planned sets logged. Finish to save your workout.</p>
      )}
      <div className="mt-2">
        {completed ? (
          <Button className="min-h-12" variant={exercise ? 'secondary' : 'primary'} disabled={busy} onClick={onFinish}>
            Finish workout
          </Button>
        ) : (
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            Cancel empty workout
          </Button>
        )}
      </div>
      <p role="status" className="mt-2 text-sm text-muted">
        {message}
      </p>
    </Card>
  )
}
