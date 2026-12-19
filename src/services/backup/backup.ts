import { z } from 'zod'
import type { AscendDB } from '../../database/db'
import { migrations, SCHEMA_VERSION } from '../../database/migrations'
import { countRecords } from '../../database/records'
import { setSetting } from '../../database/settings'
import { isNativeApp } from '../../lib/platform'
import type { EncryptedBackupFile } from './encryption'
import { shareBackupFile, type ShareOutcome } from './nativeExport'

export const BACKUP_FORMAT = 'ascend-backup'
export const BACKUP_FORMAT_VERSION = 1

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  appVersion: string
  schemaVersion: number
  createdAt: string
  encrypted: false
  checksum: string
  counts: Record<string, number>
  tables: Record<string, Record<string, unknown>[]>
}

async function sha256(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Backups include soft-deleted records. */
export async function createBackup(database: AscendDB): Promise<BackupFile> {
  const tables: BackupFile['tables'] = {}
  await database.transaction('r', database.tables, async () => {
    for (const table of database.tables) tables[table.name] = (await table.toArray()) as Record<string, unknown>[]
  })
  const counts = Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length]))
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: __APP_VERSION__,
    schemaVersion: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    encrypted: false,
    checksum: await sha256(JSON.stringify(tables)),
    counts,
    tables,
  }
}

/** A sealed envelope: it has to be unlocked before anything else looks at it. */
function isEncrypted(raw: unknown): boolean {
  return typeof raw === 'object' && raw !== null && (raw as { encrypted?: unknown }).encrypted === true
}

const envelope = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.number().int().positive(),
  appVersion: z.string(),
  schemaVersion: z.number().int().positive(),
  createdAt: z.string(),
  encrypted: z.literal(false),
  checksum: z.string(),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
})

const baseRow = z.object({
  id: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
})
const settingRow = z.object({ key: z.string().min(1), value: z.unknown() })

/**
 * Forward migrations for backups made by older schema versions, keyed by the version they upgrade FROM.
 */
const backupMigrations: Record<number, (tables: BackupFile['tables']) => BackupFile['tables']> = {
  // 1 -> 2 only added empty tables (Knowledge base), so the data is unchanged.
  1: (tables) => tables,
  // 2 -> 3 only added empty tables (Finance), so the data is unchanged.
  2: (tables) => tables,
  // 3 -> 4 only added an empty table (Journal), so the data is unchanged.
  3: (tables) => tables,
  // 4 -> 5 only added empty tables (learning progress and review cards), so the data is unchanged.
  4: (tables) => tables,
  // 5 -> 6 only added empty tables (strategic goals and their links), so the data is unchanged.
  5: (tables) => tables,
  // 6 -> 7 only added an index on missions; older mission rows have no life goal, so the data is unchanged.
  6: (tables) => tables,
  // 7 -> 8 only added indexes on milestones, projects, project tasks and skills; older rows have no life goal.
  7: (tables) => tables,
  // 8 -> 9 only added an empty table (project-to-milestone links), so the data is unchanged.
  8: (tables) => tables,
  // 9 -> 10 only added an optional completion date on project tasks; older task rows keep their fields.
  9: (tables) => tables,
  // 10 -> 11 only added an empty table (personal context items), so the data is unchanged.
  10: (tables) => tables,
  // 11 -> 12 only added an empty table (the XP ledger), so the data is unchanged.
  11: (tables) => tables,
  // 12 -> 13 indexes an optional project-task link. Existing missions are unchanged.
  12: (tables) => tables,
}

export type ValidationResult = { ok: true; backup: BackupFile } | { ok: false; errors: string[] }

function missingTables(version: number, tables: BackupFile['tables']) {
  const required = new Set<string>()
  for (const migration of migrations) {
    if (migration.version > version) break
    for (const [name, index] of Object.entries(migration.stores)) {
      if (index === null) required.delete(name)
      else required.add(name)
    }
  }
  return [...required].filter((name) => !Object.hasOwn(tables, name))
}

export async function validateBackup(raw: unknown, database: AscendDB): Promise<ValidationResult> {
  if (isEncrypted(raw)) {
    return {
      ok: false,
      errors: ['This backup is password-protected. Unlock it with its password before restoring it.'],
    }
  }
  const parsed = envelope.safeParse(raw)
  if (!parsed.success) return { ok: false, errors: ['This is not an ASCEND backup file, or it is damaged.'] }
  const file = parsed.data

  if (file.schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [
        `This backup was made by a newer version of ASCEND (schema ${file.schemaVersion}). Update the app first. This app uses schema ${SCHEMA_VERSION}.`,
      ],
    }
  }
  if ((await sha256(JSON.stringify(file.tables))) !== file.checksum) {
    return { ok: false, errors: ['The backup failed its integrity check. The file was changed or is incomplete.'] }
  }

  const missing = missingTables(file.schemaVersion, file.tables)
  if (missing.length) return { ok: false, errors: ['Incomplete backup. Missing tables: ' + missing.join(', ')] }
  const known = new Set(database.tables.map((t) => t.name))
  const errors: string[] = []
  let tables = file.tables
  for (let v = file.schemaVersion; v < SCHEMA_VERSION; v++) {
    const migrate = backupMigrations[v]
    if (!migrate) return { ok: false, errors: [`No upgrade path from backup schema ${v}.`] }
    tables = migrate(tables)
  }

  for (const [name, rows] of Object.entries(tables)) {
    if (!known.has(name)) {
      errors.push(`Unknown table: ${name}`)
      continue
    }
    const rowSchema = name === 'settings' ? settingRow : baseRow
    const bad = rows.findIndex((row) => !rowSchema.safeParse(row).success)
    if (bad !== -1) errors.push(`${name}: record ${bad + 1} is invalid.`)
  }
  if (errors.length) return { ok: false, errors }

  const counts = Object.fromEntries(Object.entries(tables).map(([n, r]) => [n, r.length]))
  return { ok: true, backup: { ...file, tables, counts, encrypted: false, format: BACKUP_FORMAT } }
}

/**
 * Replaces all data inside ONE transaction: if anything fails, Dexie rolls back and existing data is untouched.
 */
export async function restoreBackup(database: AscendDB, backup: BackupFile): Promise<void> {
  if (missingTables(backup.schemaVersion, backup.tables).length)
    throw new Error('Incomplete backup. Restore cancelled.')
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear()
      const rows = backup.tables[table.name] ?? []
      if (rows.length) await table.bulkPut(rows)
    }
  })
  await setSetting(database, 'schemaVersion', SCHEMA_VERSION)
  await setSetting(database, 'appVersion', __APP_VERSION__)
}

export function backupFileName(date = new Date(), encrypted = false): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const suffix = encrypted ? '-encrypted' : ''
  return `ascend-backup-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${suffix}.json`
}

/** How the file left the app: a browser download, a share, or something we cannot confirm. */
export type BackupHandoff = { status: 'downloaded' | ShareOutcome }

/** Only a file that actually left the app counts as a backup. */
export function isBackupDelivered(handoff: BackupHandoff): boolean {
  return handoff.status === 'downloaded' || handoff.status === 'shared'
}

/**
 * The file leaves through the browser's download manager on the web and through
 * the Android share sheet inside the app (plan task A26). The result says what
 * actually happened, so a dismissed share sheet is never recorded as a backup.
 */
export async function downloadBackup(backup: BackupFile | EncryptedBackupFile): Promise<BackupHandoff> {
  const json = JSON.stringify(backup, null, 2)
  const fileName = backupFileName(new Date(), backup.encrypted === true)

  if (isNativeApp()) return { status: await shareBackupFile(fileName, json) }

  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
  return { status: 'downloaded' }
}

export async function recordBackupMade(database: AscendDB): Promise<void> {
  const records = await countRecords(database)
  await setSetting(database, 'lastBackupAt', new Date().toISOString())
  // Read later by the backup reminder (A20): the count when this backup was taken.
  await setSetting(database, 'recordsAtLastBackup', records)
}
