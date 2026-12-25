import { expect, it } from 'vitest'
import { bookLab } from '../../content/book-lab'
it('has four stable book tracks with paired original bilingual exercises', () => {
  expect(bookLab.courses.map((t) => t.id)).toEqual(['friends', 'human-nature', 'sell-or-be-sold', 'social-influence'])
  for (const course of bookLab.courses) {
    expect(course.lessons).toHaveLength(10)
    for (const lesson of course.lessons) {
      const drill = lesson.speaking!
      expect(drill.book?.author).toBe(course.summary)
      expect(drill.book?.title).toBe(course.title)
      expect(drill.book?.url).toMatch(
        /^https:\/\/(www\.simonandschuster\.com|www\.penguinrandomhouse\.com|grantcardone\.com)\//,
      )
      expect(lesson.checks).toEqual([])
      for (const lang of ['en', 'hi'] as const) {
        const script = drill[lang]
        expect(script.checks.length).toBeGreaterThanOrEqual(3)
        for (const value of [
          drill.book!.idea[lang],
          script.prompt,
          script.outline,
          script.model,
          script.retry,
          script.phrase,
          ...script.checks,
        ]) {
          expect(value).toMatch(lang === 'hi' ? /[अ-ह]/ : /[a-z]/i)
        }
      }
    }
  }
})
