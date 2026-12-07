import { expect, test } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

/**
 * Plan task A2: account, income, expense and transfer with balances checked by
 * hand. Starting point from the seed: Bank 13,250.00, Cash 1,500.00.
 */
test('accounts, income, expense and a transfer keep hand-checked balances', async ({ page }) => {
  const errors = watchForErrors(page)
  await openSeeded(page)

  await page.goto('/finance/accounts')
  const main = page.locator('#main')
  await expect(main).toContainText('₹13,250.00')
  await expect(main).toContainText('₹1,500.00')

  await main.getByRole('button', { name: 'Add account' }).click()
  const account = page.getByRole('dialog')
  await account.getByLabel('Name', { exact: true }).fill('Wallet')
  await account.getByLabel('Opening balance').fill('200')
  await account.getByRole('button', { name: 'Save account' }).click()
  await expect(main).toContainText('₹200.00')

  await page.goto('/finance/transactions')
  const transactions = page.locator('#main')

  // Expense of 100 from Cash: 1,500.00 -> 1,400.00
  await transactions.getByRole('button', { name: 'Add transaction' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Amount', { exact: true }).fill('100')
  await dialog.getByLabel('Account', { exact: true }).selectOption({ label: 'Cash' })
  await dialog.getByLabel('Description').fill('Tea')
  await dialog.getByRole('button', { name: 'Add transaction' }).click()
  await expect(transactions.getByText('Tea', { exact: true })).toBeVisible()

  // Income of 500 into Bank: 13,250.00 -> 13,750.00
  await transactions.getByRole('button', { name: 'Add transaction' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Income' }).click()
  await dialog.getByLabel('Amount', { exact: true }).fill('500')
  await dialog.getByLabel('Account', { exact: true }).selectOption({ label: 'HDFC Bank' })
  await dialog.getByLabel('Description').fill('Gift')
  await dialog.getByRole('button', { name: 'Add transaction' }).click()
  await expect(transactions.getByText('Gift', { exact: true })).toBeVisible()

  // Transfer of 200 from Bank to Cash: Bank 13,550.00, Cash 1,600.00
  await transactions.getByRole('button', { name: 'Add transaction' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Transfer' }).click()
  await dialog.getByLabel('Amount', { exact: true }).fill('200')
  await dialog.getByLabel('Account', { exact: true }).selectOption({ label: 'HDFC Bank' })
  await dialog.getByLabel('To account', { exact: true }).selectOption({ label: 'Cash' })
  await dialog.getByLabel('Description').fill('Top up')
  await dialog.getByRole('button', { name: 'Add transaction' }).click()
  await expect(transactions.getByText('Top up', { exact: true }).first()).toBeVisible()

  await page.goto('/finance/accounts')
  await expect(main).toContainText('₹13,550.00')
  await expect(main).toContainText('₹1,600.00')
  await expect(main).toContainText('₹200.00')

  // Net worth: 14,750.00 seeded + 200.00 new account + 500.00 income - 100.00 expense = 15,350.00
  await page.goto('/finance/overview')
  await expect(page.locator('#main')).toContainText('15,350')
  expect(errors).toEqual([])
})
