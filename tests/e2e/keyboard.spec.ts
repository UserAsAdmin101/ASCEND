import { expect, test } from '@playwright/test'
import { openSeeded } from './seed'

/**
 * Plan tasks A2 and A3: the keyboard-only walkthrough. Focus reaches the skip
 * link, every shortcut opens its panel, focus stays inside an open dialog, and
 * Escape closes it.
 */
test('the keyboard can reach the app and escape every dialog', async ({ page }) => {
  await openSeeded(page)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()

  await page.keyboard.press('n')
  const quickAdd = page.getByRole('dialog')
  await expect(quickAdd).toBeVisible()
  await expect(quickAdd.getByLabel('Title', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true)

  // Focus must not leave the dialog while tabbing through it.
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    const inside = await page.evaluate(() => document.activeElement?.closest('dialog') !== null)
    expect(inside, `focus left the dialog after ${i + 1} tabs`).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(quickAdd).toBeHidden()

  await page.keyboard.press('Shift+Slash')
  const shortcuts = page.getByRole('dialog')
  await expect(shortcuts).toBeVisible()
  await expect(shortcuts).toContainText('Keyboard shortcuts')
  await page.keyboard.press('Escape')
  await expect(shortcuts).toBeHidden()
})

test('number shortcuts move between sections', async ({ page }) => {
  await openSeeded(page)
  await page.keyboard.press('3')
  await expect(page).toHaveURL(/\/missions\/today$/)
  await page.keyboard.press('5')
  await expect(page).toHaveURL(/\/finance\/overview$/)
})

test('search opens from the slash key and closes with Escape', async ({ page }) => {
  await openSeeded(page)
  await page.keyboard.press('/')
  const palette = page.getByRole('dialog')
  await expect(palette).toBeVisible()
  await expect(page.getByRole('combobox').or(page.getByRole('searchbox')).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()
})
