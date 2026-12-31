import { expect, test } from '@playwright/test'
import { openSeeded, SEED_TODAY, watchForErrors } from './seed'

/** Plan task A2: add, complete, delete and undo a mission, with no console errors. */
test('a mission can be added, completed, deleted and undone', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)
  await page.goto('/missions/today')
  const main = page.locator('#main')

  await main.getByRole('button', { name: 'Add mission' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title', { exact: true }).fill('Write the E2E spec')
  await dialog.getByRole('button', { name: 'Add mission' }).click()
  await expect(main.getByText('Write the E2E spec')).toBeVisible()

  const row = main.locator('li', { hasText: 'Write the E2E spec' })
  await row.getByRole('button', { name: 'Finish' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Time spent (minutes)').fill('25')
  await dialog.getByRole('button', { name: 'Complete mission' }).click()
  await expect(main.locator('section', { hasText: 'Completed today' }).getByText('Write the E2E spec')).toBeVisible()

  await main.getByRole('button', { name: 'Add mission' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Title', { exact: true }).fill('Temporary mission')
  await dialog.getByRole('button', { name: 'Add mission' }).click()
  const temporary = main.locator('li', { hasText: 'Temporary mission' })
  await temporary.getByRole('button', { name: 'Move Temporary mission to Trash' }).click()
  await expect(page.getByText('Moved to Trash')).toBeVisible()
  await expect(main.getByText('Temporary mission')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(main.getByText('Temporary mission')).toBeVisible()
  expect(errors).toEqual([])
})

test('the timer keeps running across a reload and credits the time', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/missions/today')
  const row = page.locator('#main li', { hasText: 'Subnetting drill' })

  await row.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Timer running')).toBeVisible()

  await page.clock.runFor(65_000)
  await expect(page.locator('#main').getByText('01:05')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Timer running')).toBeVisible()
  await expect(page.locator('#main').getByText('Subnetting drill').first()).toBeVisible()

  await page.getByRole('button', { name: 'Finish' }).last().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Complete mission' }).click()
  await expect(page.locator('#main')).toContainText('Completed today')
})

test('adaptive daily plan reserves commitments and suggests only work that fits on mobile, including offline', async ({
  page,
  context,
}) => {
  const errors = watchForErrors(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await openSeeded(page)
  // Use real seeded database rows with predictable 20, 10 and 25 minute estimates.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ascend')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const tx = db.transaction('missions', 'readwrite')
    const store = tx.objectStore('missions')
    for (const [id, estimateMin] of [
      ['mis-today-1', 20],
      ['mis-today-2', 10],
      ['mis-today-3', 25],
    ] as const) {
      const req = store.get(id)
      req.onsuccess = () => store.put({ ...req.result, estimateMin })
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  })
  await page.goto('/missions/today')
  const main = page.locator('#main')
  const minutes = main.getByRole('textbox', { name: 'Custom minutes' })
  const suggested = main.getByRole('region', { name: "Suggested for today's plan" })
  const committed = main.getByRole('region', { name: 'Committed work' })
  const summary = main.getByText(/Estimated total workload:/)
  await minutes.fill('5')
  await expect(suggested).toHaveCount(0)
  await expect(main.getByText('No additional mission fits the remaining time.', { exact: true })).toBeVisible()
  await expect(main.getByText('Nothing open to plan today.')).toHaveCount(0)
  await minutes.fill('20')
  await expect(suggested.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await suggested.getByRole('button', { name: 'Accept' }).click()
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await expect(suggested).toHaveCount(0)

  // The planner must recompute locally while the network is unavailable.
  await context.setOffline(true)
  await minutes.fill('30')
  await expect(suggested.getByRole('link', { name: 'Read OSPF chapter' })).toBeVisible()
  await expect(suggested.getByRole('link', { name: 'Gym: push day' })).toHaveCount(0)
  await expect(suggested.getByRole('link', { name: 'Subnetting drill' })).toHaveCount(0)
  await expect(summary).toContainText('Estimated total workload: 30 min')

  await minutes.fill('15')
  await expect(main.getByText(/Committed work exceeds your time budget by 5 min/)).toBeVisible()
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await expect(suggested).toHaveCount(0)
  await expect(summary).toContainText('Estimated total workload: 20 min')
  await minutes.fill('30')
  await expect(suggested.getByRole('link', { name: 'Read OSPF chapter' })).toBeVisible()
  await main.getByRole('button', { name: 'Confirm plan' }).click()
  await expect(committed.getByRole('link', { name: 'Read OSPF chapter' })).toBeVisible()
  await expect(suggested).toHaveCount(0)
  await expect(main.getByText('Plan confirmed for today: 2 missions, 30 min estimated.')).toBeVisible()
  await context.setOffline(false)

  // Acceptance and the day's explicit budget persist; completed history is untouched.
  await page.reload()
  await expect(minutes).toHaveValue('30')
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await expect(committed.getByRole('link', { name: 'Read OSPF chapter' })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Inbox zero' })).toBeVisible()
  await minutes.fill('55')
  await expect(suggested.getByRole('link', { name: 'Gym: push day' })).toBeVisible()
  await suggested.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('dialog').getByLabel('Estimate').selectOption('45')
  await page.getByRole('dialog').getByRole('button', { name: 'Save changes' }).click()
  await expect(suggested).toHaveCount(0)
  await expect(summary).toContainText('Estimated total workload: 30 min')
  await minutes.fill('75')
  await expect(suggested.getByRole('link', { name: 'Gym: push day' })).toBeVisible()
  await suggested.getByRole('button', { name: 'Skip' }).click()
  await expect(suggested).toHaveCount(0)
  await expect(committed.getByRole('link')).toHaveCount(2)
  await expect(main.getByText('Plan confirmed for today: 2 missions, 30 min estimated.')).toBeVisible()
  expect(errors).toEqual([])
})

test('daily time budget persists offline across reopen, resets on request and expires at local midnight', async ({
  page,
  context,
}) => {
  const errors = watchForErrors(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await openSeeded(page)
  // Fictional preference values, plus a malformed same-day saved override, to exercise the real fallback.
  await page.evaluate(async (day) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ascend')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const tx = db.transaction('settings', 'readwrite')
    const store = tx.objectStore('settings')
    store.put({ key: 'preferredDurations', value: [25, 45] })
    store.put({ key: 'workingHours', value: { start: '09:00', end: '09:42' } })
    store.put({ key: 'dailyTimeBudget', value: { date: day, minutes: '15', kind: 'custom' } })
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  }, SEED_TODAY)
  await page.goto('/missions/today')
  const main = page.locator('#main')
  const minutes = main.getByRole('textbox', { name: 'Custom minutes' })
  const budget = main.locator('dl[aria-label="Time budget"] > div').first().locator('dd')
  const saved = main.getByText('Time budget saved for today.', { exact: true })
  const reset = main.getByRole('button', { name: 'Use default' })
  const suggested = main.getByRole('region', { name: "Suggested for today's plan" })
  const committed = main.getByRole('region', { name: 'Committed work' })
  const warning = main.getByRole('alert')
  await expect(budget).toHaveText('10 min')
  await expect(main.getByText('Using your planning default (10 min).')).toBeVisible()
  await expect(minutes).toHaveValue('')
  await expect(reset).toBeDisabled()

  await minutes.fill('30')
  await expect(saved).toBeVisible()
  await suggested.getByRole('button', { name: 'Accept' }).click()
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()

  await context.setOffline(true)
  await minutes.fill('15')
  await expect(saved).toBeVisible()
  await expect(warning).toContainText('Committed work exceeds your time budget by 15 min')
  await expect(suggested).toHaveCount(0)
  await context.setOffline(false)
  await page.reload()
  await expect(minutes).toHaveValue('15')
  await expect(budget).toHaveText('15 min')
  await expect(warning).toContainText('Committed work exceeds your time budget by 15 min')
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()

  // Remount Today via the actual tabs rather than using only page reload.
  await main.getByRole('link', { name: 'Upcoming', exact: true }).click()
  await expect(page).toHaveURL(/\/missions\/upcoming$/)
  await main.getByRole('link', { name: 'Today', exact: true }).click()
  await expect(minutes).toHaveValue('15')
  await expect(warning).toContainText('Committed work exceeds your time budget by 15 min')

  await minutes.fill('0')
  await expect(budget).toHaveText('0 min')
  await expect(saved).toBeVisible()
  await page.reload()
  await expect(minutes).toHaveValue('0')
  await expect(warning).toContainText('Committed work exceeds your time budget by 30 min')
  // Out-of-range and non-integer inputs must not silently become a different budget.
  await minutes.fill('10000')
  await expect(minutes).toHaveValue('0')
  await minutes.fill('-15')
  await expect(minutes).toHaveValue('0')
  await minutes.fill('1.5')
  await expect(minutes).toHaveValue('0')
  await expect(budget).toHaveText('0 min')

  await reset.click()
  await expect(main.getByText('Using your planning default (10 min).')).toBeVisible()
  await expect(minutes).toHaveValue('')
  await expect(budget).toHaveText('10 min')
  await expect(warning).toContainText('Committed work exceeds your time budget by 20 min')
  await expect(committed.getByRole('link', { name: 'Subnetting drill' })).toBeVisible()
  await page.reload()
  await expect(budget).toHaveText('10 min')

  const preset = main.getByRole('button', { name: '45 min', exact: true })
  await preset.click()
  await expect(saved).toBeVisible()
  await expect(budget).toHaveText('45 min')
  await page.reload()
  await expect(preset).toHaveAttribute('aria-pressed', 'true')
  await expect(budget).toHaveText('45 min')

  // The page stays mounted across local midnight: yesterday's override and approvals no longer apply.
  await page.clock.setSystemTime(new Date('2026-12-08T00:01:00+05:30'))
  await page.clock.runFor(31_000)
  await expect(main.getByRole('heading', { name: 'Open from earlier (3)' })).toBeVisible()
  await expect(committed).toHaveCount(0)
  await expect(budget).toHaveText('25 min')
  await expect(main.getByText('Using your planning default (25 min).')).toBeVisible()
  await expect(reset).toBeDisabled()
  await expect(preset).toHaveAttribute('aria-pressed', 'false')

  // The ordinary work-window cap continues to update when there is no explicit daily override.
  await page.clock.setSystemTime(new Date('2026-12-08T09:37:00+05:30'))
  await page.clock.runFor(31_000)
  await expect(budget).toHaveText('5 min')
  await expect(main.getByText('Using your planning default (5 min).')).toBeVisible()
  expect(errors).toEqual([])
})
