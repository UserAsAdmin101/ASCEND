import { expect, test } from '@playwright/test'
import { watchForErrors } from './seed'

test('log an exercise you already did into Missions with its category and duration, offline', async ({
  page,
  context,
}) => {
  const errors = watchForErrors(page)
  await page.clock.setFixedTime(new Date('2026-12-18T10:00:00.000Z'))
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await page.goto('/missions/today')
  const open = page.getByRole('button', { name: 'Log completed activity', exact: true })
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Log completed activity' })
  await dialog.getByLabel('What did you do?').fill('I exercised for 30 minutes')
  await expect(dialog.getByLabel('Time spent (minutes, optional)')).toHaveValue('30')
  await expect(dialog.getByLabel('Category').locator('option:checked')).toHaveText('Fitness')

  await context.setOffline(true)
  await dialog.getByRole('button', { name: 'Log activity', exact: true }).click()
  const completed = page.locator('section').filter({
    has: page.getByRole('heading', { name: /Completed today/ }),
  })
  const entry = completed.getByRole('listitem').filter({ hasText: 'I exercised' })
  await expect(entry).toHaveCount(1)
  await expect(entry).toContainText('Fitness')
  await expect(entry).toContainText('30 min')

  await context.setOffline(false)
  await page.reload()
  await expect(entry).toHaveCount(1)
  await page.goto('/missions/history')
  const record = page.getByRole('listitem').filter({ hasText: 'I exercised' })
  await expect(record).toHaveCount(1)
  await expect(record).toContainText('30 min')
  expect(errors).toEqual([])
})

test('capture suggestions can be overridden and ambiguity stays uncategorized', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await page.goto('/missions/today')
  await page.getByRole('button', { name: 'Log completed activity', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Log completed activity' })
  const activity = dialog.getByLabel('What did you do?')
  const category = dialog.getByLabel('Category')
  await activity.fill('Chatted with a friend')
  await expect(category).toHaveValue('')
  await activity.fill('I exercised for 30 minutes')
  await category.selectOption({ label: 'Calisthenics' })
  await dialog.getByLabel('Time spent (minutes, optional)').fill('45')
  await dialog.getByRole('button', { name: 'Log activity', exact: true }).click()
  const entry = page.getByRole('listitem').filter({ hasText: 'I exercised' })
  await expect(entry).toHaveCount(1)
  await expect(entry).toContainText('45 min')
  await expect(entry).toContainText('Calisthenics')
})
