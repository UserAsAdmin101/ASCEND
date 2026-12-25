import { checkIn, lessonIn, loadSubject, subjectIdOfLesson, type Check, type Lesson } from '../content'
import type { AscendDB } from '../database/db'
import { restoreChecked } from '../database/integrity'
import type { SpeakingAttempt, LessonProgress, ReviewCard, ReviewResult } from '../database/schema'
import { newId } from '../lib/ids'
import { dueCards, dueForStep, initialStep, nextSchedule } from './calculations/learning'

const iso = () => new Date().toISOString()

/**
 * Records that a lesson was opened. Idempotent: an existing progress row keeps
 * its state, and a row in Trash is restored with the cards it was trashed with.
 */
export async function viewLesson(database: AscendDB, lessonId: string, now = iso()): Promise<LessonProgress> {
  const existing = await database.lessonProgress.get(lessonId)
  if (!existing) {
    const row: LessonProgress = {
      id: lessonId,
      status: 'in_progress',
      firstViewedAt: now,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }
    await database.lessonProgress.add(row)
    return row
  }
  if (existing.deletedAt !== null) {
    await restoreChecked(database, 'lessonProgress', lessonId)
    return (await database.lessonProgress.get(lessonId))!
  }
  return existing
}

export interface FinishResult {
  progress: LessonProgress
  /** Cards created or restored to a fresh schedule. Live cards keep their state. */
  created: number
}

/**
 * Marks a lesson done and gives every check a review card. A check answered
 * right on the first try starts at step 1; anything else starts at step 0.
 * Finishing the same lesson again never resets a live card.
 */
export async function finishLesson(
  database: AscendDB,
  lesson: Pick<Lesson, 'id' | 'checks'>,
  firstTry: Record<string, boolean>,
  today: string,
  now = iso(),
): Promise<FinishResult> {
  return database.transaction('rw', [database.lessonProgress, database.reviewCards], async () => {
    const existing = await database.lessonProgress.get(lesson.id)
    const base: LessonProgress = existing ?? {
      id: lesson.id,
      status: 'in_progress',
      firstViewedAt: now,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }
    // A row that came back from Trash starts a new run: its old completion date is not kept.
    const progress: LessonProgress = {
      ...base,
      status: 'done',
      completedAt: base.deletedAt === null ? (base.completedAt ?? now) : now,
      deletedAt: null,
      updatedAt: now,
    }
    await database.lessonProgress.put(progress)

    const cards = await database.reviewCards.where('lessonId').equals(lesson.id).toArray()
    const byCheck = new Map(cards.map((card) => [card.checkId, card]))
    let created = 0
    for (const check of lesson.checks) {
      const step = initialStep(firstTry[check.id] === true)
      const row = byCheck.get(check.id)
      if (!row) {
        await database.reviewCards.add({
          id: newId(),
          lessonId: lesson.id,
          checkId: check.id,
          step,
          dueDate: dueForStep(today, step),
          reps: 0,
          lapses: 0,
          lastResult: null,
          lastReviewedAt: null,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        })
        created++
      } else if (row.deletedAt !== null) {
        // Reset in Trash: start fresh under the same row (one card per check).
        await database.reviewCards.put({
          ...row,
          step,
          dueDate: dueForStep(today, step),
          reps: 0,
          lapses: 0,
          lastResult: null,
          lastReviewedAt: null,
          deletedAt: null,
          updatedAt: now,
        })
        created++
      }
    }
    return { progress, created }
  })
}

/** Applies one rating to a card and stores the new schedule. */
export async function rateCard(
  database: AscendDB,
  card: ReviewCard,
  result: ReviewResult,
  today: string,
  now = iso(),
): Promise<ReviewCard> {
  const next = nextSchedule(card.step, result, today)
  const updated: ReviewCard = {
    ...card,
    step: next.step,
    dueDate: next.dueDate,
    reps: card.reps + 1,
    lapses: card.lapses + (result === 'again' ? 1 : 0),
    lastResult: result,
    lastReviewedAt: now,
    updatedAt: now,
  }
  await database.reviewCards.put(updated)
  return updated
}

export interface DueItem {
  card: ReviewCard
  lesson: Lesson
  check: Check
  subjectId: string
  subjectTitle: string
  courseId: string
}

/**
 * The review queue: due cards whose lesson and check still exist in the
 * shipped content, oldest first. A card left over from removed content is
 * skipped, never counted and never deleted.
 */
export async function resolveDueCards(database: AscendDB, today: string): Promise<DueItem[]> {
  const rows = await database.reviewCards.where('dueDate').belowOrEqual(today).toArray()
  const cards = dueCards(rows, today)
  const subjectIds = [...new Set(cards.map((card) => subjectIdOfLesson(card.lessonId)))]
  const subjects = new Map<string, Awaited<ReturnType<typeof loadSubject>>>()
  await Promise.all(
    subjectIds.map(async (id) => {
      subjects.set(id, await loadSubject(id))
    }),
  )
  const items: DueItem[] = []
  for (const card of cards) {
    const subjectId = subjectIdOfLesson(card.lessonId)
    const subject = subjects.get(subjectId)
    if (!subject) continue
    const found = lessonIn(subject, card.lessonId)
    const check = found ? checkIn(found.lesson, card.checkId) : undefined
    if (!found || !check) continue
    items.push({
      card,
      lesson: found.lesson,
      check,
      subjectId,
      subjectTitle: subject.title,
      courseId: found.course.id,
    })
  }
  return items
}

export function recordSpeakingAttempt(database: AscendDB, lessonId: string, attempt: SpeakingAttempt) {
  return database.transaction('rw', database.lessonProgress, async () => {
    const row = await database.lessonProgress.get(lessonId)
    if (row?.deletedAt != null) throw new Error('Lesson was reset')
    await database.lessonProgress.put({
      ...(row ?? {
        id: lessonId,
        status: 'in_progress' as const,
        firstViewedAt: attempt.at,
        completedAt: null,
        createdAt: attempt.at,
        deletedAt: null,
      }),
      updatedAt: iso(),
      speakingAttempts: [...(row?.speakingAttempts ?? []), attempt],
    })
  })
}
