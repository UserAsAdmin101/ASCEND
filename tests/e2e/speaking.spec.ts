import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

test.use({ viewport: { width: 390, height: 844 } })
test('practice an update, retry in Hindi and reopen local progress', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)
  await page.goto('/knowledge/learn')
  const subject = page.getByRole('link', { name: /Speaking & Communication/ })
  await subject.click()
  await expect(page.getByText(/Return to Sa|Music Room/)).toHaveCount(0)
  await expect(page.getByText('Guided practice and audio')).toHaveCount(0)
  await page.getByRole('link', { name: /Give an IT issue update/ }).click()
  await expect(page.getByText('Hear this exercise')).toHaveCount(0)
  await expect(page.getByText(/Play here|Return to Sa|Music Room/)).toHaveCount(0)
  await page.getByText('Model response').click()
  await expect(page.getByText(/Since 10:15 this morning/)).toBeVisible()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Start speaking').click()
  await expect(button('हिन्दी')).toBeDisabled()
  await page.clock.fastForward(46000)
  await button('Finish speaking').click()
  await expect(page.getByRole('timer')).toContainText('/ 45 seconds')
  await page.getByRole('checkbox').first().check()
  await button('Retry').click()
  await page.clock.fastForward(2000)
  await button('Finish speaking').click()
  await expect(page.getByRole('checkbox').first()).not.toBeChecked()
  await button('हिन्दी').click()
  await page.getByText('नमूना जवाब').click()
  await expect(page.getByText(/आज सुबह सवा दस बजे से/)).toBeVisible()
  await button('बोलना शुरू करें').click()
  await page.clock.fastForward(2000)
  await button('बोलना समाप्त करें').click()
  await expect(page.getByRole('checkbox')).toHaveCount(4)
  await button('पाठ पूरा करें').click()
  await expect(page.getByText('पाठ पूरा हुआ')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  await page.reload()
  await expect(page.getByText('Practiced', { exact: true })).toBeVisible()
  await expect(page.getByText(/Attempts · 2/)).toBeVisible()
  await expect(page.getByText(/1\/4 → 0\/4/)).toBeVisible()
  await button('हिन्दी').click()
  await expect(page.getByText(/प्रयास · 1/)).toBeVisible()
  await page.getByRole('link', { name: /Next lesson/ }).click()
  await expect(page.getByRole('heading', { name: 'Clarify a request' })).toBeVisible()
  await page.goto('/knowledge/learn')
  await expect(subject).toContainText('1 of 9 lessons done')
  expect(errors).toEqual([])
})

test('music subjects retain their practice and audio controls', async ({ page }) => {
  await openSeeded(page)
  for (const [subject, check, lesson] of [
    ['guitar', 'Clean chord changes', 'open-chords/c-major'],
    ['singing', 'Return to Sa', 'first-song/match-pitch'],
  ] as const) {
    await page.goto('/knowledge/learn/' + subject)
    await expect(page.getByText('Guided practice and audio')).toBeVisible()
    await expect(page.getByRole('heading', { name: new RegExp(check) })).toBeVisible()
    await page.goto('/knowledge/learn/' + subject + '/' + lesson)
    await expect(page.getByText('Hear this exercise')).toBeVisible()
    await expect(page.getByText('Play here')).toBeVisible()
  }
})
