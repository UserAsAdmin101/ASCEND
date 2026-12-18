import { expect, it, vi } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { setSetting } from '../../src/database/settings'
import { apkPromptOffer, type AvailableApk, type LastResult } from '../../src/services/update'
import {
  APK_NOTIFICATIONS_KEY,
  maybePostApkNotification,
  requestApkNotificationPermission,
} from '../../src/services/update/apkNotifications'

const apk: AvailableApk = {
  version: '0.9.0',
  versionCode: 19,
  sha256: 'a'.repeat(64),
  url: 'https://example.invalid/ascend.apk',
  size: 123,
  notes: [],
}
const last: LastResult = { status: 'needs-apk', version: '0.9.0', at: '2026-12-19T00:00:00Z' }
const old = { version: '0.8.0', versionCode: 18 }

it('prompts only for a newer successful APK check not already deferred', () => {
  expect(apkPromptOffer(apk, last, old, null)).toBe(apk)
  expect(apkPromptOffer(apk, last, old, 19)).toBeNull()
  expect(apkPromptOffer(apk, last, old, 18)).toBe(apk)
  expect(apkPromptOffer(apk, last, { version: '0.9.0', versionCode: 19 }, null)).toBeNull()
  expect(apkPromptOffer(apk, { ...last, status: 'failed' }, old, null)).toBeNull()
  expect(apkPromptOffer(apk, { ...last, version: '0.9.1' }, old, null)).toBeNull()
})

it('does not ask for permission on check, and notifies once per version only after opt-in', async () => {
  const db = new AscendDB('apk-notification-test')
  const bridge = {
    requestDisplay: vi.fn().mockResolvedValue({ allowed: false }),
    post: vi.fn().mockResolvedValue({ posted: true }),
  }
  try {
    await db.open()
    expect(await maybePostApkNotification(db, apk, bridge)).toBe(false)
    expect(bridge.post).not.toHaveBeenCalled()
    expect(bridge.requestDisplay).not.toHaveBeenCalled()
    expect(await requestApkNotificationPermission(bridge)).toBe('denied')
    await setSetting(db, APK_NOTIFICATIONS_KEY, true)
    bridge.post.mockResolvedValueOnce({ posted: false })
    expect(await maybePostApkNotification(db, apk, bridge)).toBe(false)
    expect(await maybePostApkNotification(db, apk, bridge)).toBe(true)
    expect(await maybePostApkNotification(db, apk, bridge)).toBe(false)
    expect(await maybePostApkNotification(db, { version: '0.9.1', versionCode: 20 }, bridge)).toBe(true)
    expect(bridge.post).toHaveBeenCalledTimes(3)
  } finally {
    await db.delete()
  }
})
