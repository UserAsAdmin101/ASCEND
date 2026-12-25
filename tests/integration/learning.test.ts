import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { lessonIn, loadSubject, type Lesson, type Subject } from '../../src/content'
import { AscendDB } from '../../src/database/db'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { createRepos, type Repos } from '../../src/database/repositories'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { recordSpeakingAttempt, finishLesson, rateCard, resolveDueCards, viewLesson } from '../../src/services/learning'
import { searchAll } from '../../src/services/search'

let n = 0
let db: AscendDB
let repos: Repos
let subject: Subject
let lesson: Lesson

beforeEach(async () => {
  db = new AscendDB(`learn-${++n}`)
  await db.open()
  repos = createRepos(db)
  subject = (await loadSubject('guitar'))!
  lesson = lessonIn(subject, 'guitar/open-chords/c-major')!.lesson
})

const cardsOf = async (lessonId: string) => db.reviewCards.where('lessonId').equals(lessonId).toArray()

describe('lesson progress', () => {
  it('records a view once and keeps a done lesson done', async () => {
    const first = await viewLesson(db, lesson.id, '2026-12-15T08:00:00.000Z')
    expect(first).toMatchObject({ id: lesson.id, status: 'in_progress', completedAt: null })
    const again = await viewLesson(db, lesson.id, '2026-12-15T09:00:00.000Z')
    expect(again.firstViewedAt).toBe(first.firstViewedAt)
    await finishLesson(db, lesson, { q1: true, q2: true, q3: true }, '2026-12-15', '2026-12-15T08:10:00.000Z')
    const after = await viewLesson(db, lesson.id, '2026-12-16T08:00:00.000Z')
    expect(after.status).toBe('done')
    expect(await db.lessonProgress.count()).toBe(1)
  })

  it('finishes a lesson into one card per check with the right starting step', async () => {
    const { progress, created } = await finishLesson(
      db,
      lesson,
      { q1: true, q2: false, q3: true },
      '2026-12-15',
      '2026-12-15T08:10:00.000Z',
    )
    expect(created).toBe(3)
    expect(progress).toMatchObject({ status: 'done', completedAt: '2026-12-15T08:10:00.000Z' })
    const byCheck = new Map((await cardsOf(lesson.id)).map((card) => [card.checkId, card]))
    expect(byCheck.get('q1')).toMatchObject({ step: 1, dueDate: '2026-12-18', reps: 0, lapses: 0 })
    expect(byCheck.get('q2')).toMatchObject({ step: 0, dueDate: '2026-12-16' })
    expect(byCheck.get('q3')).toMatchObject({ step: 1, dueDate: '2026-12-18' })
  })

  it('does not reset a live card when the lesson is finished again', async () => {
    const first = await finishLesson(db, lesson, { q1: true, q2: true, q3: true }, '2026-12-15')
    const second = await finishLesson(db, lesson, { q1: false, q2: false, q3: false }, '2026-12-20')
    expect(second.created).toBe(0)
    expect(second.progress.completedAt).toBe(first.progress.completedAt)
    const cards = await cardsOf(lesson.id)
    expect(cards).toHaveLength(3)
    expect(cards.find((card) => card.checkId === 'q1')).toMatchObject({ step: 1, dueDate: '2026-12-18' })
  })
})

describe('reset through Trash', () => {
  it('trashes progress and cards together, restores them, and starts fresh when redone', async () => {
    await finishLesson(db, lesson, { q1: true, q2: true, q3: true }, '2026-12-15')
    await repos.lessonProgress.softDelete(lesson.id)
    expect(await repos.lessonProgress.get(lesson.id)).toBeUndefined()
    expect(await repos.reviewCards.due('2026-12-30')).toEqual([])
    expect((await db.reviewCards.toArray()).every((card) => card.deletedAt !== null)).toBe(true)
    expect(await db.reviewCards.count()).toBe(3)

    await repos.lessonProgress.restore(lesson.id)
    expect((await repos.lessonProgress.get(lesson.id))?.status).toBe('done')
    expect(await repos.reviewCards.due('2026-12-30')).toHaveLength(3)

    await repos.lessonProgress.softDelete(lesson.id)
    const fresh = await finishLesson(
      db,
      lesson,
      { q1: false, q2: false, q3: false },
      '2026-12-21',
      '2026-12-21T08:00:00.000Z',
    )
    expect(fresh.created).toBe(3)
    expect(fresh.progress).toMatchObject({ status: 'done', completedAt: '2026-12-21T08:00:00.000Z' })
    const cards = await cardsOf(lesson.id)
    expect(cards).toHaveLength(3)
    expect(cards.every((card) => card.deletedAt === null && card.step === 0 && card.dueDate === '2026-12-22')).toBe(
      true,
    )
  })
})

describe('review cards', () => {
  it('stores the new schedule for each rating', async () => {
    await finishLesson(db, lesson, { q1: true, q2: true, q3: true }, '2026-12-15')
    const card = (await cardsOf(lesson.id)).find((row) => row.checkId === 'q1')!
    expect(card.step).toBe(1)

    const good = await rateCard(db, card, 'good', '2026-12-18', '2026-12-18T09:00:00.000Z')
    expect(good).toMatchObject({ step: 2, dueDate: '2026-12-25', reps: 1, lapses: 0, lastResult: 'good' })
    const hard = await rateCard(db, good, 'hard', '2026-12-25')
    expect(hard).toMatchObject({ step: 2, dueDate: '2026-12-28', reps: 2, lastResult: 'hard' })
    const again = await rateCard(db, hard, 'again', '2026-12-28')
    expect(again).toMatchObject({ step: 0, dueDate: '2026-12-28', reps: 3, lapses: 1, lastResult: 'again' })
    expect((await db.reviewCards.get(card.id))?.step).toBe(0)
  })

  it('resolves due cards through shipped content and skips cards whose content is gone', async () => {
    await finishLesson(db, lesson, { q1: true, q2: false, q3: false }, '2026-12-15')
    expect(await resolveDueCards(db, '2026-12-15')).toEqual([])
    const due = await resolveDueCards(db, '2026-12-16')
    expect(due.map((item) => item.check.id).sort()).toEqual(['q2', 'q3'])
    expect(due[0]).toMatchObject({
      subjectId: 'guitar',
      subjectTitle: 'Guitar',
      courseId: 'open-chords',
      lesson: { title: lesson.title },
    })

    await repos.reviewCards.create({
      lessonId: lesson.id,
      checkId: 'gone',
      step: 0,
      dueDate: '2026-12-16',
      reps: 0,
      lapses: 0,
      lastResult: null,
      lastReviewedAt: null,
    })
    await repos.reviewCards.create({
      lessonId: 'astro/stars/intro',
      checkId: 'q1',
      step: 0,
      dueDate: '2026-12-16',
      reps: 0,
      lapses: 0,
      lastResult: null,
      lastReviewedAt: null,
    })
    const still = await resolveDueCards(db, '2026-12-16')
    expect(still).toHaveLength(2)
    expect(await db.reviewCards.count()).toBe(5)
  })
})

describe('schema 5 migration and backup', () => {
  it('upgrades a schema-4 database without losing data', async () => {
    const v4 = new Dexie('learn-mig')
    v4.version(1).stores({ settings: 'key', missions: 'id, scheduledDate, status, skillId, categoryId' })
    v4.version(4).stores({ journalEntries: 'id, date, type' })
    await v4.table('missions').add({
      id: 'm1',
      title: 'Old mission',
      scheduledDate: '2026-12-15',
      status: 'planned',
      createdAt: 'a',
      updatedAt: 'a',
      deletedAt: null,
    })
    v4.close()

    const upgraded = new AscendDB('learn-mig')
    await upgraded.open()
    try {
      expect(upgraded.verno).toBe(SCHEMA_VERSION)
      expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(5)
      expect((await upgraded.missions.get('m1'))?.title).toBe('Old mission')
      expect(await upgraded.lessonProgress.count()).toBe(0)
      expect(await upgraded.reviewCards.count()).toBe(0)
    } finally {
      upgraded.close()
    }
  })

  it('backs up progress and cards, and restores a schema-4 backup into empty learning tables', async () => {
    await finishLesson(db, lesson, { q1: true, q2: false, q3: false }, '2026-12-15')
    const fresh = JSON.parse(JSON.stringify(await createBackup(db)))
    expect(fresh.schemaVersion).toBe(SCHEMA_VERSION)
    expect(fresh.counts.lessonProgress).toBe(1)
    expect(fresh.counts.reviewCards).toBe(3)

    const old = structuredClone(fresh)
    old.schemaVersion = 4
    delete old.tables.lessonProgress
    delete old.tables.reviewCards
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(old.tables)))
    old.checksum = 'sha256:' + [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('')
    const result = await validateBackup(old, db)
    expect(result.ok, result.ok ? '' : result.errors.join('; ')).toBe(true)
    if (!result.ok) return
    await restoreBackup(db, result.backup)
    expect(await db.lessonProgress.count()).toBe(0)
    expect(await db.reviewCards.count()).toBe(0)
  })

  it('finds subjects and courses in global search', async () => {
    const subjects = await searchAll(db, 'guitar', '2026-12-15')
    expect(subjects.map((hit) => hit.kind)).toContain('Subject')
    const courses = await searchAll(db, 'open chords', '2026-12-15')
    const course = courses.find((hit) => hit.kind === 'Course')
    expect(course).toMatchObject({ label: 'Open chords', to: '/knowledge/learn/guitar' })
  })
})

it('keeps successive speaking reviews across completion and reopening', async () => {
  const id = 'speaking/test/update'
  const attempt = {
    at: new Date().toISOString(),
    language: 'en' as const,
    seconds: 24,
    target: 45,
    checked: [0],
    total: 4,
  }
  await recordSpeakingAttempt(db, id, attempt)
  expect((await viewLesson(db, id)).status).toBe('in_progress')
  await finishLesson(db, { id, checks: [] }, {}, '2026-12-25')
  const retry = { ...attempt, seconds: 40, checked: [0, 2] }
  await recordSpeakingAttempt(db, id, retry)
  db.close()
  await db.open()
  expect(await viewLesson(db, id)).toMatchObject({ status: 'done', speakingAttempts: [attempt, retry] })
  const backup = await createBackup(db)
  const validated = await validateBackup(backup, db)
  expect(validated.ok).toBe(true)
  if (!validated.ok) throw new Error('Speaking backup failed validation')
  await db.lessonProgress.clear()
  await restoreBackup(db, validated.backup)
  expect(await viewLesson(db, id)).toMatchObject({ status: 'done', speakingAttempts: [attempt, retry] })
})
