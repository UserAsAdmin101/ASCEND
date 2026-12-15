import type { Check, Lesson, Subject } from './types'

/**
 * Content rules from docs/LEARNING-KB.md, checked by the unit tests before a
 * lesson can ship. Returns plain messages; an empty list means the content is
 * valid.
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

function validateCheck(lessonId: string, check: Check, seen: Set<string>): string[] {
  const errors: string[] = []
  const at = `${lessonId} check "${check.id}"`
  if (!SLUG.test(check.id)) errors.push(`${lessonId}: check id "${check.id}" must be a slug`)
  if (seen.has(check.id)) errors.push(`${at}: duplicate check id`)
  seen.add(check.id)
  if (!check.prompt.trim()) errors.push(`${at}: missing prompt`)
  if (!check.explain.trim()) errors.push(`${at}: missing explain`)
  if (check.kind === 'choice') {
    const options = check.options ?? []
    if (options.length < 2 || options.length > 5) errors.push(`${at}: needs 2 to 5 options`)
    if (options.some((o) => !o.trim())) errors.push(`${at}: has a blank option`)
    if (new Set(options).size !== options.length) errors.push(`${at}: has duplicate options`)
    if (!options.includes(check.answer)) errors.push(`${at}: answer must be one of its options`)
  } else if (check.kind === 'text') {
    if (!check.answer.trim()) errors.push(`${at}: missing answer`)
    if (check.accept?.some((a) => !a.trim())) errors.push(`${at}: has a blank accepted answer`)
  } else {
    errors.push(`${at}: kind must be "choice" or "text"`)
  }
  return errors
}

function validateLesson(subject: Subject, courseId: string, lesson: Lesson, seen: Set<string>): string[] {
  const errors: string[] = []
  const full = `${subject.id}/${courseId}/${lesson.id.split('/')[2] ?? ''}`
  const at = `lesson "${lesson.id}"`
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(lesson.id)) errors.push(`${at}: id must be subject/course/lesson`)
  if (lesson.id !== `${subject.id}/${courseId}/${lesson.id.split('/')[2] ?? ''}`)
    errors.push(`${at}: id must start with "${subject.id}/${courseId}/"`)
  if (seen.has(lesson.id)) errors.push(`${at}: duplicate lesson id`)
  seen.add(lesson.id)
  if (!lesson.title.trim()) errors.push(`${at}: missing title`)
  if (!lesson.summary.trim()) errors.push(`${at}: missing summary`)
  if (!Number.isInteger(lesson.minutes) || lesson.minutes < 3 || lesson.minutes > 10)
    errors.push(`${at}: minutes must be a whole number from 3 to 10`)
  if (!lesson.body.trim()) errors.push(`${at}: missing body`)
  if (lesson.sources.length === 0) errors.push(`${at}: needs at least one source`)
  for (const source of lesson.sources) {
    if (!source.title.trim()) errors.push(`${at}: a source has no title`)
    if (!/^https?:\/\//.test(source.url)) errors.push(`${at}: source "${source.title}" must be an http(s) link`)
  }
  if (!DATE.test(lesson.checkedOn) || Number.isNaN(Date.parse(lesson.checkedOn)))
    errors.push(`${at}: checkedOn must be a YYYY-MM-DD date`)
  if (lesson.checks.length > 0 && (lesson.checks.length < 3 || lesson.checks.length > 5))
    errors.push(`${at}: needs 3 to 5 checks, or none`)
  const checkIds = new Set<string>()
  for (const check of lesson.checks) errors.push(...validateCheck(full, check, checkIds))
  return errors
}

export function validateSubjects(subjects: Subject[]): string[] {
  const errors: string[] = []
  const subjectIds = new Set<string>()
  const lessonIds = new Set<string>()
  for (const subject of subjects) {
    if (!SLUG.test(subject.id)) errors.push(`subject "${subject.id}": id must be a slug`)
    if (subjectIds.has(subject.id)) errors.push(`subject "${subject.id}": duplicate id`)
    subjectIds.add(subject.id)
    if (!subject.title.trim()) errors.push(`subject "${subject.id}": missing title`)
    if (!subject.summary.trim()) errors.push(`subject "${subject.id}": missing summary`)
    if (!Number.isFinite(subject.order)) errors.push(`subject "${subject.id}": missing order`)
    if (subject.courses.length === 0) errors.push(`subject "${subject.id}": no courses`)
    const courseIds = new Set<string>()
    for (const course of subject.courses) {
      const at = `course "${subject.id}/${course.id}"`
      if (!SLUG.test(course.id)) errors.push(`${at}: id must be a slug`)
      if (courseIds.has(course.id)) errors.push(`${at}: duplicate id`)
      courseIds.add(course.id)
      if (!course.title.trim()) errors.push(`${at}: missing title`)
      if (!course.summary.trim()) errors.push(`${at}: missing summary`)
      if (!['beginner', 'intermediate', 'advanced'].includes(course.level)) errors.push(`${at}: unknown level`)
      if (!Number.isFinite(course.order)) errors.push(`${at}: missing order`)
      if (course.lessons.length === 0) errors.push(`${at}: no lessons`)
      for (const lesson of course.lessons) errors.push(...validateLesson(subject, course.id, lesson, lessonIds))
    }
  }
  return errors
}
