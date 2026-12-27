import { expect, it } from 'vitest'
import { previousExercise, type TrainingSession } from '../../src/services/trainingSessions'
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

it('uses known legacy plural exercises without merging custom labels or rewriting history', () => {
  const last: TrainingSession = {
    id: 'legacy',
    routine: {
      name: 'Legacy routine',
      exercises: [
        { name: 'Incline push-ups', sets: 2, reps: 8 },
        { name: 'Bodyweight squats', sets: 2, reps: 8 },
        { name: 'Wide incline push-ups', sets: 1, reps: 3 },
      ],
    },
    startedAt: 0,
    sets: [[6, 7], [7, 8], [3]],
    restUntil: null,
  }
  expect(previousExercise(last, 'Incline push-up')).toEqual([6, 7])
  expect(previousExercise(last, 'Bodyweight squat')).toEqual([7, 8])
  expect(previousExercise(last, 'Wide incline push-up')).toEqual([])
  expect(previousExercise(last, 'Wide incline push-ups')).toEqual([3])
  const options: PlanOptions = {
    minutes: 20,
    level: 'beginner',
    equipment: ['Fixed load-bearing counter'],
    focus: 'balanced',
    light: false,
  }
  expect(suggestRoutine(options, last)?.exercises).toContainEqual({ name: 'Incline push-up', sets: 2, reps: 6 })
  expect(suggestRoutine(options, last)?.exercises).toContainEqual({ name: 'Bodyweight squat', sets: 2, reps: 7 })
  expect(last.routine.exercises[0]?.name).toBe('Incline push-ups')
})
