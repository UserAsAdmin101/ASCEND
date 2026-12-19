import { describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { backupFrom, fixtureAt, fixtureVersions, rowKey, seedVersion, storesAt } from '../helpers/fixtures'

/**
 * Plan task A5: every released schema version has a committed fixture, upgrades to
 * the current schema with all records intact, and its backup restores. The Library
 * migration (schema 5) must add its fixture here before it can land.
 */

const versions = fixtureVersions()

async function rowsOf(db: AscendDB, table: string): Promise<Record<string, unknown>[]> {
  return (await db.table(table).toArray()) as Record<string, unknown>[]
}

async function expectRows(db: AscendDB, expected: Record<string, Record<string, unknown>[]>) {
  for (const [table, rows] of Object.entries(expected)) {
    const actual = await rowsOf(db, table)
    const byKey = new Map(actual.map((row) => [rowKey(row), row]))
    expect([...byKey.keys()].sort(), `${table} keys`).toEqual(rows.map(rowKey).sort())
    for (const row of rows) expect(byKey.get(rowKey(row)), `${table} ${rowKey(row)}`).toEqual(row)
  }
}

describe('fixture matrix', () => {
  it('has a fixture for every released schema version up to the current one', () => {
    expect(versions).toEqual(Array.from({ length: SCHEMA_VERSION }, (_, i) => i + 1))
  })
  it('covers every table the current schema has, with real data', () => {
    const fixture = fixtureAt(SCHEMA_VERSION)
    expect(Object.keys(fixture.tables).sort()).toEqual(Object.keys(storesAt(SCHEMA_VERSION)).sort())
    expect(Object.values(fixture.tables).flat().length).toBeGreaterThan(40)
  })
})

describe.each(versions)('schema %i', (version) => {
  it('upgrades to the current schema with every record intact', async () => {
    const fixture = fixtureAt(version)
    const name = `matrix-upgrade-v${version}`
    await seedVersion(version, name)

    const db = new AscendDB(name)
    await db.open()
    try {
      expect(db.verno).toBe(SCHEMA_VERSION)
      await expectRows(db, fixture.tables)
      // Soft-deleted rows are data: they must still be there, and still deleted.
      expect((await db.missions.get('mis-trashed'))?.deletedAt).toBe('2026-06-01T09:00:00.000Z')
    } finally {
      db.close()
    }
  })

  it('restores a backup made at that version into a clean database', async () => {
    const fixture = fixtureAt(version)
    const file = JSON.parse(JSON.stringify(await backupFrom(fixture))) as unknown

    const db = new AscendDB(`matrix-restore-v${version}`)
    await db.open()
    try {
      const result = await validateBackup(file, db)
      expect(result.ok, result.ok ? '' : result.errors.join('; ')).toBe(true)
      if (!result.ok) return

      await restoreBackup(db, result.backup)

      for (const [table, rows] of Object.entries(fixture.tables)) {
        const actual = await rowsOf(db, table)
        const byKey = new Map(actual.map((row) => [rowKey(row), row]))
        // Settings gain schemaVersion and appVersion during a restore, so compare rows, not keys.
        if (table !== 'settings') expect([...byKey.keys()].sort(), `${table} keys`).toEqual(rows.map(rowKey).sort())
        for (const row of rows) expect(byKey.get(rowKey(row)), `${table} ${rowKey(row)}`).toMatchObject(row)
      }
      expect((await db.settings.get('schemaVersion'))?.value).toBe(SCHEMA_VERSION)
      expect((await db.missions.get('mis-trashed'))?.deletedAt).toBe('2026-06-01T09:00:00.000Z')
    } finally {
      db.close()
    }
  })
})

it('rejects an incomplete export with a matching checksum before clearing records', async () => {
  const db = new AscendDB('incomplete-restore')
  try {
    await db.settings.put({ key: 'keep', value: true })
    const fixture = fixtureAt(SCHEMA_VERSION)
    delete fixture.tables.missions
    const file = await backupFrom(fixture)
    expect((await validateBackup(file, db)).ok).toBe(false)
    await expect(restoreBackup(db, file)).rejects.toThrow('Incomplete')
    expect((await db.settings.get('keep'))?.value).toBe(true)
  } finally {
    await db.delete()
  }
})
