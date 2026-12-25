import { test, expect } from '@playwright/test'
test('beta feedback draft is saved on-device and can be reopened offline', async ({ page, context }) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await page.goto('/settings')
  await page.getByText('Beta feedback', { exact: true }).click()
  await page
    .getByRole('textbox', { name: 'Your feedback', exact: true })
    .fill('Fictional beta feedback: charts are useful.')
  await page.getByRole('button', { name: 'Save feedback draft', exact: true }).click()
  await expect(page.getByText('Draft saved on this device.', { exact: true })).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await page.getByText('Beta feedback', { exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Your feedback', exact: true })).toHaveValue(
    'Fictional beta feedback: charts are useful.',
  )
})
