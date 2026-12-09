import type { AscendDB } from '../../database/db'
import { isNativeApp } from '../../lib/platform'
import { createBackup, type BackupFile } from '../backup/backup'

/**
 * A safety copy taken before a bundle that raises the database schema is applied.
 * It is a normal backup envelope, stored in the app's private data directory and
 * never shown to the user, so a migration that throws can be undone from
 * Settings → Updates.
 *
 * It is not password-encrypted: the app cannot ask for a password mid-update, and
 * a key stored beside the file would not protect it. Android keeps this directory
 * private to the app, which is the same protection the live database has
 * (README: IndexedDB is not encrypted at rest). docs/UPDATES.md says so plainly.
 */

export const SNAPSHOT_DIRECTORY = 'ascend-updates'
export const SNAPSHOT_KEEP = 2

export function snapshotFileName(version: string, at = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}-${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}`
  return `pre-update-${version}-${stamp}.json`
}

/** Which snapshot files to remove so that only the newest `keep` remain. */
export function snapshotsToPrune(names: string[], keep = SNAPSHOT_KEEP): string[] {
  return [...names].sort().reverse().slice(keep)
}

function entryName(entry: unknown): string {
  if (typeof entry === 'string') return entry
  if (entry && typeof entry === 'object' && typeof (entry as { name?: unknown }).name === 'string') {
    return (entry as { name: string }).name
  }
  return ''
}

async function filesystem() {
  const { Directory, Encoding, Filesystem } = await import('@capacitor/filesystem')
  return { Filesystem, Directory, Encoding }
}

export async function listSnapshots(): Promise<string[]> {
  if (!isNativeApp()) return []
  try {
    const { Filesystem, Directory } = await filesystem()
    const result = await Filesystem.readdir({ path: SNAPSHOT_DIRECTORY, directory: Directory.Data })
    return (result.files as unknown[])
      .map(entryName)
      .filter((name) => name.endsWith('.json'))
      .sort()
  } catch {
    // A missing directory is the normal case before the first schema-raising update.
    return []
  }
}

export async function writePreMigrationSnapshot(
  database: AscendDB,
  version: string,
  at = new Date(),
): Promise<string | null> {
  if (!isNativeApp()) return null
  const { Filesystem, Directory, Encoding } = await filesystem()
  const name = snapshotFileName(version, at)
  const backup = await createBackup(database)
  await Filesystem.writeFile({
    path: `${SNAPSHOT_DIRECTORY}/${name}`,
    data: JSON.stringify(backup),
    directory: Directory.Data,
    encoding: Encoding.UTF8,
    recursive: true,
  })
  const existing = await listSnapshots()
  for (const old of snapshotsToPrune(existing)) {
    await Filesystem.deleteFile({ path: `${SNAPSHOT_DIRECTORY}/${old}`, directory: Directory.Data }).catch(() => {})
  }
  return name
}

export async function readSnapshot(name: string): Promise<BackupFile | null> {
  if (!isNativeApp()) return null
  const { Filesystem, Directory, Encoding } = await filesystem()
  const file = await Filesystem.readFile({
    path: `${SNAPSHOT_DIRECTORY}/${name}`,
    directory: Directory.Data,
    encoding: Encoding.UTF8,
  })
  if (typeof file.data !== 'string') return null
  return JSON.parse(file.data) as BackupFile
}

export async function deleteSnapshot(name: string): Promise<void> {
  if (!isNativeApp()) return
  const { Filesystem, Directory } = await filesystem()
  await Filesystem.deleteFile({ path: `${SNAPSHOT_DIRECTORY}/${name}`, directory: Directory.Data }).catch(() => {})
}
