import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

/** V080-012: create a goal, link a project, add a linked mission and see progress. */
test('a goal traces through a project, a mission and its dashboard progress', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)

  await page.goto('/career/goals')
  await page.getByRole('button', { name: 'Add life goal' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Goal', { exact: true }).fill('Run a marathon')
  await dialog.getByRole('button', { name: 'Save goal' }).click()
  await expect(page.locator('#main')).toContainText('Run a marathon')

  await page.goto('/career/projects')
  await page.getByRole('button', { name: 'Add project' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Project').fill('Marathon training plan')
  await dialog.getByLabel('Life goal (optional)').selectOption({ label: 'Run a marathon' })
  await dialog.getByRole('button', { name: 'Add project' }).click()
  const main = page.locator('#main')
  await expect(main).toContainText('Marathon training plan')
  await expect(main).toContainText('Why: Run a marathon')

  await page.goto('/missions/today')
  await page.getByRole('button', { name: 'Add mission' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title', { exact: true }).fill('Morning long run')
  await dialog.getByLabel('Life goal (optional)').selectOption({ label: 'Run a marathon' })
  await dialog.getByRole('button', { name: 'Add mission' }).click()
  await expect(page.locator('#main')).toContainText('Morning long run')

  const row = page.locator('#main li', { hasText: 'Morning long run' })
  await row.getByRole('button', { name: 'Finish' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Time spent (minutes)').fill('40')
  await dialog.getByRole('button', { name: 'Complete mission' }).click()
  // The seeded day already has a completed mission. Wait for this mission's
  // own committed completion before navigating away from the async dialog.
  await expect(row.getByRole('button', { name: 'Reopen', exact: true })).toBeVisible()
  await expect(row).toContainText('40 min')

  await page.goto('/dashboard')
  const card = page.getByRole('region', { name: 'Goal progress' })
  await expect(card).toContainText('Run a marathon')
  const marathon = card.getByRole('listitem').filter({
    has: page.getByRole('link', { name: 'Run a marathon', exact: true }),
  })
  await expect(marathon).toContainText('1 of 1')
  await card.getByRole('link', { name: 'Run a marathon' }).click()
  await expect(page).toHaveURL(/\/career\/goals\//)
  await expect(page.locator('#main')).toContainText('Marathon training plan')
  await expect(page.locator('#main')).toContainText('Morning long run')
  expect(errors).toEqual([])
})

test('an empty profile shows the goal empty states', async ({ page }) => {
  const errors = watchForErrors(page)
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Skip setup' }).click()

  const card = page.getByRole('region', { name: 'Goal progress' })
  await expect(card).toContainText('No active life goals')

  await page.goto('/career/goals')
  await expect(page.locator('#main')).toContainText('No life goals yet')
  expect(errors).toEqual([])
})
