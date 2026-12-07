import type { AscendDB } from './db'

export async function getSetting<T>(database: AscendDB, key: string, fallback: T): Promise<T> {
  const row = await database.settings.get(key)
  return row === undefined ? fallback : (row.value as T)
}

export async function setSetting(database: AscendDB, key: string, value: unknown): Promise<void> {
  await database.settings.put({ key, value })
}

export interface DashboardCardState {
  id: string
  hidden: boolean
}

export const SETTING_DEFAULTS = {
  displayName: '',
  theme: 'light' as 'dark' | 'light',
  sidebarCollapsed: false,
  timezone: 'Asia/Kolkata',
  weekStart: 1 as 0 | 1,
  currency: 'INR',
  lastBackupAt: null as string | null,
  recordsAtLastBackup: 0,
  firstUsedAt: null as string | null,
  backupNudgeSnoozedUntil: null as string | null,
}
