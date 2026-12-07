import { expect, test } from '@playwright/test'
import { openSeeded } from './seed'

/** Plan task A2: theme and density are stored settings, so they survive a reload. */
test('theme and density persist across a reload', async ({ page }) => {
  await openSeeded(page)

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  const density = page.getByRole('button', { name: 'Use compact density' })
  await density.click()
  await expect(page.getByRole('button', { name: 'Use comfortable density' })).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Use comfortable density' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})
