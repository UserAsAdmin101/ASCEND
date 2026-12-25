import { test, expect } from '@playwright/test'
import { openSeeded, watchForErrors } from './seed'

// Original two-page fixture generated in memory. No file is read from disk.
function story() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    ...[5, 6].map(
      (n) =>
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 380 460] /Resources << /Font << /F1 7 0 R >> >> /Contents ' +
        n +
        ' 0 R >>',
    ),
    ...['What delayed the order?', 'The label printer jammed.'].map((t, i) => {
      const stream =
        '0.9 0.25 0 rg 20 400 ' + (70 + i * 160) + ' 12 re f 0 0 0 rg BT /F1 19 Tf 20 340 Td (' + t + ') Tj ET\n'
      return '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream'
    }),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let data = '%PDF-1.4\n'
  const refs = objects.map((s, i) => {
    const offset = data.length
    data += i + 1 + ' 0 obj\n' + s + '\nendobj\n'
    return String(offset).padStart(10, '0') + ' 00000 n \n'
  })
  return Buffer.from(
    data +
      'xref\n0 8\n0000000000 65535 f \n' +
      refs.join('') +
      'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' +
      data.length +
      '\n%%EOF\n',
  )
}
for (const width of [360, 1366])
  test('private PDF on ' + width, async ({ page }) => {
    test.setTimeout(100000)
    await page.setViewportSize({ width, height: 820 })
    const errors = watchForErrors(page)
    await openSeeded(page)
    await page.goto('/knowledge')
    await page.getByRole('link', { name: 'Reading', exact: true }).click()
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const file = page.locator('input[type=file][accept*="pdf"]')
    await file.setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('bad') })
    await expect(page.getByText('Choose a PDF file.')).toBeVisible()
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.context().setOffline(true)
    const source = story()
    await file.setInputFiles({ name: 'The print shop.pdf', mimeType: 'application/pdf', buffer: source })
    const canvas = page.locator('canvas[aria-label^="PDF page"]')
    await expect(canvas).toHaveAttribute('aria-label', 'PDF page 1')
    const ink = () =>
      canvas.evaluate((c) => {
        const ctx = (c as HTMLCanvasElement).getContext('2d')!
        const { width: w, height: h } = ctx.canvas
        return ctx.getImageData(0, 0, w, h).data.filter((v, i) => i % 4 === 0 && v < 250).length
      })
    const initial = await ink()
    expect(initial).toBeGreaterThan(100)
    await btn('Next').click()
    await expect(canvas).toHaveAttribute('aria-label', 'PDF page 2')
    expect(await ink()).toBeGreaterThan(initial)
    await page.getByLabel('Zoom').selectOption('2')
    await expect(canvas).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await btn('Bookmark').click()
    await expect(btn('Bookmarked')).toBeVisible()
    await page.getByLabel('Note for page 2').fill('Check the rollers first')
    await btn('Save note').click()
    await expect(btn('Note saved')).toBeVisible()
    await page.getByLabel('Link to Book Lab').selectOption('sell-or-be-sold')
    await page.getByRole('link', { name: /Practice · Sell/ }).click()
    await expect(page.getByRole('link', { name: /Discover the customer/ })).toBeVisible()
    await page.getByRole('link', { name: 'Reading', exact: true }).click()
    await page.reload()
    await page.getByRole('link', { name: 'Resume · p. 2' }).click()
    await page.reload()
    await expect(canvas).toHaveAttribute('aria-label', 'PDF page 2')
    await expect(btn('Bookmarked')).toBeVisible()
    await expect(page.getByLabel('Note for page 2')).toHaveValue('Check the rollers first')
    await expect(page.getByLabel('Link to Book Lab')).toHaveValue('sell-or-be-sold')
    await btn('Previous').click()
    await expect(canvas).toHaveAttribute('aria-label', 'PDF page 1')
    await page.getByRole('button', { name: /Check the rollers/ }).click()
    await expect(canvas).toHaveAttribute('aria-label', 'PDF page 2')
    await page.getByRole('link', { name: /← Reading Library/ }).click()
    await btn('Remove copy').click()
    await btn('Cancel').click()
    await btn('Remove copy').click()
    await btn('Delete local copy').click()
    await expect(page.getByText(/Choose a PDF to start/)).toBeVisible()
    await page.reload()
    await expect(page.getByText(/Choose a PDF to start/)).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const req = indexedDB.open('ascend-reading')
            req.onsuccess = () => {
              const count = req.result.transaction('copies').objectStore('copies').count()
              count.onsuccess = () => {
                resolve(count.result)
                req.result.close()
              }
            }
          }),
      ),
    ).toBe(0)
    expect(source.equals(story())).toBe(true)
    expect(errors).toEqual([])
  })
