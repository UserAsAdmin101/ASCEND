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
    summary: 'Learn open chords and a first song, then build strumming control and performance timing.',
    order: 1,
    lessons: 10,
    load: () => import('../../content/guitar').then((m) => m.guitar),
  },
  {
    id: 'singing',
    title: 'Hindustani Singing',
    summary: 'Build Hindi classical riyaaz from Sa and sargam to alankar, Teentaal and phrasing.',
    order: 2,
    lessons: 8,
    load: () => import('../../content/singing').then((m) => m.singing),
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
