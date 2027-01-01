import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

test('Plan Coach explains the next action offline without changing missions, XP or accepted work', async ({
  page,
  context,
}) => {
  const errors = watchForErrors(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await openSeeded(page)
  await page.goto('/missions/today')
  const main = page.locator('#main')
  const coach = main.getByRole('region', { name: 'Plan Coach' })
  const minutes = main.getByRole('textbox', { name: 'Custom minutes' })
  await minutes.fill('30')
  await expect(main.getByText('Time budget saved for today.')).toBeVisible()
  const readState = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('ascend')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      const tx = db.transaction(['settings', 'missions', 'xpEvents'], 'readonly')
      const read = <T>(req: IDBRequest<T>) =>
        new Promise<T>((resolve, reject) => {
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
      const result = await Promise.all([
        read(tx.objectStore('settings').get('dailyPlan')),
        read(tx.objectStore('missions').getAll()),
        read(tx.objectStore('xpEvents').getAll()),
      ])
      db.close()
      return result
    })
  const before = await readState()
  await context.setOffline(true)
  await coach.getByRole('button', { name: 'What should I do next?' }).click()
  await expect(coach).toContainText('Offline rule-based guidance')
  await expect(coach).toContainText('It is not accepted yet')
  await expect(coach.getByRole('link', { name: 'Subnetting drill' })).toHaveAttribute(
    'href',
    '/missions/mission/mis-today-1',
  )
  expect(await readState()).toEqual(before)

  await main.getByRole('region', { name: "Suggested for today's plan" }).getByRole('button', { name: 'Accept' }).click()
  await expect(coach).toContainText('Do this committed mission next')
  await minutes.fill('15')
  await expect(coach).toContainText('Review your commitments first')
  await expect(coach.getByRole('link')).toHaveCount(0)
  await minutes.fill('30')
  await expect(coach.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  const row = main
    .locator('li', { hasText: 'Subnetting drill' })
    .filter({ has: page.getByRole('combobox', { name: 'Priority for Subnetting drill' }) })
  await row.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(coach).toContainText('Review your running timer first')
  await row.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(coach).toContainText('Review your paused timer first')
  await coach.getByRole('button', { name: 'Hide guidance' }).click()
  await expect(coach.getByRole('button', { name: 'What should I do next?' })).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await context.setOffline(false)
  expect(errors).toEqual([])
})

test('Plan Coach shows no-work states and its recommended mission opens the right page', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/missions/today')
  const main = page.locator('#main')
  const coach = main.getByRole('region', { name: 'Plan Coach' })
  const minutes = main.getByRole('textbox', { name: 'Custom minutes' })
  await minutes.fill('0')
  await coach.getByRole('button', { name: 'What should I do next?' }).click()
  await expect(coach).toContainText('No work is recommended right now')
  await minutes.fill('1')
  await expect(coach).toContainText('No mission fits your available time')
  await minutes.fill('30')
  await expect(coach.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await coach.getByRole('link', { name: 'Subnetting drill' }).click()
  await expect(page).toHaveURL(/\/missions\/mission\/mis-today-1$/)
  await expect(page.locator('#main')).toContainText('Subnetting drill')
})

test('expanded Plan Coach is accessible at mobile widths in light and dark', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'
      document.head.append(style)
    })
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await openSeeded(page)
  await page.goto('/missions/today')
  const main = page.locator('#main')
  const coach = main.getByRole('region', { name: 'Plan Coach' })
  await main.getByRole('textbox', { name: 'Custom minutes' }).fill('30')
  await coach.getByRole('button', { name: 'What should I do next?' }).click()
  await expect(coach.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  const audit = async () => {
    const results = await new AxeBuilder({ page })
      .include('[aria-labelledby="plan-coach-title"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  }
  await audit()
  await coach.screenshot({ path: testInfo.outputPath('plan-coach-light.png') })
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await audit()
  await coach.screenshot({ path: testInfo.outputPath('plan-coach-dark.png') })
})
