import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { newId } from '../../src/lib/ids'
import { logCompletedActivity } from '../../src/services/missionActions'
import { recordXpAdjustment, xpJournal } from '../../src/services/xpJournal'

let db: AscendDB
beforeEach(async () => {
  db = new AscendDB('xp-journal-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('keeps earned XP, adds a single audited correction, and aggregates independently of the filter', async () => {
  const mission = await logCompletedActivity({ title: 'DNS practice', minutes: 20, timezone: 'Asia/Kolkata' }, db)
  const id = newId()
  const replies = await Promise.all([
    recordXpAdjustment(-5, 'Duplicate practice outside ASCEND', id, db),
    recordXpAdjustment(-5, 'Duplicate practice outside ASCEND', id, db),
  ])
  expect(replies.filter((reply) => reply.ok && reply.duplicate)).toHaveLength(1)
  expect((await xpJournal('earned', 30, db)).rows[0]?.source).toMatchObject({
    title: mission.title,
    href: '/missions/mission/' + mission.id,
  })
  const corrections = await xpJournal('adjustments', 30, db)
  expect(corrections.total).toBe(5)
  expect(corrections.rows).toHaveLength(1)
  expect(corrections.rows[0]?.event).toMatchObject({ amount: -5, note: 'Duplicate practice outside ASCEND' })
  await createRepos(db).missions.softDelete(mission.id)
  expect((await xpJournal('earned', 30, db)).rows[0]?.source).toEqual({ title: 'DNS practice (in Trash)', href: null })
  expect((await xpJournal('all', 1, db)).hasMore).toBe(true)
})

it('does not let a correction omit its reason or make total XP negative', async () => {
  expect((await recordXpAdjustment(10, ' ', newId(), db)).ok).toBe(false)
  expect((await recordXpAdjustment(-1, 'Too much', newId(), db)).ok).toBe(false)
  expect((await recordXpAdjustment(1001, 'Too much', newId(), db)).ok).toBe(false)
  expect((await xpJournal('all', 30, db)).rows).toHaveLength(0)
})
