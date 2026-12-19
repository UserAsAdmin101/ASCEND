import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { expect, test } from '@playwright/test'

/**
 * Plan task A9: the built app must be installable (manifest plus icons) and must
 * still open with no network, and task A18: an old cached shell must not stay in
 * charge once a newer build is waiting.
 */

test('the build ships an installable manifest with real icons', async ({ page }) => {
  const response = await page.request.get('/manifest.webmanifest')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('json')

  const manifest = (await response.json()) as {
    name: string
    start_url: string
    scope: string
    display: string
    icons: { src: string; sizes: string; type: string }[]
  }
  expect(manifest.name).toBe('ASCEND')
  expect(manifest.start_url).toBe('/')
  expect(manifest.scope).toBe('/')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))

  for (const icon of manifest.icons) {
    const image = await page.request.get(icon.src)
    expect(image.status(), icon.src).toBe(200)
    expect(image.headers()['content-type'], icon.src).toContain('image/png')
  }
})

test('the service worker controls the page and serves the shell with no network', async ({ page, context }) => {
  const worker = await page.request.get('/sw.js')
  expect(worker.status()).toBe(200)
  expect(worker.headers()['content-type']).toContain('javascript')
  const source = await worker.text()
  expect(source).not.toContain('__APP_VERSION__')
  expect(source).not.toContain('__BUILD_ID__')

  await page.goto('/dashboard')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 20_000 })

  await page.getByRole('button', { name: 'Skip setup', exact: true }).click()
  await expect(page.locator('#main')).toContainText('No missions planned for today')
  // One controlled load, so the shell, its script and the route chunk are all in the cache.
  await page.reload()
  await expect(page.locator('#main')).toContainText('No missions planned for today')

  await context.setOffline(true)
  try {
    await page.reload()
    await expect(page.locator('nav[aria-label="Sections"]')).toBeVisible()
    await expect(page.locator('#main')).toContainText('No missions planned for today')
  } finally {
    await context.setOffline(false)
  }
})

test('a new worker waits for the update prompt instead of taking over', async ({ page }) => {
  await page.goto('/dashboard')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 20_000 })
  // First install: nothing to update, so no prompt.
  await expect(page.getByText('A new version of ASCEND is ready.')).toHaveCount(0)

  // The preview server serves dist/, so a different byte in sw.js is a real deploy as far as the browser knows.
  const workerPath = path.resolve(process.env.ASCEND_TEST_DIST ?? 'dist', 'sw.js')
  const original = await readFile(workerPath, 'utf8')
  try {
    await writeFile(workerPath, `${original}\n// a newer build\n`)
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((registration) => registration?.update()))

    await expect(page.getByText('A new version of ASCEND is ready. Reload to finish updating.')).toBeVisible({
      timeout: 20_000,
    })

    await page.getByRole('button', { name: 'Reload' }).click()
    await expect(page.getByText('A new version of ASCEND is ready.')).toHaveCount(0, { timeout: 20_000 })
  } finally {
    await writeFile(workerPath, original)
  }
})
