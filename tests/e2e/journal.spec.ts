import { expect, test } from '@playwright/test'
import { openSeeded, SEED_TODAY } from './seed'

/**
 * Plan task A2: journal autosave and reload. Saving is debounced by 500 ms, and
 * the clock is pinned, so the spec advances it rather than waiting on the wall clock.
 */
test('a journal entry saves itself and survives a reload', async ({ page }) => {
  await openSeeded(page)
  await page.goto(`/journal/${SEED_TODAY}`)

  await page.getByLabel('Entry text').fill('Subnetting finally clicked today.')
  await page.clock.runFor(700)
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByLabel('Entry text')).toHaveValue('Subnetting finally clicked today.')
})
