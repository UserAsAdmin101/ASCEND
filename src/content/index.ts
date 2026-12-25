import type { Check, Course, Lesson, Subject } from './types'

export * from './types'

export interface SubjectMeta {
  id: string
  title: string
  summary: string
  order: number
  /** How many lessons the subject has. Kept here so the subject list loads no lesson text. */
  lessons: number
  load: () => Promise<Subject>
}

/**
 * The subject list (docs/LEARNING-KB.md). Titles and counts are eager, so the
 * Learn screen renders with no lesson text loaded; each subject is a separate
 * chunk that loads when it is opened. A test checks that every entry matches
 * the module it names.
 */
export const SUBJECT_META: SubjectMeta[] = [
  {
    id: 'guitar',
    title: 'Guitar',
    summary: 'Play open chords, barre F, fingerpick and build a first solo alongside your singing.',
    order: 1,
    lessons: 29,
    load: () => import('../../content/guitar').then((m) => m.guitar),
  },
  {
    id: 'singing',
    title: 'Hindustani Singing',
    summary: 'Develop Sa, voice control, falsetto and vibrato, then explore Teentaal, gamak and taan.',
    order: 2,
    lessons: 23,
    load: () => import('../../content/singing').then((m) => m.singing),
  },
  {
    id: 'speaking',
    title: 'Speaking & Communication',
    summary: 'Practice IT updates, meetings and interviews in business English and Hindi · हिन्दी में भी अभ्यास करें।',
    order: 3,
    lessons: 9,
    load: () => import('../../content/speaking').then((m) => m.speaking),
  },
  {
    id: 'book-lab',
    order: 4,
    title: 'Book Lab',
    summary: 'Four books, nineteen conversations · काम की बातचीत का अभ्यास',
    lessons: 40,
    load: () => import('../../content/book-lab').then((m) => m.bookLab),
  },
]

export const SORTED_SUBJECTS: SubjectMeta[] = [...SUBJECT_META].sort((a, b) => a.order - b.order)

const cache = new Map<string, Promise<Subject>>()

/** Loads one subject's lessons on demand. The result is cached after the first load. */
export function loadSubject(id: string): Promise<Subject | undefined> {
  const meta = SUBJECT_META.find((s) => s.id === id)
  if (!meta) return Promise.resolve(undefined)
  let pending = cache.get(id)
  if (!pending) {
    pending = meta.load()
    cache.set(id, pending)
  }
  return pending
}

/** The subject id inside a full lesson id: `guitar/open-chords/c-major` -> `guitar`. */
export const subjectIdOfLesson = (lessonId: string): string => lessonId.split('/')[0] ?? ''

/** The lesson slug inside a full lesson id: `guitar/open-chords/c-major` -> `c-major`. */
export const lessonSlugOf = (lessonId: string): string => lessonId.split('/')[2] ?? ''

/** Finds a course and its lesson by full lesson id. */
export function lessonIn(subject: Subject, lessonId: string): { course: Course; lesson: Lesson } | undefined {
  for (const course of subject.courses) {
    const lesson = course.lessons.find((l) => l.id === lessonId)
    if (lesson) return { course, lesson }
  }
  return undefined
}

export function checkIn(lesson: Lesson, checkId: string): Check | undefined {
  return lesson.checks.find((c) => c.id === checkId)
}

/** The next lesson in reading order, across course boundaries, or undefined at the end. */
export function nextLessonIn(subject: Subject, lessonId: string): Lesson | undefined {
  const lessons = [...subject.courses].sort((a, b) => a.order - b.order).flatMap((c) => c.lessons)
  const at = lessons.findIndex((l) => l.id === lessonId)
  return at === -1 ? undefined : lessons[at + 1]
}
