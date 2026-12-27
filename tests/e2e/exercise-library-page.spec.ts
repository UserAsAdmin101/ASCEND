import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 } })

test('opens exercise library only inside Training and displays all movement cards and progression paths', async ({
  page,
  context,
}) => {
  await page.goto('/dashboard')
  const skipTour = page.getByRole('button', { name: 'Skip tour', exact: true })
  if (await skipTour.isVisible()) await skipTour.click()
  const skipSetup = page.getByRole('button', { name: 'Skip setup', exact: true })
  if (await skipSetup.isVisible()) await skipSetup.click()
  await page.goto('/training')
  await page.getByRole('link', { name: 'Open exercise library' }).click()
  await expect(page).toHaveURL(/training\/library$/)
  await expect(page.getByRole('heading', { name: 'Exercise library', exact: true })).toBeVisible()
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(15)
  await expect(page.locator('[data-exercise-illustration]')).toHaveCount(15)
  await expect(page.getByRole('heading', { name: 'Planche lean', exact: true })).toBeVisible()
  await expect(page.getByText('Log in seconds, not reps').first()).toBeVisible()
  await page.getByRole('button', { name: 'Pull', exact: true }).click()
  await expect(cards).toHaveCount(5)
  await page.getByText('Progression tree', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Strict pull-up', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Strict pull-up', exact: true }).click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rect = document.getElementById('title-r4')!.getBoundingClientRect()
        return document
          .elementFromPoint(rect.left + 6, rect.top + 6)
          ?.closest('article')
          ?.getAttribute('aria-labelledby')
      }),
    )
    .toBe('title-r4')
  if ((page.viewportSize()?.height ?? 0) >= 700) {
    const layers = page.locator('.exercise-card-layer')
    expect(await layers.first().evaluate((el) => getComputedStyle(el).position)).toBe('sticky')
    const heights = await layers.evaluateAll((els) => els.map((el) => (el as HTMLElement).offsetHeight))
    expect(new Set(heights).size).toBe(1)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(
    await page
      .locator('.exercise-card-layer')
      .first()
      .evaluate((el) => getComputedStyle(el).position),
  ).not.toBe('sticky')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Exercise library', exact: true })).toBeVisible()
  await expect(cards).toHaveCount(15)
  await expect(page.locator('[data-exercise-illustration]')).toHaveCount(15)
  await page.getByRole('link', { name: 'Back to Training' }).click()
  await expect(page).toHaveURL(/training$/)
})
