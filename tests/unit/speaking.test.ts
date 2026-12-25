import { expect, it } from 'vitest'
import { speaking } from '../../content/speaking'

it('ships a bilingual drill with self-review for every workplace lesson', () => {
  const lessons = speaking.courses.flatMap((c) => c.lessons)
  expect(lessons).toHaveLength(9)
  for (const lesson of lessons) {
    const drill = lesson.speaking!
    expect([30, 45, 60]).toContain(drill.seconds)
    expect(lesson.checks).toEqual([])
    for (const lang of ['en', 'hi'] as const) {
      const script = drill[lang]
      expect(script.checks.length).toBeGreaterThanOrEqual(3)
      for (const value of [
        script.prompt,
        script.outline,
        script.model,
        script.phrase,
        script.retry,
        ...script.checks,
      ]) {
        expect(value).toMatch(lang === 'hi' ? /[अ-ह]/ : /[a-z]/i)
      }
    }
  }
})
