import { readFileSync, readdirSync } from 'node:fs'
import Dexie from 'dexie'
import { migrations } from '../../src/database/migrations'
import type { BackupFile } from '../../src/services/backup/backup'

/**
 * The fixture matrix for schema upgrades (plan task A5).
 *
 * Each `tests/fixtures/schema/vN.json` holds the rows that release N wrote, as a
 * delta on top of the release before it, so every fixture stays a real upgrade
 * path: v3 is v1's data plus v2's Knowledge base plus v3's Finance tables. The
 * stores for a version are derived from the append-only migration list rather
 * than copied into the JSON, so a fixture cannot describe a schema the app never
 * shipped.
 *
 * When a new migration is added, add its fixture too: `migration-matrix.test.ts`
 * requires one for every version up to `SCHEMA_VERSION`.
 */

export interface SchemaFixture {
  /** The schema version this fixture's rows were written by. */
  version: number
  note: string
  tables: Record<string, Record<string, unknown>[]>
}

const directory = new URL('../fixtures/schema/', import.meta.url)

/** The stores a released database had at `version`, built from the migrations. */
export function storesAt(version: number): Record<string, string | null> {
  const stores: Record<string, string | null> = {}
  for (const migration of migrations) if (migration.version <= version) Object.assign(stores, migration.stores)
  return stores
}

/** Every schema version that has a committed fixture, ascending. */
export function fixtureVersions(): number[] {
  return readdirSync(directory)
    .map((name) => /^v(\d+)\.json$/.exec(name)?.[1])
    .filter((v): v is string => v !== undefined)
    .map(Number)
    .sort((a, b) => a - b)
}

/** The rows one version wrote, without inheriting earlier fixtures. */
export function loadFixture(version: number): SchemaFixture {
  const raw = readFileSync(new URL(`v${version}.json`, directory), 'utf8')
  return JSON.parse(raw) as SchemaFixture
}

/** The whole database as it stood at `version`: every fixture from 1 up to it, merged. */
export function fixtureAt(version: number): SchemaFixture {
  const tables: Record<string, Record<string, unknown>[]> = {}
  const notes: string[] = []
  for (let v = 1; v <= version; v++) {
    const fixture = loadFixture(v)
    notes.push(fixture.note)
    for (const [table, rows] of Object.entries(fixture.tables)) tables[table] = [...(tables[table] ?? []), ...rows]
  }
  return { version, note: notes.join(' '), tables }
}

/** Creates a database at `version` in `name` and writes the fixture rows into it, as that release stored them. */
export async function seedVersion(version: number, name: string): Promise<void> {
  const { tables } = fixtureAt(version)
  const db = new Dexie(name)
  db.version(version).stores(storesAt(version))
  const names = Object.keys(tables)
  await db.transaction(
    'rw',
    names.map((table) => db.table(table)),
    async () => {
      for (const table of names) {
        const rows = tables[table]!
        if (rows.length) await db.table(table).bulkAdd(rows)
      }
    },
  )
  db.close()
}

/**
 * Builds the backup file that release would have exported: same envelope, same
 * checksum rule, its own schema version and no tables it did not have.
 */
export async function backupFrom(fixture: SchemaFixture): Promise<BackupFile> {
  const { tables } = fixture
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(tables)))
  const checksum = 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return {
    format: 'ascend-backup',
    formatVersion: 1,
    appVersion: `0.0.0-schema${fixture.version}`,
    schemaVersion: fixture.version,
    createdAt: '2026-06-02T00:00:00.000Z',
    encrypted: false,
    checksum,
    counts: Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length])),
    tables,
  }
}

/** The primary key of a row: soft-deletable tables use `id`, settings use `key`. */
export const rowKey = (row: Record<string, unknown>): string => String(row.id ?? row.key)
