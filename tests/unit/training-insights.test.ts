import { expect, it } from 'vitest'
import { exerciseMetrics } from '../../src/features/training/TrainingProgress'
import { suggestRoutine, type PlanOptions } from '../../src/features/training/WorkoutPlanner'
it('adds sets by date and exercise, keeps weekly comparisons and bests distinct', () => {
  const rows = [
    ...Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      exercise: 'p4',
      amount: 20,
      day: '2026-12-25',
      at: i,
      revision: 0,
    })),
    { id: 'old', exercise: 'p4', amount: 35, day: '2026-12-18', at: 0, revision: 0 },
    { id: 'hold', exercise: 'lean', amount: 40, day: '2026-12-25', at: 0, revision: 0 },
  ]
  const m = exerciseMetrics(rows, 'p4', '2026-12-25')
  expect(m).toMatchObject({ today: 100, week: 100, lastWeek: 35, bestDay: 100, bestSet: 35 })
  expect(exerciseMetrics(rows, 'lean', '2026-12-25').today).toBe(40)
})
it('filters unavailable equipment and supports a light or rest workout', () => {
  const options: PlanOptions = { minutes: 10, level: 'beginner', equipment: [], focus: 'balanced', light: false }
  const routine = suggestRoutine(options, null)!
  expect(routine.exercises.map((x) => x.name)).toEqual(['Knee push-up', 'Prone W raise', 'Bodyweight squat'])
  expect(routine.exercises.every((x) => x.sets === 1)).toBe(true)
  expect(suggestRoutine({ ...options, focus: 'rest' }, null)).toBeNull()
  expect(suggestRoutine({ ...options, minutes: 30, light: true }, null)!.exercises.every((x) => x.sets === 1)).toBe(
    true,
  )
})
