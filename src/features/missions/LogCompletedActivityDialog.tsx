import { suggestWorkoutTags, workoutLabels, workoutTags, type WorkoutTag } from '../../lib/workoutTags'
import { useState } from 'react'
import { inputClass } from '../../components/ui/Button'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import type { Category, StrategicGoal } from '../../database/schema'
import { suggestCompletedActivity } from '../../services/activityCapture'
import { logCompletedActivity } from '../../services/missionActions'

export function LogCompletedActivityDialog({
  timezone,
  categories,
  goals,
  onClose,
  onLogged,
}: {
  timezone: string
  categories: Category[] | undefined
  goals: StrategicGoal[] | undefined
  onClose: () => void
  onLogged: () => void
}) {
  const [activity, setActivity] = useState('')
  const [minutes, setMinutes] = useState<string | null>(null)
  const [category, setCategory] = useState<string | null>(null)
  const [goal, setGoal] = useState('')
  const suggestion = suggestCompletedActivity(activity)
  const [tagOverride, setTagOverride] = useState<WorkoutTag[] | null>(null)
  const tags = tagOverride ?? suggestWorkoutTags(suggestion.title)
  const suggestedCategory = categories?.find((c) => c.name === suggestion.category)
  const displayedMinutes = minutes ?? (suggestion.minutes === null ? '' : String(suggestion.minutes))
  const displayedCategory = category ?? suggestedCategory?.id ?? ''

  return (
    <FormDialog
      open
      title="Log completed activity"
      submitLabel="Log activity"
      onClose={onClose}
      onSubmit={async () => {
        if (!suggestion.title) return 'Enter what you did.'
        const duration = displayedMinutes === '' ? 0 : Number(displayedMinutes)
        if (!Number.isInteger(duration) || duration < 0 || duration > 1440)
          return 'Enter a whole number from 0 to 1440 minutes, or leave it blank.'
        try {
          await logCompletedActivity({
            title: suggestion.title,
            minutes: duration,
            categoryId: displayedCategory || null,
            strategicGoalId: goal || null,
            timezone,
            workoutTags: tags,
          })
          onLogged()
        } catch (error) {
          return error instanceof Error ? error.message : 'Could not log the activity. Try again.'
        }
      }}
    >
      <Field label="What did you do?">
        <input
          className={inputClass}
          value={activity}
          onChange={(e) => setActivity(e.target.value)}
          placeholder="I exercised for 30 minutes"
          maxLength={120}
        />
      </Field>
      <p className="text-xs text-muted">Untimed activities stay in history. Enter at least one minute to earn XP.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Time spent (minutes, optional)">
          <input
            className={inputClass}
            inputMode="numeric"
            value={displayedMinutes}
            onChange={(e) => setMinutes(e.target.value)}
            maxLength={4}
          />
        </Field>
        <Field label="Category">
          <select className={inputClass} value={displayedCategory} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Uncategorized</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {(minutes === null && suggestion.minutes !== null) || (category === null && suggestedCategory) ? (
        <p className="-mt-2 text-xs text-muted">Time and category suggestions are editable before you log.</p>
      ) : null}
      <details open={tags.length > 0} className="rounded-sm border border-line px-3 py-2">
        <summary className="cursor-pointer text-sm">
          Workout type (optional){tags.length ? ': ' + tags.map((tag) => workoutLabels[tag]).join(', ') : ''}
        </summary>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Workout type">
          {workoutTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`chip-toggle ${tags.includes(tag) ? 'on' : ''}`}
              aria-pressed={tags.includes(tag)}
              onClick={() => setTagOverride(tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag])}
            >
              {workoutLabels[tag]}
            </button>
          ))}
          {tagOverride !== null && (
            <button type="button" className="chip-toggle" onClick={() => setTagOverride(null)}>
              Use suggestion
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-muted">
          Suggested from the exercises you enter. Choose more than one for a mixed workout.
        </p>
      </details>
      <Field label="Life goal (optional)">
        <select className={inputClass} value={goal} onChange={(e) => setGoal(e.target.value)}>
          <option value="">None</option>
          {goals?.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-xs text-muted">This appears under Completed today without adding anything to your plan.</p>
    </FormDialog>
  )
}
