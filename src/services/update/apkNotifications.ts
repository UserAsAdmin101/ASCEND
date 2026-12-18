import type { AscendDB } from '../../database/db'
import { getSetting, setSetting } from '../../database/settings'
import { isNativeApp } from '../../lib/platform'

export const APK_NOTIFICATIONS_KEY = 'apkUpdateNotificationsEnabled'
export const APK_NOTIFIED_KEY = 'apkUpdateNotificationVersionCode'
export const APK_UPDATE_URI = 'ascend://updates'

type Notice = { version: string; versionCode: number }
type NotificationBridge = {
  requestDisplay(): Promise<{ allowed: boolean }>
  post(notice: Notice): Promise<{ posted: boolean }>
}

async function loadNotifications(): Promise<NotificationBridge | null> {
  if (!isNativeApp()) return null
  const { registerPlugin } = await import('@capacitor/core')
  const native = registerPlugin<NotificationBridge>('UpdateNotifications')
  return { requestDisplay: () => native.requestDisplay(), post: (notice) => native.post(notice) }
}

export async function requestApkNotificationPermission(
  bridge?: NotificationBridge | null,
): Promise<'allowed' | 'denied' | 'unsupported'> {
  const native = bridge === undefined ? await loadNotifications() : bridge
  if (!native) return 'unsupported'
  try {
    return (await native.requestDisplay()).allowed ? 'allowed' : 'denied'
  } catch {
    // An auto-updated web bundle might be running on an older native shell.
    return 'unsupported'
  }
}

const posting = new Set<number>()
/** An app-foreground check can notify locally, only after opt-in and once per release. */
export async function maybePostApkNotification(
  database: AscendDB,
  notice: Notice,
  bridge?: NotificationBridge | null,
): Promise<boolean> {
  if (posting.has(notice.versionCode)) return false
  posting.add(notice.versionCode)
  try {
    const [enabled, notified] = await Promise.all([
      getSetting(database, APK_NOTIFICATIONS_KEY, false),
      getSetting(database, APK_NOTIFIED_KEY, 0),
    ])
    if (!enabled || notice.versionCode <= notified) return false
    const native = bridge === undefined ? await loadNotifications() : bridge
    if (!native || !(await native.post(notice)).posted) return false
    await setSetting(database, APK_NOTIFIED_KEY, notice.versionCode)
    return true
  } catch {
    return false
  } finally {
    posting.delete(notice.versionCode)
  }
}
