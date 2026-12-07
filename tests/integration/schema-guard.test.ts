import { describe, expect, it } from 'vitest'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { readStoredSchemaVersion, schemaCheck } from '../../src/pwa/schemaGuard'

let n = 0

function seedDatabase(rows: { key: string; value: unknown }[], version = 5): Promise<string> {
  const name = `guard-${++n}`
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('settings', { keyPath: 'key' })
      for (const row of rows) store.put(row)
    }
    request.onsuccess = () => {
      request.result.close()
      resolve(name)
    }
    request.onerror = () => reject(request.error)
  })
}

describe('the schema guard', () => {
  it('refuses a database written by a newer version of the app', async () => {
    const name = await seedDatabase([{ key: 'schemaVersion', value: 9 }])
    const stored = await readStoredSchemaVersion(name)
    expect(stored).toBe(9)

    const check = schemaCheck(stored, 4)
    expect(check).toEqual({ app: 4, stored: 9, newer: true })
  })

  it('accepts a database at or below the app version', async () => {
    const name = await seedDatabase([{ key: 'schemaVersion', value: 4 }])
    const stored = await readStoredSchemaVersion(name)
    expect(stored).toBe(4)
    expect(schemaCheck(stored, 4).newer).toBe(false)
    expect(schemaCheck(null, 4).newer).toBe(false)
  })

  it('defaults to the code version and reports nothing to compare when no database exists', async () => {
    expect(schemaCheck(null).app).toBe(SCHEMA_VERSION)
    expect(await readStoredSchemaVersion('never-created')).toBeNull()
  })

  it('does not create a database just to look at it', async () => {
    const name = `guard-${++n}`
    await readStoredSchemaVersion(name)
    const databases = await indexedDB.databases()
    expect(databases.some((entry) => entry.name === name)).toBe(false)
  })

  it('returns nothing when the version was never written', async () => {
    const name = await seedDatabase([{ key: 'theme', value: 'dark' }])
    expect(await readStoredSchemaVersion(name)).toBeNull()
  })
})
