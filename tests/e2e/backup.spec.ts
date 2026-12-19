import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openSeeded, SEED_TIME } from './seed'

/** Writes one setting through the app's own database, the way the seeded dataset does. */
async function setSetting(page: import('@playwright/test').Page, key: string, value: unknown) {
  await page.evaluate(
    async ({ key, value }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('ascend')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('settings', 'readwrite')
        tx.objectStore('settings').put({ key, value })
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { key, value },
  )
}

/** Plan task A2: a plain backup round trip into an empty browser profile. */
test('a backup restores into an empty profile', async ({ page, browser }) => {
  await openSeeded(page)
  await page.goto('/settings/backup')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup' }).click(),
  ])
  const file = await download.path()
  expect(file).toBeTruthy()

  const fresh = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
  })
  const empty = await fresh.newPage()
  // Same pinned day as the seed, or "today" rolls over and the restored missions fall off it.
  await empty.clock.install({ time: SEED_TIME })
  try {
    await empty.goto('/finance/accounts')
    await expect(empty.locator('#main')).toContainText('No accounts yet')

    await empty.goto('/settings/backup')
    await empty.locator('#restore-file').setInputFiles(file!)
    await expect(empty.getByText(/Backup from/)).toBeVisible()
    await empty.getByLabel('Password for the safety copy').fill('previous-data')
    await empty.getByRole('button', { name: 'Restore this backup' }).click()

    const [safety] = await Promise.all([
      empty.waitForEvent('download'),
      empty.getByRole('button', { name: 'Replace and restore' }).click(),
    ])
    const safetyFile = JSON.parse(await readFile((await safety.path())!, 'utf8')) as Record<string, unknown>
    expect(safetyFile.encrypted).toBe(true)
    expect(safetyFile.tables).toBeUndefined()
    expect(JSON.stringify(safetyFile)).not.toContain('HDFC Bank')

    await expect(empty.getByText(/Backup restored/)).toBeVisible()

    await empty.goto('/finance/accounts')
    await expect(empty.locator('#main')).toContainText('₹13,250.00')
    await empty.goto('/missions/today')
    await expect(empty.locator('#main')).toContainText('Subnetting drill')
  } finally {
    await fresh.close()
  }
})

test('an encrypted backup needs its password and then restores', async ({ page, browser }) => {
  await openSeeded(page)
  await page.goto('/settings/backup')

  await page.getByLabel('Protect it with a password').check()
  await page.getByLabel('Backup password').fill('subnetting-drill')
  await page.getByLabel('Confirm password').fill('subnetting-drill')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download encrypted backup' }).click(),
  ])
  const file = await download.path()
  expect(file).toBeTruthy()

  const raw = JSON.parse(await readFile(file!, 'utf8')) as Record<string, unknown>
  expect(raw.encrypted).toBe(true)
  expect(raw.tables).toBeUndefined()
  expect(JSON.stringify(raw)).not.toContain('Subnetting drill')

  const fresh = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
  })
  const empty = await fresh.newPage()
  // Same pinned day as the seed, or "today" rolls over and the restored missions fall off it.
  await empty.clock.install({ time: SEED_TIME })
  try {
    await empty.goto('/settings/backup')
    await empty.locator('#restore-file').setInputFiles(file!)
    await expect(empty.getByText('This backup is password-protected')).toBeVisible()

    await empty.getByLabel('Password', { exact: true }).fill('not-the-password')
    await empty.getByRole('button', { name: 'Unlock backup' }).click()
    await expect(empty.getByRole('alert')).toContainText('Wrong password')

    await empty.getByLabel('Password', { exact: true }).fill('subnetting-drill')
    await empty.getByRole('button', { name: 'Unlock backup' }).click()
    await expect(empty.getByText(/Backup from/)).toBeVisible()

    // The password used to unlock is reused for the safety copy, so it is never written out in the clear.
    await expect(empty.getByLabel('Password for the safety copy')).toHaveValue('subnetting-drill')
    await empty.getByRole('button', { name: 'Restore this backup' }).click()
    const [safety] = await Promise.all([
      empty.waitForEvent('download'),
      empty.getByRole('button', { name: 'Replace and restore' }).click(),
    ])
    const safetyFile = JSON.parse(await readFile((await safety.path())!, 'utf8')) as Record<string, unknown>
    expect(safetyFile.encrypted).toBe(true)
    expect(safetyFile.tables).toBeUndefined()
    expect(JSON.stringify(safetyFile)).not.toContain('HDFC Bank')

    await expect(empty.getByText(/Backup restored/)).toBeVisible()

    await empty.goto('/finance/accounts')
    await expect(empty.locator('#main')).toContainText('₹13,250.00')
  } finally {
    await fresh.close()
  }
})

test('the backup nudge appears after a fortnight and can be dismissed for a week', async ({ page }) => {
  // The section entrance fades in; audit the settled pixels, as the route audit does.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'
      document.head.append(style)
    })
  })
  await openSeeded(page)
  await page.goto('/dashboard')
  await setSetting(page, 'firstUsedAt', '2026-11-20T00:00:00.000Z')
  await setSetting(page, 'lastBackupAt', null)
  await page.goto('/dashboard')

  const nudge = page.getByLabel('Backup reminder')
  await expect(nudge).toBeVisible()
  await expect(nudge).toContainText('You have not backed up yet')

  // The banner is new UI on every section, so it gets the same axe floor as the rest.
  const audit = async () =>
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations
  expect(await audit()).toEqual([])
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await audit()).toEqual([])

  await nudge.getByRole('button', { name: 'Back up now' }).click()
  await expect(page).toHaveURL(/\/settings\/backup$/)

  await page.goto('/dashboard')
  await page.getByLabel('Backup reminder').getByRole('button', { name: 'Remind me later' }).click()
  await expect(page.getByLabel('Backup reminder')).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('Backup reminder')).toHaveCount(0)
})

test('a damaged backup is refused and leaves the data alone', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/settings/backup')
  await page.locator('#restore-file').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"ascend-backup","tables":{}}'),
  })
  await expect(page.getByRole('alert')).toContainText('not an ASCEND backup')

  await page.goto('/finance/accounts')
  await expect(page.locator('#main')).toContainText('₹13,250.00')
})
