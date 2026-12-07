import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openSeeded } from './seed'

const BASE_URL = 'http://127.0.0.1:4173'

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

  const fresh = await browser.newContext({ baseURL: BASE_URL, timezoneId: 'Asia/Kolkata', locale: 'en-IN' })
  const empty = await fresh.newPage()
  try {
    await empty.goto('/finance/accounts')
    await expect(empty.locator('#main')).toContainText('No accounts yet')

    await empty.goto('/settings/backup')
    await empty.locator('#restore-file').setInputFiles(file!)
    await expect(empty.getByText(/Backup from/)).toBeVisible()
    await empty.getByRole('button', { name: 'Restore this backup' }).click()
    await empty.getByRole('button', { name: 'Replace and restore' }).click()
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

  const fresh = await browser.newContext({ baseURL: BASE_URL, timezoneId: 'Asia/Kolkata', locale: 'en-IN' })
  const empty = await fresh.newPage()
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

    await empty.getByRole('button', { name: 'Restore this backup' }).click()
    await empty.getByRole('button', { name: 'Replace and restore' }).click()
    await expect(empty.getByText(/Backup restored/)).toBeVisible()

    await empty.goto('/finance/accounts')
    await expect(empty.locator('#main')).toContainText('₹13,250.00')
  } finally {
    await fresh.close()
  }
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
