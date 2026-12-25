import { expect, it } from 'vitest'
import { normalizeWorkoutTags, suggestWorkoutTags } from '../../src/lib/workoutTags'

it('suggests and deduplicates tags for mixed calisthenics', () => {
  expect(suggestWorkoutTags('planche leans + front lever, squats and push-ups')).toEqual(['push', 'pull', 'legs'])
  expect(suggestWorkoutTags('Leg press and calf raises')).toEqual(['legs'])
  expect(suggestWorkoutTags('Workout: Push')).toEqual(['push'])
  expect(normalizeWorkoutTags(['pull', 'push', 'push', 'invalid'])).toEqual(['push', 'pull'])
})

it('does not assign a split to general exercise, skipped exercises or future plans', () => {
  expect(suggestWorkoutTags('I exercised')).toEqual([])
  expect(suggestWorkoutTags('Skipped pull-ups, did squats')).toEqual(['legs'])
  expect(suggestWorkoutTags('I will do push-ups')).toEqual([])
})
