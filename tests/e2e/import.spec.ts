import { expect, test } from '@playwright/test'
import { openSeeded } from './seed'

/**
 * Plan task A2: CSV import with duplicate re-import. The seed already has the
 * 1 Dec salary, so the statement's first row must be recognised as a duplicate.
 */
const STATEMENT = [
  'Date,Description,Amount',
  '01/12/2026,Salary,5000.00',
  '04/12/2026,Coffee,-120.00',
  '05/12/2026,Books,-800.00',
].join('\n')

test('a CSV imports new rows, then the same file is recognised as duplicates', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/finance/transactions')
  const main = page.locator('#main')

  await main.getByRole('button', { name: 'Import CSV' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('#csv-file').setInputFiles({
    name: 'statement.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(STATEMENT),
  })

  await expect(dialog.getByText('2 new')).toBeVisible()
  await expect(dialog.getByText('1 possible duplicates')).toBeVisible()

  await dialog.getByRole('button', { name: 'Import 2' }).click()
  await expect(page.getByText(/Imported 2/)).toBeVisible()
  await expect(main.getByText('Coffee', { exact: true })).toBeVisible()
  await expect(main.getByText('Books', { exact: true })).toBeVisible()

  // Importing the same statement again adds nothing.
  await main.getByRole('button', { name: 'Import CSV' }).click()
  const again = page.getByRole('dialog')
  await again.locator('#csv-file').setInputFiles({
    name: 'statement.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(STATEMENT),
  })
  await expect(again.getByText('0 new')).toBeVisible()
  await expect(again.getByText('3 possible duplicates')).toBeVisible()
  await again.getByRole('button', { name: 'Import' }).click()
  await expect(again.getByRole('alert')).toContainText('nothing to import')
})
