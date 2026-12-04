import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db'
import { setSetting } from '../database/settings'

/** Reads a setting reactively. Falls back to the default while loading or when unset. */
export function useSetting<T>(key: string, fallback: T): [T, (value: T) => Promise<void>] {
  const row = useLiveQuery(() => db.settings.get(key), [key])
  const value = row === undefined ? fallback : (row.value as T)
  return [value, (next: T) => setSetting(db, key, next)]
}
