import { useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'
import { starterExerciseLibrary } from './calisthenicsStarter'
import { previousExercise, type TrainingRoutine, type TrainingSession } from '../../services/trainingSessions'

const equipment = [...new Set(starterExerciseLibrary.flatMap((item) => item.equipment))]
export type PlanOptions = {
  minutes: number
  level: 'beginner' | 'intermediate'
  equipment: string[]
  focus: 'balanced' | 'push' | 'pull' | 'legs' | 'rest'
  light: boolean
}
export function suggestRoutine(opts: PlanOptions, last: TrainingSession | null): TrainingRoutine | null {
  if (opts.focus === 'rest') return null
  const eligible = starterExerciseLibrary.filter(
    (e) =>
      (opts.level === 'intermediate' || e.level === 'beginner') &&
      e.equipment.every((item) => opts.equipment.includes(item)),
  )
  const groups =
    opts.focus === 'balanced' ? ['Push', 'Pull', 'Legs'] : [opts.focus[0]!.toUpperCase() + opts.focus.slice(1)]
  const exercises = groups.flatMap((family) => {
    const choices = eligible.filter((e) => e.family === family)
    const previous = choices.find((e) => previousExercise(last, e.name).length > 0)
    const item =
      previous ?? choices.find((e) => opts.level === 'intermediate' && e.level === 'intermediate') ?? choices[0]
    if (!item) return []
    const prior = previousExercise(last, item.name)
    const reps = opts.light
      ? Math.min(item.minReps, ...(prior.length ? prior : [item.minReps]))
      : prior.length
        ? Math.max(1, Math.min(item.maxReps, Math.min(...prior)))
        : item.minReps
    const sets = opts.light || opts.minutes <= 10 ? 1 : opts.minutes <= 20 ? 2 : 3
    return [{ name: item.name, sets, reps }]
  })
  return exercises.length
    ? {
        name: opts.light ? 'Light practice' : opts.focus === 'balanced' ? 'Balanced workout' : groups[0] + ' workout',
        exercises,
      }
    : null
}
export function WorkoutPlanner({
  last,
  onDraft,
}: {
  last: TrainingSession | null
  onDraft: (routine: TrainingRoutine) => void
}) {
  const [options, set] = useState<PlanOptions>({
    minutes: 20,
    level: 'beginner',
    equipment: [],
    focus: 'balanced',
    light: false,
  })
  const [draft, show] = useState<TrainingRoutine | null>()
  const change = (patch: Partial<PlanOptions>) => {
    set((old) => ({ ...old, ...patch }))
    show(undefined)
  }
  return (
    <Disclosure title="Plan a workout" summary="Choose time, level, equipment and focus." compact>
      <div className="grid gap-3 text-sm" aria-label="Workout planner">
        <label className="grid gap-1">
          Available time
          <select
            className={inputClass}
            value={options.minutes}
            onChange={(e) => change({ minutes: Number(e.target.value) })}
          >
            {[10, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          Current level
          <select
            className={inputClass}
            value={options.level}
            onChange={(e) => change({ level: e.target.value as PlanOptions['level'] })}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
          </select>
        </label>
        <label className="grid gap-1">
          Workout focus
          <select
            className={inputClass}
            value={options.focus}
            onChange={(e) => change({ focus: e.target.value as PlanOptions['focus'] })}
          >
            <option value="balanced">Balanced</option>
            <option value="push">Push</option>
            <option value="pull">Pull</option>
            <option value="legs">Legs</option>
            <option value="rest">Rest day</option>
          </select>
        </label>
        <fieldset className="grid gap-2">
          <legend className="mb-1 font-medium">Equipment available (confirm stable and rated)</legend>
          {equipment.map((item) => (
            <label key={item} className="flex items-center gap-2 min-h-8">
              <input
                type="checkbox"
                checked={options.equipment.includes(item)}
                onChange={(e) =>
                  change({
                    equipment: e.target.checked
                      ? [...options.equipment, item]
                      : options.equipment.filter((x) => x !== item),
                  })
                }
              />{' '}
              {item}
            </label>
          ))}
        </fieldset>
        <label className="flex gap-2 items-center">
          <input type="checkbox" checked={options.light} onChange={(e) => change({ light: e.target.checked })} /> Light
          session (tired or short on energy)
        </label>
        <p className="text-xs text-muted">
          Suggestions use controlled reps from your previous structured workout when available. Time is an estimate;
          rest longer if needed. Keep comfortable reps in reserve, and stop for pain, dizziness or unusual
          breathlessness.
        </p>
        <Button variant="secondary" onClick={() => show(suggestRoutine(options, last))}>
          Suggest workout
        </Button>
        {draft === null && <p role="status">Rest is a valid choice. No workout or XP was added.</p>}
        {draft && (
          <div className="border border-line p-3 space-y-2" aria-label="Suggested workout">
            <p className="font-semibold">{draft.name}</p>
            <ul className="space-y-1">
              {draft.exercises.map((item) => (
                <li key={item.name} className="flex justify-between gap-2">
                  <span>{item.name}</span>
                  <span className="mono">
                    {item.sets} x {item.reps}
                  </span>
                </li>
              ))}
            </ul>
            <Button onClick={() => onDraft(draft)}>Edit suggested routine</Button>
            <p className="text-xs text-muted">
              Review and save the draft before starting. Nothing is scheduled automatically.
            </p>
          </div>
        )}
      </div>
    </Disclosure>
  )
}
