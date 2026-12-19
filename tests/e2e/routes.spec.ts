import { expect, test } from '@playwright/test'
import { openSeeded, ROUTES, watchForErrors } from './seed'

/** Plan task A2: every route renders, with no console error or uncaught exception. */
test('every route renders without console errors', async ({ page }) => {
  // Allow for a full page load per route on a busy machine. Keep per-assertion limits unchanged.
  test.setTimeout(90_000)
  const errors = watchForErrors(page)
  await openSeeded(page)

  for (const route of ROUTES) {
    await page.goto(route)
    const main = page.locator('#main')
    await expect(main, `main region on ${route}`).toBeVisible()
    await expect(main.locator('h1, h2, h3').first(), `heading on ${route}`).toBeVisible()
    expect(new URL(page.url()).pathname, `path after visiting ${route}`).toBe(route)
    expect(errors.splice(0), `console errors on ${route}`).toEqual([])
  }
})

test('an unknown route falls back to the dashboard', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)
  await page.goto('/does-not-exist')
  await expect(page).toHaveURL(/\/dashboard$/)
  expect(errors).toEqual([])
})
