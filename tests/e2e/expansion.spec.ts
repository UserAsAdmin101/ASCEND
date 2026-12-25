import { test, expect } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'
import { guitar } from '../../content/guitar'
import { singing } from '../../content/singing'
import { bookLab } from '../../content/book-lab'
import { speaking } from '../../content/speaking'
test.use({ viewport: { width: 360, height: 800 } })
test('every course has a playable or bilingual new lesson offline', async ({ page }) => {
  test.setTimeout(180000)
  const errors = watchForErrors(page)
  await openSeeded(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  let lastSpeaking = ''
  let total = 0
  for (const subject of [guitar, singing, speaking, bookLab]) {
    for (const course of subject.courses) {
      for (const lesson of course.id === 'friends'
        ? course.lessons.slice(2, 3)
        : course.lessons.slice(subject.id === 'speaking' ? -3 : -1)) {
        await page.goto('/knowledge/learn/' + subject.id + (subject.id === 'book-lab' ? '?track=' + course.id : ''))
        await page.getByRole('link', { name: lesson.title, exact: false }).click()
        await expect(page.getByRole('heading', { name: lesson.title, exact: true })).toBeVisible()
        if (lesson.speaking?.scene) {
          await expect(page.getByText('Book idea')).toBeVisible()
          total++
          continue
        }
        if (lesson.speaking) {
          lastSpeaking = page.url()
          await page.getByText('Model response').click()
          await expect(page.getByText(lesson.speaking.en.model)).toBeVisible()
          await page.getByRole('button', { name: 'हिन्दी' }).click()
          await expect(page.getByText('नमूना जवाब')).toBeVisible()
          await expect(page.getByText(lesson.speaking.hi.model)).toBeVisible()
          await page.getByRole('button', { name: 'बोलना शुरू करें' }).click()
          await page.clock.fastForward(4000)
          await page.getByRole('button', { name: 'बोलना समाप्त करें' }).click()
          await expect(page.getByRole('checkbox')).toHaveCount(3)
          await page.getByRole('checkbox').first().check()
          await page.getByRole('button', { name: 'पाठ पूरा करें' }).click()
        } else {
          await page.getByRole('button', { name: 'Play here' }).click()
          await page.getByRole('button', { name: 'Stop playback' }).click()
          await expect(page.getByRole('radio')).toHaveCount(6)
          for (const check of lesson.checks) await page.getByRole('radio', { name: check.answer, exact: true }).check()
          await page.getByRole('button', { name: 'Finish lesson', exact: true }).click()
        }
        await expect(
          page.getByText(lesson.speaking ? 'Practiced' : '3 review cards scheduled', { exact: true }),
        ).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        total++
      }
    }
  }
  expect(total).toBe(19)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Book idea' })).toBeVisible()
  expect(lastSpeaking).toContain('/knowledge/learn/speaking/')
  await page.goto(lastSpeaking)
  await expect(page.getByText('Practiced', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
