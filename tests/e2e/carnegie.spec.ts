import { test, expect } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'
import { bookLab } from '../../content/book-lab'
test.use({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true })
test('ten Carnegie conversations work offline and retain goals', async ({ page }) => {
  test.setTimeout(200000)
  const errors = watchForErrors(page)
  await openSeeded(page)
  const home = '/knowledge/learn/book-lab?track=friends'
  await page.goto(home)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.context().setOffline(true)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const links = page.locator('a[href*="/friends/"]')
  await expect(links).toHaveCount(10)
  for (const [i, l] of bookLab.courses[0]!.lessons.entries()) {
    await links.nth(i).click()
    const s = l.speaking!,
      r = s.scene!,
      n = i % 2 ? 4 : 1
    await expect(page.getByText('Book idea', { exact: true })).toBeVisible()
    await expect(page.getByText(s.en.model)).toHaveCount(0)
    await click(r[n]![0]!)
    await expect(page.getByText(r[n + 1]![0]!)).toBeVisible()
    await click('Start speaking')
    await click('Finish speaking')
    await expect(page.getByText(s.en.model)).toBeVisible()
    await click('Try a new situation')
    await click('हिन्दी')
    await expect(page.getByText(r[7]![1]!)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
    await click('बोलना शुरू करें')
    await click('बोलना समाप्त करें')
    await page.getByRole('checkbox').first().check()
    await page.getByRole('radio').first().check()
    await click('लक्ष्य सहेजें और पाठ पूरा करें')
    await expect(page.getByText('आज इसे आज़माएँ')).toBeVisible()
    if (!i) {
      await page.reload()
      await expect(page.getByText('आज इसे आज़माएँ')).toBeVisible()
    }
    await page.goto(home)
  }
  await expect(page.getByText(/10\s*\/\s*10/).first()).toBeVisible()
  expect(errors).toEqual([])
})
