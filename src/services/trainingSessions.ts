import { z } from 'zod'
import { db, type AscendDB } from '../database/db'
import { getSetting, setSetting } from '../database/settings'
import { logCompletedActivity } from './missionActions'
import { suggestWorkoutTags } from '../lib/workoutTags'

export const TRAINING_KEY = 'trainingSessions.v1'
export const TRAINING_REST_SEC = 90

const exercise = z.object({
  name: z.string().trim().min(1).max(60),
  sets: z.number().int().min(1).max(5),
  reps: z.number().int().min(1).max(50),
})
const routineSchema = z.object({
  name: z.string().trim().min(1).max(60),
  exercises: z.array(exercise).min(1).max(6),
})
const sessionSchema = z.object({
  id: z.string(),
  routine: routineSchema,
  startedAt: z.number(),
  sets: z.array(z.array(z.number().int().min(1).max(99))),
  restUntil: z.number().nullable(),
  targets: z.array(z.array(z.number().int().min(1).max(99))).optional(),
})
const stateSchema = z.object({
  routine: routineSchema,
  active: sessionSchema.nullable(),
  last: sessionSchema.extend({ missionId: z.string() }).nullable(),
})
export type TrainingRoutine = z.infer<typeof routineSchema>
export type TrainingSession = z.infer<typeof sessionSchema>
export const starterRoutine: TrainingRoutine = {
  name: 'Push foundation',
  exercises: [
    { name: 'Incline push-ups', sets: 3, reps: 8 },
    { name: 'Bodyweight squats', sets: 2, reps: 8 },
  ],
}
export const blankTraining = { routine: starterRoutine, active: null, last: null }

export async function readTraining(database: AscendDB = db) {
  return stateSchema.parse(await getSetting(database, TRAINING_KEY, blankTraining))
}

export function currentTrainingExercise(session: TrainingSession) {
  return session.routine.exercises.findIndex((item, i) => (session.sets[i]?.length ?? 0) < item.sets)
}

const legacyExerciseNames: Record<string, string> = {
  'incline push-ups': 'incline push-up',
  'bodyweight squats': 'bodyweight squat',
}

function canonicalExerciseName(name: string) {
  const key = name.trim().toLowerCase()
  return legacyExerciseNames[key] ?? key
}

export function previousExercise(session: TrainingSession | null, name: string) {
  if (!session) return []
  const key = name.trim().toLowerCase()
  const exact = session.routine.exercises.findIndex((item) => item.name.trim().toLowerCase() === key)
  const i =
    exact >= 0
      ? exact
      : session.routine.exercises.findIndex((item) => canonicalExerciseName(item.name) === canonicalExerciseName(name))
  return i >= 0 ? (session.sets[i] ?? []) : []
}

export async function saveTrainingRoutine(value: TrainingRoutine, database: AscendDB = db) {
  const routine = routineSchema.parse(value)
  await database.transaction('rw', database.settings, async () => {
    const state = await readTraining(database)
    await setSetting(database, TRAINING_KEY, { ...state, routine })
  })
}

export async function startTraining(
  value: TrainingRoutine,
  database: AscendDB = db,
  now = Date.now(),
  previous: TrainingSession | null = null,
) {
  const routine = routineSchema.parse(value)
  await database.transaction('rw', database.settings, async () => {
    const state = await readTraining(database)
    if (state.active) return
    const active: TrainingSession = {
      id: crypto.randomUUID(),
      routine,
      startedAt: now,
      targets: routine.exercises.map((item, index) => {
        const last = index === 0 ? previousExercise(previous, item.name) : []
        return Array.from({ length: item.sets }, (_, setIndex) =>
          last.length && setIndex === item.sets - 1 && last[setIndex] ? Math.min(99, last[setIndex]! + 1) : item.reps,
        )
      }),
      sets: routine.exercises.map(() => []),
      restUntil: null,
    }
    await setSetting(database, TRAINING_KEY, { ...state, active })
  })
}

export async function completeTrainingSet(
  id: string,
  exerciseIndex: number,
  setIndex: number,
  reps: number,
  database: AscendDB = db,
  now = Date.now(),
) {
  const recorded = z.number().int().min(1).max(99).parse(reps)
  await database.transaction('rw', database.settings, async () => {
    const state = await readTraining(database)
    const active = state.active
    if (
      !active ||
      active.id !== id ||
      currentTrainingExercise(active) !== exerciseIndex ||
      active.sets[exerciseIndex]?.length !== setIndex
    )
      return
    const sets = active.sets.map((values, index) => (index === exerciseIndex ? [...values, recorded] : values))
    const next = { ...active, sets }
    await setSetting(database, TRAINING_KEY, {
      ...state,
      active: { ...next, restUntil: currentTrainingExercise(next) < 0 ? null : now + TRAINING_REST_SEC * 1000 },
    })
  })
}

export async function finishTraining(id: string, timezone: string, database: AscendDB = db, now = Date.now()) {
  return database.transaction(
    'rw',
    database.settings,
    database.missions,
    database.categories,
    database.strategicGoals,
    database.xpEvents,
    async () => {
      const state = await readTraining(database)
      if (state.last?.id === id) return state.last.missionId
      const active = state.active
      if (!active || active.id !== id || !active.sets.some((values) => values.length))
        throw new Error('Log at least one set before finishing.')
      const mission = await logCompletedActivity(
        {
          title: active.routine.name,
          minutes: Math.max(1, Math.min(1440, Math.round((now - active.startedAt) / 60000))),
          workoutTags: suggestWorkoutTags(active.routine.exercises.map((item) => item.name).join(', ')),
          timezone,
        },
        database,
        new Date(now),
      )
      await setSetting(database, TRAINING_KEY, { ...state, active: null, last: { ...active, missionId: mission.id } })
      return mission.id
    },
  )
}

export async function cancelEmptyTraining(id: string, database: AscendDB = db) {
  return database.transaction('rw', database.settings, async () => {
    const state = await readTraining(database)
    if (state.active?.id !== id || state.active.sets.some((values) => values.length)) return
    await setSetting(database, TRAINING_KEY, { ...state, active: null })
  })
}
