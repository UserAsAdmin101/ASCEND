import { z } from 'zod'
import { db, type AscendDB } from '../../database/db'
import { isBusinessDate } from '../../lib/dates'
import { starterExerciseLibrary } from './calisthenicsStarter'
import { workoutLabels, type WorkoutTag } from '../../lib/workoutTags'

export const movements = [
  ...starterExerciseLibrary.map((e) => ({
    id: e.id,
    name: e.name,
    tag: e.family.toLowerCase() as WorkoutTag,
    unit: 'reps',
  })),
  { id: 'lean', name: 'Planche lean', tag: 'push' as const, unit: 'sec' },
  { id: 'lever', name: 'Assisted front lever hold', tag: 'pull' as const, unit: 'sec' },
  { id: 'wall', name: 'Wall sit', tag: 'legs' as const, unit: 'sec' },
  { id: 'handstand-supported', name: 'Supported handstand hold', tag: 'push' as const, unit: 'sec' },
  { id: 'lsit-assisted', name: 'Assisted L-sit support hold', tag: 'push' as const, unit: 'sec' },
]
export function movement(id: string) {
  return movements.find((e) => e.id === id)!
}
const schema = z.object({
  id: z.string().uuid(),
  day: z.string().refine(isBusinessDate),
  exercise: z.string().refine((id) => !!movement(id)),
  amount: z.number().int().positive().max(9999),
  at: z.number().int(),
  revision: z.number().int().nonnegative(),
})
export type Entry = z.infer<typeof schema>
const prefix = 'training.quick.v1:'
function key(e: Entry) {
  return prefix + e.id
}
export async function entries(start: string, end: string, database: AscendDB = db) {
  const data = await database.settings.where(':id').startsWith(prefix).toArray()
  return data
    .flatMap((row) => {
      const parsed = schema.safeParse(row.value)
      return parsed.success && parsed.data.day >= start && parsed.data.day <= end && key(parsed.data) === row.key
        ? [parsed.data]
        : []
    })
    .sort((a, b) => b.at - a.at)
}
export async function saveEntry(value: Entry, previous?: Entry, database: AscendDB = db) {
  const next = schema.parse(value)
  await database.transaction('rw', database.settings, async () => {
    if (previous) {
      const current = schema.parse((await database.settings.get(key(previous)))?.value)
      if (current.revision !== previous.revision || next.id !== previous.id || next.revision !== current.revision + 1)
        throw Error('Stale edit')
      await database.settings.put({ key: key(next), value: next })
      return
    } else if (next.revision !== 0) throw Error('Invalid entry')
    await database.settings.add({ key: key(next), value: next })
  })
}
export function summary(rows: Entry[], exercise = false) {
  const counts = new Map<string, number>()
  for (const row of rows) {
    const m = movement(row.exercise)
    const group = (exercise ? m.name : workoutLabels[m.tag]) + '|' + m.unit
    counts.set(group, (counts.get(group) ?? 0) + row.amount)
  }
  return Array.from(counts, ([group, n]) => {
    const [name, unit] = group.split('|')
    return name + ' · ' + n + ' ' + unit
  }).join(' / ')
}
