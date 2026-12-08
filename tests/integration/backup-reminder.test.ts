import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { countRecords } from '../../src/database/records'
import { createRepos } from '../../src/database/repositories'
import { getSetting, setSetting } from '../../src/database/settings'
import { recordBackupMade } from '../../src/services/backup/backup'
import {
  QUIET_FIRST_DAYS,
  REMIND_AFTER_DAYS,
  REMIND_AFTER_RECORDS,
  SNOOZE_DAYS,
  backupReminder,
  nextSnoozeEnd,
  reminderMessage,
  type ReminderInput,
} from '../../src/services/backup/reminder'

/** The pinned day the E2E suite runs on, so "today" is the same here. */
const NOW = new Date('2026-12-07T09:30:00+05:30')

const input = (over: Partial<ReminderInput> = {}): ReminderInput => ({
  now: NOW,
  firstUsedAt: '2026-11-01T00:00:00.000Z',
  lastBackupAt: null,
  snoozedUntil: null,
  records: 20,
  recordsAtLastBackup: 0,
  ...over,
})

describe('backup reminder rules', () => {
  it('stays quiet when there is nothing to lose yet', () => {
    expect(backupReminder(input({ records: 0 }))).toEqual({ show: false, reason: 'no-data' })
  })

  it('gives a new install a quiet first week', () => {
    const early = backupReminder(input({ firstUsedAt: '2026-12-03T00:00:00.000Z' }))
    expect(early).toEqual({ show: false, reason: 'settling-in' })

    // A week in, the quiet period is over, but the fortnight rule still governs.
    const weekIn = backupReminder(input({ firstUsedAt: '2026-11-30T00:00:00.000Z' }))
    expect(weekIn).toEqual({ show: false, reason: 'recent-backup' })

    const settled = backupReminder(input({ firstUsedAt: '2026-11-20T00:00:00.000Z' }))
    expect(settled.show).toBe(true)
    expect(QUIET_FIRST_DAYS).toBe(7)
  })

  it('nudges someone who has never backed up once the week is over', () => {
    const decision = backupReminder(input())
    expect(decision).toMatchObject({ show: true, never: true, daysSinceBackup: 36 })
  })

  it('leaves a recent backup alone', () => {
    const decision = backupReminder(
      input({ lastBackupAt: '2026-12-05T00:00:00.000Z', records: 20, recordsAtLastBackup: 20 }),
    )
    expect(decision).toEqual({ show: false, reason: 'recent-backup' })
  })

  it('nudges once the backup is two weeks old', () => {
    const decision = backupReminder(
      input({ lastBackupAt: '2026-11-20T00:00:00.000Z', records: 20, recordsAtLastBackup: 20 }),
    )
    expect(decision).toMatchObject({ show: true, never: false, daysSinceBackup: 17, newRecords: 0 })
    expect(REMIND_AFTER_DAYS).toBe(14)
  })

  it('nudges early when enough new records have been added', () => {
    const many = backupReminder(
      input({ lastBackupAt: '2026-12-06T00:00:00.000Z', records: REMIND_AFTER_RECORDS, recordsAtLastBackup: 0 }),
    )
    expect(many).toMatchObject({ show: true, newRecords: REMIND_AFTER_RECORDS })

    const fewer = backupReminder(
      input({ lastBackupAt: '2026-12-06T00:00:00.000Z', records: REMIND_AFTER_RECORDS - 1, recordsAtLastBackup: 0 }),
    )
    expect(fewer.show).toBe(false)
  })

  it('does not go negative when records were deleted since the backup', () => {
    const decision = backupReminder(
      input({ lastBackupAt: '2026-12-06T00:00:00.000Z', records: 5, recordsAtLastBackup: 40 }),
    )
    expect(decision).toEqual({ show: false, reason: 'recent-backup' })
  })

  it('honours a snooze and comes back when it ends', () => {
    const during = backupReminder(input({ snoozedUntil: '2026-12-10T00:00:00.000Z' }))
    expect(during).toEqual({ show: false, reason: 'snoozed' })

    const after = backupReminder(input({ snoozedUntil: '2026-12-01T00:00:00.000Z' }))
    expect(after.show).toBe(true)
  })

  it('ignores a damaged snooze value instead of hiding forever', () => {
    expect(backupReminder(input({ snoozedUntil: 'not-a-date' })).show).toBe(true)
  })

  it('gives the same answer in two timezones', () => {
    const kolkata = backupReminder(
      input({
        now: new Date('2026-12-07T09:30:00+05:30'),
        lastBackupAt: '2026-11-20T05:00:00+05:30',
        recordsAtLastBackup: 20,
      }),
    )
    const losAngeles = backupReminder(
      input({
        now: new Date('2026-12-06T20:00:00-08:00'),
        lastBackupAt: '2026-11-19T15:30:00-08:00',
        recordsAtLastBackup: 20,
      }),
    )
    expect(losAngeles).toEqual(kolkata)
  })

  it('snoozes for a week from now', () => {
    expect(nextSnoozeEnd(new Date('2026-12-07T00:00:00.000Z'))).toBe('2026-12-14T00:00:00.000Z')
    expect(SNOOZE_DAYS).toBe(7)
  })

  it('says what happened in plain words', () => {
    expect(reminderMessage({ show: true, never: true, daysSinceBackup: 36, newRecords: 20 })).toMatch(
      /have not backed up yet\. 20 records live only in this browser/,
    )
    expect(reminderMessage({ show: true, never: true, daysSinceBackup: 36, newRecords: 1 })).toBe(
      'You have not backed up yet. 1 record lives only in this browser, and clearing site data removes it.',
    )
    expect(reminderMessage({ show: true, never: false, daysSinceBackup: 1, newRecords: 0 })).toBe(
      'Your last backup was 1 day ago.',
    )
    expect(reminderMessage({ show: true, never: false, daysSinceBackup: 21, newRecords: 1 })).toBe(
      'Your last backup was 21 days ago. 1 record has been added since then.',
    )
  })
})

describe('recording a backup', () => {
  let n = 0
  let db: AscendDB
  beforeEach(async () => {
    db = new AscendDB(`test-reminder-${++n}`)
    await db.open()
  })

  it('stores when it happened and how many records it covered', async () => {
    const repos = createRepos(db)
    await repos.missions.create({
      title: 'Subnetting drill',
      description: '',
      categoryId: null,
      skillId: null,
      templateId: null,
      scheduledDate: '2026-11-16',
      status: 'planned',
      priority: 'medium',
      estimateMin: 30,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })

    await recordBackupMade(db)

    expect(await getSetting<string | null>(db, 'lastBackupAt', null)).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(await getSetting<number>(db, 'recordsAtLastBackup', 0)).toBe(1)
  })

  it('counts the records you made, not settings or the seeded category lists', async () => {
    const repos = createRepos(db)
    await setSetting(db, 'theme', 'dark')
    await repos.categories.create({ name: 'Networking', type: 'mission' })
    await repos.categories.create({ name: 'Food', type: 'expense' })
    // A fresh install with nothing typed in has nothing at risk.
    expect(await countRecords(db)).toBe(0)

    await repos.missions.create({
      title: 'Subnetting drill',
      description: '',
      categoryId: null,
      skillId: null,
      templateId: null,
      scheduledDate: '2026-11-16',
      status: 'planned',
      priority: 'medium',
      estimateMin: 30,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })

    expect(await countRecords(db)).toBe(1)
    await recordBackupMade(db)
    expect(await getSetting<number>(db, 'recordsAtLastBackup', 0)).toBe(1)
  })
})
