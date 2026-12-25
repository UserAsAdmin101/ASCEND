import { useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'
import { starterExerciseLibrary, type TrainingLibraryExercise } from './calisthenicsStarter'

export function ExerciseLibrary({
  canAdd,
  selectedNames,
  onAdd,
}: {
  canAdd: boolean
  selectedNames: string[]
  onAdd: (exercise: TrainingLibraryExercise) => void
}) {
  const [selected, select] = useState(starterExerciseLibrary[0]!.id)
  const [equipmentConfirmed, confirmEquipment] = useState(false)
  const current = starterExerciseLibrary.find((item) => item.id === selected) ?? starterExerciseLibrary[0]!
  const alreadyAdded = selectedNames.some((name) => name.trim().toLowerCase() === current.name.toLowerCase())
  const requiresEquipment = current.equipment.length > 0
  return (
    <Disclosure
      title="Exercise library"
      summary={starterExerciseLibrary.length + ' rep-based exercises · offline'}
      compact
    >
      <div className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span>Choose an exercise</span>
          <select
            className={inputClass}
            value={current.id}
            onChange={(event) => {
              select(event.target.value)
              confirmEquipment(false)
            }}
          >
            {starterExerciseLibrary.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name} · {exercise.family} · {exercise.level}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-1 text-sm">
          <p className="label">
            {current.family} · {current.level} · {current.minReps}–{current.maxReps} reps
          </p>
          <p>{current.setup}</p>
          <p>{current.cue}</p>
          <p className="text-muted">Easier: {current.easier}</p>
        </div>
        <p className="text-sm">
          <strong>Equipment:</strong> {current.equipment.join(', ') || 'No special equipment'}
        </p>
        <Disclosure title="Progression notes" compact>
          <p className="text-sm">{current.readiness}</p>
          {current.nextExercise && (
            <p className="mt-1 text-sm text-muted">Possible next exercise: {current.nextExercise}.</p>
          )}
          <p className="mt-1 text-sm text-muted">Use a comfortable variation. Stop if a movement causes pain.</p>
        </Disclosure>
        {requiresEquipment && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={equipmentConfirmed}
              onChange={(event) => confirmEquipment(event.target.checked)}
            />
            I have the listed equipment and can set it up safely.
          </label>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={!canAdd || alreadyAdded || (requiresEquipment && !equipmentConfirmed)}
          onClick={() => onAdd(current)}
        >
          {alreadyAdded ? 'Already in routine' : 'Add exercise to routine draft'}
        </Button>
        {!canAdd && !alreadyAdded && (
          <p className="text-xs text-muted">A routine can hold up to six exercises. Remove one to make room.</p>
        )}
      </div>
    </Disclosure>
  )
}
