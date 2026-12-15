import { addDays, format, parseISO } from 'date-fns'
import type { Check } from '../../content/types'
import type { ReviewCard, ReviewResult } from '../../database/schema'

/** Wait before the next review, in days, by step (0 to 4). docs/LEARNING-KB.md section 6. */
export const STEPS = [1, 3, 7, 14, 30] as const
export const MAX_STEP = STEPS.length - 1
export const REVIEW_SESSION_LIMIT = 20

export const clampStep = (step: number): number => Math.min(MAX_STEP, Math.max(0, Math.trunc(step)))

/** Local date arithmetic on `YYYY-MM-DD` strings. */
export function addDaysTo(day: string, days: number): string {
  return format(addDays(parseISO(day), days), 'yyyy-MM-dd')
}

/** Same idea as the journal's titleKey: case, spacing and a final stop do not matter. */
export function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?…]+$/u, '')
    .trim()
}

export function isCorrect(check: Check, input: string): boolean {
  const given = normalizeAnswer(input)
  if (!given) return false
  const accepted = check.kind === 'choice' ? [check.answer] : [check.answer, ...(check.accept ?? [])]
  return accepted.some((text) => normalizeAnswer(text) === given)
}

/** A check answered right on the first try starts at step 1; anything else starts at step 0. */
export const initialStep = (firstTryRight: boolean): number => (firstTryRight ? 1 : 0)

export const dueForStep = (today: string, step: number): string => addDaysTo(today, STEPS[clampStep(step)]!)

/** The fixed rating table: Again, Hard and Good. */
export function nextSchedule(step: number, result: ReviewResult, today: string): { step: number; dueDate: string } {
  const current = clampStep(step)
  if (result === 'again') return { step: 0, dueDate: today }
  if (result === 'hard')
    return { step: current, dueDate: addDaysTo(today, Math.max(1, Math.floor(STEPS[current]! / 2))) }
  const next = Math.min(MAX_STEP, current + 1)
  return { step: next, dueDate: dueForStep(today, next) }
}

/** Live cards due on or before `today`, oldest first. */
export function dueCards(cards: ReviewCard[], today: string): ReviewCard[] {
  return cards
    .filter((card) => card.deletedAt === null && card.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt))
}
