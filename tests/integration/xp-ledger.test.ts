import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { deleteRule } from '../../src/database/integrity'
import { migrations, SCHEMA_VERSION } from '../../src/database/migrations'
import { createRepos, type Repos } from '../../src/database/repositories'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { XP_RULE_VERSION, awardXp, reverseXp, xpForSource, xpLedger, xpTotal } from '../../src/services/xpLedger'
import { backupFrom, fixtureAt } from '../helpers/fixtures'

let n = 0
let db: AscendDB
let repos: Repos

const newMission = (title = 'Subnetting drill') => ({
  title,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  scheduledDate: '2026-12-18',
  status: 'completed' as const,
  priority: 'medium' as const,
  estimateMin: 30,
  actualMin: 30,
  completionNotes: '',
  completedAt: '2026-12-18T10:00:00.000Z',
})

beforeEach(async () => {
  db = new AscendDB(`xp-ledger-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('XP ledger', () => {
  it('adds schema 12 with the xpEvents table', () => {
    expect(migrations.find((migration) => migration.version === 12)?.stores.xpEvents).toBeDefined()
    expect(db.tables.map((t) => t.name)).toContain('xpEvents')
    expect(deleteRule('xpEvents')).toBe('allow')
  })

  it('records an explainable award with source, rule version and time', async () => {
    const mission = await repos.missions.create(newMission())
    const result = await awardXp(
      {
        amount: 25,
        reason: 'mission_completed',
        sourceType: 'mission',
        sourceId: mission.id,
        occurredAt: '2026-12-18T10:05:00.000Z',
        note: '  Finished the lab  ',
      },
      db,
    )

    expect(result).not.toBeNull()
    expect(result!.duplicate).toBe(false)
    expect(result!.event).toMatchObject({
      amount: 25,
      reason: 'mission_completed',
      ruleVersion: XP_RULE_VERSION,
      sourceType: 'mission',
      sourceId: mission.id,
      occurredAt: '2026-12-18T10:05:00.000Z',
      reversalOf: null,
      note: 'Finished the lab',
      dedupeKey: `mission_completed:mission:${mission.id}`,
      deletedAt: null,
    })
    expect(await xpTotal(db)).toBe(25)
    expect((await xpLedger(db)).map((e) => e.id)).toEqual([result!.event.id])
    expect((await xpForSource('mission', mission.id, db)).map((e) => e.amount)).toEqual([25])
  })

  it('does not grant duplicate XP for the same completion', async () => {
    const mission = await repos.missions.create(newMission())
    const input = {
      amount: 25,
      reason: 'mission_completed' as const,
      sourceType: 'mission' as const,
      sourceId: mission.id,
    }

    const first = await awardXp(input, db)
    const second = await awardXp(input, db)

    expect(first!.duplicate).toBe(false)
    expect(second!.duplicate).toBe(true)
    expect(second!.event.id).toBe(first!.event.id)
    expect(await db.xpEvents.count()).toBe(1)
    expect(await xpTotal(db)).toBe(25)

    // A new rule version is stored as provenance, but it does not award the same completion again.
    const upgraded = await awardXp({ ...input, amount: 30, ruleVersion: 2 }, db)
    expect(upgraded!.duplicate).toBe(true)
    expect(upgraded!.event.id).toBe(first!.event.id)
    expect(upgraded!.event.ruleVersion).toBe(1)
    // A caller-supplied key cannot bypass the derived key of an automatic award.
    const overridden = await awardXp({ ...input, dedupeKey: 'something-else' }, db)
    expect(overridden!.duplicate).toBe(true)
    expect(overridden!.event.id).toBe(first!.event.id)
    expect(await db.xpEvents.count()).toBe(1)
    expect(await xpTotal(db)).toBe(25)
  })

  it('grants one row when two awards for the same completion race', async () => {
    const mission = await repos.missions.create(newMission())
    const input = {
      amount: 25,
      reason: 'mission_completed' as const,
      sourceType: 'mission' as const,
      sourceId: mission.id,
    }

    const [a, b] = await Promise.all([awardXp(input, db), awardXp(input, db)])
    expect([a!.duplicate, b!.duplicate].sort()).toEqual([false, true])
    expect(a!.event.id).toBe(b!.event.id)
    expect(await db.xpEvents.count()).toBe(1)
    expect(await xpTotal(db)).toBe(25)
  })

  it('reverses an award with one compensating row and never twice', async () => {
    const mission = await repos.missions.create(newMission())
    const award = await awardXp(
      { amount: 25, reason: 'mission_completed', sourceType: 'mission', sourceId: mission.id },
      db,
    )
    const reversal = await reverseXp(award!.event.id, db, { note: 'Mission was reopened' })
    expect(reversal).not.toBeNull()
    expect(reversal!.duplicate).toBe(false)
    expect(reversal!.event).toMatchObject({
      amount: -25,
      reason: 'reversal',
      ruleVersion: XP_RULE_VERSION,
      sourceType: 'mission',
      sourceId: mission.id,
      reversalOf: award!.event.id,
      note: 'Mission was reopened',
      dedupeKey: `reversal:${award!.event.id}`,
    })
    expect(await xpTotal(db)).toBe(0)

    const again = await reverseXp(award!.event.id, db)
    expect(again!.duplicate).toBe(true)
    expect(again!.event.id).toBe(reversal!.event.id)
    expect(await db.xpEvents.count()).toBe(2)
    expect(await xpTotal(db)).toBe(0)

    // A reversal is final: correcting it takes a new award or manual adjustment, not a reversal of a reversal.
    expect(await reverseXp(reversal!.event.id, db)).toBeNull()
    expect(await reverseXp('missing', db)).toBeNull()
  })

  it('allows a manual adjustment only with an audit key and note', async () => {
    const noKey = await awardXp({ amount: 10, reason: 'manual_adjustment' }, db)
    expect(noKey).toBeNull()
    const withSource = await awardXp(
      { amount: -5, reason: 'manual_adjustment', sourceType: 'mission', sourceId: 'mis-1', dedupeKey: 'manual:1' },
      db,
    )
    expect(withSource).toBeNull()

    const negative = await awardXp(
      {
        amount: -5,
        reason: 'manual_adjustment',
        dedupeKey: 'manual:1',
        note: 'Duplicate practice award',
        occurredAt: '2026-12-18T12:00:00.000Z',
      },
      db,
    )
    expect(negative!.event).toMatchObject({
      amount: -5,
      reason: 'manual_adjustment',
      sourceType: null,
      sourceId: null,
      note: 'Duplicate practice award',
      reversalOf: null,
      dedupeKey: 'manual:1',
    })
    const repeat = await awardXp({ amount: -5, reason: 'manual_adjustment', dedupeKey: 'manual:1' }, db)
    expect(repeat!.duplicate).toBe(true)
    expect(await xpTotal(db)).toBe(-5)

    const positive = await awardXp({ amount: 15, reason: 'manual_adjustment', dedupeKey: 'manual:2' }, db)
    expect(positive!.duplicate).toBe(false)
    expect(await xpTotal(db)).toBe(10)
  })

  it('refuses malformed awards', async () => {
    const mission = await repos.missions.create(newMission())
    const source = { sourceType: 'mission' as const, sourceId: mission.id }

    expect(await awardXp({ amount: 0, reason: 'mission_completed', ...source }, db)).toBeNull()
    expect(await awardXp({ amount: 2.5, reason: 'mission_completed', ...source }, db)).toBeNull()
    expect(await awardXp({ amount: -5, reason: 'mission_completed', ...source }, db)).toBeNull()
    expect(await awardXp({ amount: 5, reason: 'mission_completed' }, db)).toBeNull()
    expect(await awardXp({ amount: 5, reason: 'mission_completed', sourceType: 'mission' }, db)).toBeNull()
    expect(
      await awardXp({ amount: 5, reason: 'mission_completed', sourceType: 'mission', sourceId: '  ' }, db),
    ).toBeNull()
    expect(
      await awardXp({ amount: 5, reason: 'mission_completed', sourceType: 'journal' as never, sourceId: 'j-1' }, db),
    ).toBeNull()
    expect(await awardXp({ amount: 5, reason: 'reversal' as never, ...source }, db)).toBeNull()
    expect(await awardXp({ amount: 5, reason: 'mission_completed', ...source, ruleVersion: 0 }, db)).toBeNull()
    expect(
      await awardXp({ amount: 5, reason: 'mission_completed', ...source, occurredAt: 'not a date' }, db),
    ).toBeNull()

    expect(await db.xpEvents.count()).toBe(0)
    expect(await xpTotal(db)).toBe(0)
  })

  it('keeps awarded XP when the source record is trashed', async () => {
    const mission = await repos.missions.create(newMission())
    const award = await awardXp(
      { amount: 25, reason: 'mission_completed', sourceType: 'mission', sourceId: mission.id },
      db,
    )
    await repos.missions.softDelete(mission.id)

    expect(await repos.missions.list()).toHaveLength(0)
    expect(await xpTotal(db)).toBe(25)
    expect((await xpForSource('mission', mission.id, db)).map((e) => e.id)).toEqual([award!.event.id])
  })

  it('soft-deletes and restores a ledger row symmetrically', async () => {
    const mission = await repos.missions.create(newMission())
    const award = await awardXp(
      { amount: 25, reason: 'mission_completed', sourceType: 'mission', sourceId: mission.id },
      db,
    )
    await repos.xpEvents.softDelete(award!.event.id)

    expect(await xpTotal(db)).toBe(0)
    expect(await xpLedger(db)).toHaveLength(0)
    expect(await repos.xpEvents.listDeleted()).toHaveLength(1)
    // Rows are never edited; a correction is a reversal row.
    await expect(repos.xpEvents.update(award!.event.id, { amount: 100 } as never)).rejects.toThrow(/append-only/)

    await repos.xpEvents.restore(award!.event.id)
    expect(await xpTotal(db)).toBe(25)
    expect(await repos.xpEvents.listDeleted()).toHaveLength(0)
  })

  it('backs up and restores the ledger including soft-deleted rows', async () => {
    const one = await repos.missions.create(newMission('One'))
    const two = await repos.missions.create(newMission('Two'))
    const kept = await awardXp({ amount: 25, reason: 'mission_completed', sourceType: 'mission', sourceId: one.id }, db)
    const reversedAward = await awardXp(
      { amount: 10, reason: 'mission_completed', sourceType: 'mission', sourceId: two.id },
      db,
    )
    const reversal = await reverseXp(reversedAward!.event.id, db)
    const manual = await awardXp({ amount: 7, reason: 'manual_adjustment', dedupeKey: 'manual:backup' }, db)
    await repos.xpEvents.softDelete(manual!.event.id)
    expect(await xpTotal(db)).toBe(25)

    const backup = JSON.parse(JSON.stringify(await createBackup(db))) as {
      schemaVersion: number
      counts: Record<string, number>
      tables: Record<string, Record<string, unknown>[]>
    }
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION)
    expect(backup.counts.xpEvents).toBe(4)
    const valid = await validateBackup(backup, db)
    expect(valid.ok, valid.ok ? '' : valid.errors.join('; ')).toBe(true)
    if (!valid.ok) return

    await db.xpEvents.clear()
    expect(await xpTotal(db)).toBe(0)
    await restoreBackup(db, valid.backup)

    expect(await xpTotal(db)).toBe(25)
    expect(await db.xpEvents.count()).toBe(4)
    expect(await repos.xpEvents.listDeleted()).toHaveLength(1)
    expect((await db.xpEvents.get(kept!.event.id))?.amount).toBe(25)
    expect((await db.xpEvents.get(reversal!.event.id))?.reversalOf).toBe(reversedAward!.event.id)
  })

  it('restores a schema 11 backup with an empty ledger and keeps its data', async () => {
    const backup = JSON.parse(JSON.stringify(await backupFrom(fixtureAt(11)))) as unknown
    const valid = await validateBackup(backup, db)
    expect(valid.ok, valid.ok ? '' : valid.errors.join('; ')).toBe(true)
    if (!valid.ok) return

    await restoreBackup(db, valid.backup)
    expect(await xpTotal(db)).toBe(0)
    expect(await db.xpEvents.count()).toBe(0)
    expect(await repos.contextItems.list().then((rows) => rows.length)).toBe(2)
    expect((await db.settings.get('schemaVersion'))?.value).toBe(SCHEMA_VERSION)
  })
})
