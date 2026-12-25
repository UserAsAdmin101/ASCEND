import { expect, it, afterEach, beforeEach } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { bootstrap } from '../../src/database/bootstrap'
import { entries, movements, saveEntry, summary } from '../../src/features/training/quick'
let db: AscendDB
beforeEach(async () => {
  db = new AscendDB('quick-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})
const day = '2026-12-20'
function make(exercise = 'p4') {
  return { exercise, day, amount: 20, at: Date.now(), revision: 0, id: crypto.randomUUID() }
}
it('sums independent logs, rejects replays and stale edits without touching missions or XP', async () => {
  const first = make()
  await Promise.all([first, make(), make(), make(), make()].map((e) => saveEntry(e, undefined, db)))
  await expect(saveEntry(first, undefined, db)).rejects.toThrow()
  expect(summary(await entries(day, day, db))).toBe('Push · 100 reps')
  await saveEntry({ ...first, revision: 1, amount: 12 }, first, db)
  await expect(saveEntry({ ...first, revision: 1, amount: 9 }, first, db)).rejects.toThrow()
  expect(summary(await entries(day, day, db))).toBe('Push · 92 reps')
  expect(await db.missions.count()).toBe(0)
  expect(await db.xpEvents.count()).toBe(0)
})
it('keeps every library movement and timed holds separate by day and unit', async () => {
  for (const m of movements) await saveEntry(make(m.id), undefined, db)
  await saveEntry({ ...make(), day: '2026-12-21' }, undefined, db)
  const data = await entries(day, day, db)
  expect(data).toHaveLength(movements.length)
  for (const m of movements) expect(summary(data, true)).toContain(m.name + ' · 20 ' + m.unit)
  expect(summary(data)).toContain('Push · 80 reps')
  expect(summary(data)).toContain('Push · 60 sec')
})
it('does not enrol existing users in first-run setup or the tour', async () => {
  await db.settings.put({ key: 'firstUsedAt', value: '2026-01-01T00:00:00Z' })
  await bootstrap(db)
  expect((await db.settings.get('setupDone'))?.value).toBe(true)
  expect(await db.settings.get('tourPending.v1')).toBeUndefined()
})
