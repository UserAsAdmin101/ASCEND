import { describe, expect, it } from 'vitest'
import { SORTED_SUBJECTS, SUBJECT_META, loadSubject, type Check, type Lesson, type Subject } from '../../src/content'
import { validateSubjects } from '../../src/content/validate'
import type { ReviewCard } from '../../src/database/schema'
import {
  dueCards,
  dueForStep,
  initialStep,
  isCorrect,
  nextSchedule,
  normalizeAnswer,
} from '../../src/services/calculations/learning'

describe('lesson content', () => {
  it('every shipped subject passes the content rules', async () => {
    const subjects = (await Promise.all(SORTED_SUBJECTS.map((s) => loadSubject(s.id)))).filter(
      (s): s is Subject => s !== undefined,
    )
    expect(subjects).toHaveLength(SUBJECT_META.length)
    expect(validateSubjects(subjects)).toEqual([])
  })
  it('the eager subject list matches the modules it names', async () => {
    for (const meta of SUBJECT_META) {
      const subject = await loadSubject(meta.id)
      expect(subject).toBeDefined()
      expect({ id: subject!.id, title: subject!.title, summary: subject!.summary, order: subject!.order }).toEqual({
        id: meta.id,
        title: meta.title,
        summary: meta.summary,
        order: meta.order,
      })
      expect(subject!.courses.reduce((n, course) => n + course.lessons.length, 0)).toBe(meta.lessons)
    }
  })
  it('preserves original guitar lesson URLs while adding both practice tracks', async () => {
    const guitar = await loadSubject('guitar')
    const singing = await loadSubject('singing')
    expect(guitar?.courses[0]?.lessons.map((entry) => entry.id)).toEqual([
      'guitar/open-chords/standard-tuning',
      'guitar/open-chords/c-major',
      'guitar/open-chords/g-major',
      'guitar/open-chords/bass-compass',
    ])
    expect(guitar?.courses[1]?.lessons.map((entry) => entry.id)).toEqual([
      'guitar/first-song/steady-strum',
      'guitar/first-song/chord-changes',
      'guitar/first-song/play-and-sing',
      'guitar/first-song/empty-bar',
    ])
    expect(singing?.courses[0]?.lessons.map((entry) => entry.id)).toEqual([
      'singing/first-song/match-pitch',
      'singing/first-song/steady-pulse',
      'singing/first-song/slow-alankar',
      'singing/first-song/learn-a-phrase',
      'singing/first-song/sa-echo',
    ])
  })

  it('lists subjects in order with unique ids', () => {
    const orders = SORTED_SUBJECTS.map((s) => s.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(new Set(SORTED_SUBJECTS.map((s) => s.id)).size).toBe(SORTED_SUBJECTS.length)
  })
})

const check = (over: Partial<Check> = {}): Check => ({
  id: 'q1',
  prompt: 'P',
  kind: 'text',
  answer: 'C',
  explain: 'E',
  ...over,
})

const lesson = (over: Partial<Lesson> = {}): Lesson => ({
  id: 'maths/fractions/adding',
  title: 'Adding fractions',
  summary: 'S',
  minutes: 5,
  body: 'Body',
  sources: [{ title: 'Notes', url: 'https://example.com/fractions' }],
  checkedOn: '2026-12-15',
  checks: [
    check({ id: 'q1' }),
    check({ id: 'q2', kind: 'choice', options: ['a', 'b'], answer: 'b' }),
    check({ id: 'q3', answer: 'D' }),
  ],
  ...over,
})

const subject = (over: Partial<Lesson> = {}): Subject => ({
  id: 'maths',
  title: 'Maths',
  summary: 'S',
  order: 1,
  courses: [
    {
      id: 'fractions',
      title: 'Fractions',
      summary: 'S',
      level: 'beginner',
      order: 1,
      lessons: [lesson(over)],
    },
  ],
})

describe('content rules reject broken lessons', () => {
  it('accepts a valid subject and a reference lesson with no checks', () => {
    expect(validateSubjects([subject()])).toEqual([])
    expect(validateSubjects([subject({ checks: [] })])).toEqual([])
  })
  it('catches a wrong lesson id, a bad source, minutes out of range and a bad answer', () => {
    const errors = validateSubjects([
      subject({
        id: 'science/fractions/adding',
        minutes: 40,
        sources: [{ title: 'File', url: 'ftp://example.com' }],
        checks: [check({ id: 'q1' }), check({ id: 'q2', kind: 'choice', options: ['a', 'b'], answer: 'c' })],
      }),
    ])
    expect(errors.join('\n')).toMatch(/id must start with "maths\/fractions\/"/)
    expect(errors.join('\n')).toMatch(/minutes must be a whole number/)
    expect(errors.join('\n')).toMatch(/must be an http\(s\) link/)
    expect(errors.join('\n')).toMatch(/needs 3 to 5 checks/)
    expect(errors.join('\n')).toMatch(/answer must be one of its options/)
  })
  it('catches duplicate ids and duplicate options', () => {
    const errors = validateSubjects([
      subject({
        checks: [
          check({ id: 'q1' }),
          check({ id: 'q1', kind: 'choice', options: ['a', 'a'], answer: 'a' }),
          check({ id: 'q3' }),
        ],
      }),
    ])
    expect(errors.join('\n')).toMatch(/duplicate check id/)
    expect(errors.join('\n')).toMatch(/duplicate options/)
  })
})

describe('answer matching', () => {
  it('ignores case, spacing and a final stop', () => {
    expect(normalizeAnswer('  c   e  g. ')).toBe('c e g')
    expect(isCorrect(check({ answer: 'C E G', accept: ['C, E, G'] }), 'c e g.')).toBe(true)
    expect(isCorrect(check({ answer: 'C E G', accept: ['C, E, G'] }), 'C, E, G')).toBe(true)
    expect(isCorrect(check({ answer: 'C E G' }), 'C E G!')).toBe(true)
    expect(isCorrect(check({ answer: 'C E G' }), '')).toBe(false)
    expect(isCorrect(check({ answer: 'C E G' }), 'E G C')).toBe(false)
  })
  it('needs the exact option text for a choice check', () => {
    const choice = check({ kind: 'choice', options: ['1st fret', '2nd fret'], answer: '2nd fret' })
    expect(isCorrect(choice, '2nd fret')).toBe(true)
    expect(isCorrect(choice, '2')).toBe(false)
  })
})

describe('review schedule', () => {
  it('uses the fixed five-step table', () => {
    expect(dueForStep('2026-12-15', 0)).toBe('2026-12-16')
    expect(dueForStep('2026-12-15', 1)).toBe('2026-12-18')
    expect(dueForStep('2026-12-15', 4)).toBe('2027-01-14')
    expect(initialStep(true)).toBe(1)
    expect(initialStep(false)).toBe(0)
  })
  it('moves up on Good, stays and halves on Hard, and resets on Again', () => {
    expect(nextSchedule(0, 'good', '2026-12-15')).toEqual({ step: 1, dueDate: '2026-12-18' })
    expect(nextSchedule(1, 'good', '2026-12-15')).toEqual({ step: 2, dueDate: '2026-12-22' })
    expect(nextSchedule(4, 'good', '2026-12-15')).toEqual({ step: 4, dueDate: '2027-01-14' })
    expect(nextSchedule(2, 'hard', '2026-12-15')).toEqual({ step: 2, dueDate: '2026-12-18' })
    expect(nextSchedule(4, 'hard', '2026-12-15')).toEqual({ step: 4, dueDate: '2026-12-30' })
    expect(nextSchedule(0, 'hard', '2026-12-15')).toEqual({ step: 0, dueDate: '2026-12-16' })
    expect(nextSchedule(3, 'again', '2026-12-15')).toEqual({ step: 0, dueDate: '2026-12-15' })
  })
  it('lists live cards that are due, oldest first, and hides trashed ones', () => {
    const card = (id: string, dueDate: string, deletedAt: string | null = null): ReviewCard => ({
      id,
      createdAt: `2026-12-01T00:00:0${id.slice(-1)}.000Z`,
      updatedAt: '2026-12-01T00:00:00.000Z',
      deletedAt,
      lessonId: 'guitar/open-chords/c-major',
      checkId: 'q1',
      step: 0,
      dueDate,
      reps: 0,
      lapses: 0,
      lastResult: null,
      lastReviewedAt: null,
    })
    const cards = [
      card('c2', '2026-12-16'),
      card('c1', '2026-12-15'),
      card('c3', '2026-12-20'),
      card('c4', '2026-12-15', 'x'),
    ]
    expect(dueCards(cards, '2026-12-16').map((c) => c.id)).toEqual(['c1', 'c2'])
    expect(dueCards(cards, '2026-12-14')).toEqual([])
  })
})
