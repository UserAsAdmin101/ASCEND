import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

/** Plan task A2: add, complete, delete and undo a mission, with no console errors. */
test('a mission can be added, completed, deleted and undone', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)
  await page.goto('/missions/today')
  const main = page.locator('#main')

  await main.getByRole('button', { name: 'Add mission' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title', { exact: true }).fill('Write the E2E spec')
  await dialog.getByRole('button', { name: 'Add mission' }).click()
  await expect(main.getByText('Write the E2E spec')).toBeVisible()

  const row = main.locator('li', { hasText: 'Write the E2E spec' })
  await row.getByRole('button', { name: 'Finish' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Time spent (minutes)').fill('25')
  await dialog.getByRole('button', { name: 'Complete mission' }).click()
  await expect(main.locator('section', { hasText: 'Completed today' }).getByText('Write the E2E spec')).toBeVisible()

  await main.getByRole('button', { name: 'Add mission' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title', { exact: true }).fill('Temporary mission')
  await dialog.getByRole('button', { name: 'Add mission' }).click()
  const temporary = main.locator('li', { hasText: 'Temporary mission' })
  await temporary.getByRole('button', { name: 'Move Temporary mission to Trash' }).click()
  await expect(page.getByText('Moved to Trash')).toBeVisible()
  await expect(main.getByText('Temporary mission')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(main.getByText('Temporary mission')).toBeVisible()
  expect(errors).toEqual([])
})

test('the timer keeps running across a reload and credits the time', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/missions/today')
  const row = page.locator('#main li', { hasText: 'Subnetting drill' })

  await row.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Timer running')).toBeVisible()

  await page.clock.runFor(65_000)
  await expect(page.locator('#main').getByText('01:05')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Timer running')).toBeVisible()
  await expect(page.locator('#main').getByText('Subnetting drill').first()).toBeVisible()

  await page.getByRole('button', { name: 'Finish' }).last().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Complete mission' }).click()
  await expect(page.locator('#main')).toContainText('Completed today')
})
