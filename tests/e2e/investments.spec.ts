import { expect, test } from '@playwright/test'
import { openSeeded } from './seed'

/**
 * Plan task A2: investment buy, valuation and sale with FIFO profit.
 * Buy 10 @ 100 (1 Dec), 10 @ 200 (2 Dec), sell 15 @ 300 (7 Dec):
 *   cost of the 15 sold = 10x100 + 5x200 = 2,000; proceeds 4,500 -> realised 2,500
 *   5 units left at 200 -> cost held 1,000; valuation of 2,000 -> unrealised 1,000
 */
test('buy, value and sell an investment with FIFO profit', async ({ page }) => {
  await openSeeded(page)
  await page.goto('/finance/investments')
  const main = page.locator('#main')

  await main.getByRole('button', { name: 'Add investment' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name', { exact: true }).fill('Test fund')
  await dialog.getByRole('button', { name: 'Add investment' }).click()
  await main.getByRole('link', { name: 'Test fund' }).click()

  async function trade(kind: 'Buy' | 'Sell', date: string, units: string, price: string) {
    await page.locator('#main').getByRole('button', { name: 'Add trade' }).click()
    const tradeDialog = page.getByRole('dialog')
    await tradeDialog.getByRole('button', { name: kind, exact: true }).click()
    await tradeDialog.getByLabel('Date').fill(date)
    await tradeDialog.getByLabel('Units', { exact: true }).fill(units)
    await tradeDialog.getByLabel('Price per unit', { exact: true }).fill(price)
    await tradeDialog.getByRole('button', { name: 'Add trade' }).click()
    await expect(tradeDialog).toBeHidden()
  }

  await trade('Buy', '2026-12-01', '10', '100')
  await trade('Buy', '2026-12-02', '10', '200')
  await expect(main).toContainText(/Units held\s*20/)

  await trade('Sell', '2026-12-07', '15', '300')
  await expect(main).toContainText(/Units held\s*5(?!\d)/)
  await expect(main).toContainText('₹2,500.00') // realised
  await expect(main).toContainText('₹1,000.00') // cost held

  await main.getByRole('button', { name: 'Record valuation' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Date').fill('2026-12-07')
  await dialog.getByLabel('Market value', { exact: true }).fill('2000')
  await dialog.getByRole('button', { name: 'Record valuation' }).click()

  await expect(main).toContainText('₹2,000.00') // value
  await expect(main).toContainText('₹1,000.00') // unrealised

  await page.goto('/finance/investments')
  await expect(page.locator('#main')).toContainText('₹2,500.00')
})
