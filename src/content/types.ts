/**
 * Lesson content model (docs/LEARNING-KB.md). Content is code, not user data:
 * it ships in the app bundle and never enters IndexedDB or a backup. Only the
 * progress row and the review cards for a lesson are stored on the device.
 */
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced'
export type CheckKind = 'choice' | 'text'

export interface Check {
  /** Stable slug, unique inside the lesson. Never reuse it for another question. */
  id: string
  prompt: string
  kind: CheckKind
  /** Required for `choice`: 2 to 5 options. Ignored for `text`. */
  options?: string[]
  /** For `choice`: the exact text of the right option. For `text`: the expected short answer. */
  answer: string
  /** Only for `text`: other answers that also count as right. */
  accept?: string[]
  explain: string
}

export interface LessonSource {
  title: string
  url: string
}

interface SpeakingScript {
  prompt: string
  outline: string
  model: string
  phrase: string
  checks: string[]
  retry: string
}

export interface SpeakingDrill {
  scene?: string[][]
  book?: { title: string; author: string; url: string; idea: Record<'en' | 'hi', string> }
  seconds: number
  en: SpeakingScript
  hi: SpeakingScript
}

export interface Lesson {
  speaking?: SpeakingDrill
  /** Full stable id: `subject/course/lesson`. */
  id: string
  title: string
  summary: string
  /** Minutes to read and answer the checks, 3 to 10. */
  minutes: number
  /** Small Markdown subset: paragraphs, bold, inline code, bullets, `##` headings and fenced code. */
  body: string
  sources: LessonSource[]
  /** Date `YYYY-MM-DD` when the facts were last checked. */
  checkedOn: string
  /** 3 to 5 questions, or none for a reference-only lesson. */
  checks: Check[]
}

export interface Course {
  /** Stable slug, unique inside the subject. */
  id: string
  title: string
  summary: string
  level: CourseLevel
  order: number
  lessons: Lesson[]
}

export interface Subject {
  /** Stable slug: `guitar`, `maths`, ... */
  id: string
  title: string
  summary: string
  order: number
  courses: Course[]
}
