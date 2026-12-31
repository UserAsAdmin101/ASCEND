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
  // Personal planning preferences (V080-007): written only by explicit user choices.
  planningStyle: 'balanced' as 'balanced' | 'quick' | 'deep',
  missionSize: 'medium' as 'short' | 'medium' | 'long',
  workingHours: null as { start: string; end: string } | null,
  quietHours: null as { start: string; end: string } | null,
  priorityAreas: [] as string[],
  energyCheckIn: null as { date: string; level: 'low' | 'normal' | 'high' } | null,
  // Explicit available-time override for one local day; the user's default preferences remain unchanged.
  dailyTimeBudget: null as { date: string; minutes: number; kind: 'preset' | 'custom' } | null,
  // Daily plan confirmation (V080-011): the accepted mission ids for one local day.
  dailyPlan: null as { date: string; accepted: string[] } | null,
}
