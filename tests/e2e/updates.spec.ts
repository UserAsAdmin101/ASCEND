import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

/**
 * The browser build has no updater plugin, and Settings must say so instead of
 * pretending an update is available. The Android rules themselves are covered by
 * the unit and integration tests, because they need a native plugin.
 */

test('Settings → Updates explains that updates belong to the Android app', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)

  await page.goto('/settings/updates')
  await expect(page.getByRole('heading', { name: 'Updates', exact: true })).toBeVisible()
  await expect(page.locator('#main')).toContainText('Database schema')

  await page.getByRole('button', { name: 'Check now' }).click()
  await expect(page.locator('#main')).toContainText(
    'Updates apply to the Android app. This browser copy updates by reloading the page.',
  )
  await expect(page.locator('#main')).toContainText('The update check is the only network request ASCEND makes.')

  expect(errors).toEqual([])
})
