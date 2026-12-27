import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 } })
test('charts and planner work offline without a separate skill tree', async ({ page, context }, testInfo) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Skip tour', exact: true }).click()
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await page.goto('/training')
  const add = page.getByRole('button', { name: 'Add 20 reps', exact: true })
  for (let i = 1; i <= 5; i++) {
    await add.click()
    await expect(page.getByText('Floor push-up · ' + 20 * i + ' reps', { exact: true }).first()).toBeVisible()
  }
  await expect(page.getByRole('group', { name: 'Last seven days exercise chart' }).getByLabel(/100 reps/)).toBeVisible()
  await page.getByText('Plan a workout', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Available time', exact: true }).selectOption('10')
  await page.getByRole('button', { name: 'Suggest workout' }).click()
  await expect(page.getByText('Balanced workout', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Edit suggested routine' }).click()
  await expect(page.getByLabel('Routine name', { exact: true })).toHaveValue('Balanced workout')
  await page.getByRole('button', { name: 'Save routine', exact: true }).click()
  await expect(page.getByText('Routine saved.', { exact: true })).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('group', { name: 'Last seven days exercise chart' }).getByLabel(/100 reps/)).toBeVisible()
  await expect(page.getByText('Balanced workout', { exact: true })).toBeVisible()
  await expect(page.getByText('Calisthenics skill trees', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Open exercise library' })).toBeVisible()
  await expect(page.getByText('Training history', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: testInfo.outputPath('training-progress.png'), fullPage: true })
})
