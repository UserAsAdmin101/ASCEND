import { SCHEMA_VERSION } from '../database/migrations'

/**
 * Plan task A18: a cached shell must never run against a database it is older
 * than. Dexie refuses to open a database whose version is above the code's, so
 * this reads the recorded `schemaVersion` before anything opens the database,
 * and startup shows "update ASCEND" instead of the generic failure.
 */

export interface SchemaCheck {
  /** The schema version this page's code would open. */
  app: number
  /** What the database in this browser says, or null when it cannot be read. */
  stored: number | null
  newer: boolean
}

export function schemaCheck(stored: number | null, app: number = SCHEMA_VERSION): SchemaCheck {
  return { app, stored, newer: stored !== null && stored > app }
}

/**
 * Reads the setting without letting Dexie create or upgrade anything.
 * `indexedDB.databases()` is the only way to look before opening: without it
 * this returns null and Dexie's own version check stays the backstop.
 */
export async function readStoredSchemaVersion(name = 'ascend'): Promise<number | null> {
  const factory = globalThis.indexedDB
  if (!factory) return null
  const databases = await factory.databases?.()
  if (!databases?.some((entry) => entry.name === name)) return null

  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(name)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('the database is blocked by another tab'))
  })

  try {
    if (!database.objectStoreNames.contains('settings')) return null
    const value = await new Promise<unknown>((resolve, reject) => {
      const store = database.transaction('settings', 'readonly').objectStore('settings')
      const read = store.get('schemaVersion')
      read.onsuccess = () => resolve((read.result as { value?: unknown } | undefined)?.value)
      read.onerror = () => reject(read.error)
    })
    return typeof value === 'number' ? value : null
  } finally {
    database.close()
  }
}
