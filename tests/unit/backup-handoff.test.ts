import { describe, expect, it } from 'vitest'
import { isBackupDelivered } from '../../src/services/backup/backup'
import { isShareCancelled, readShareResult } from '../../src/services/backup/nativeExport'

describe('backup hand-off', () => {
  it('counts a share that named the app it went to', () => {
    expect(readShareResult({ activityType: 'com.google.android.apps.docs' })).toBe('shared')
    expect(isBackupDelivered({ status: 'shared' })).toBe(true)
  })

  it('does not count an empty chooser result', () => {
    expect(readShareResult({ activityType: '' })).toBe('unconfirmed')
    expect(isBackupDelivered({ status: 'unconfirmed' })).toBe(false)
  })

  it('does not count a result with no activity at all', () => {
    expect(readShareResult({})).toBe('unconfirmed')
  })

  it('recognises the plugin cancelling the share', () => {
    expect(isShareCancelled(new Error('Share canceled'))).toBe(true)
    expect(isShareCancelled('Share canceled')).toBe(true)
    expect(isShareCancelled(new Error('only file urls are supported'))).toBe(false)
    expect(isShareCancelled(undefined)).toBe(false)
  })

  it('separates a browser download from a cancelled share', () => {
    expect(isBackupDelivered({ status: 'downloaded' })).toBe(true)
    expect(isBackupDelivered({ status: 'cancelled' })).toBe(false)
  })
})
