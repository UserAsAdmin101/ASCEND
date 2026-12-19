import { expect, test, type Page } from '@playwright/test'
import { SCHEMA_VERSION } from '../../src/database/migrations'

type Fixture = {
  calls: string[]
  version: string
  code: number
  installed: { version: string; build: string }
  tapUpdates: () => boolean
}

async function addFixture(page: Page, allowed: boolean) {
  await page.addInitScript(
    ({ allowed, schema }) => {
      const globals = window as unknown as {
        androidBridge: object
        Capacitor: object
        apkFixture: Fixture
      }
      const listeners = new Map<string, (payload: unknown) => void>()
      const fixture: Fixture = {
        calls: [],
        version: '0.9.0',
        code: 19,
        installed: { version: '0.8.0', build: '18' },
        tapUpdates: () => {
          const listener = listeners.get('appUrlOpen')
          if (!listener) return false
          listener({ url: 'ascend://updates' })
          return true
        },
      }
      globals.androidBridge = {}
      globals.apkFixture = fixture
      const promise = (name: string) => ({ name, rtype: 'promise' })
      globals.Capacitor = {
        isNativePlatform: () => true,
        PluginHeaders: [
          {
            name: 'App',
            methods: ['getInfo', 'getLaunchUrl', 'removeListener']
              .map(promise)
              .concat([{ name: 'addListener', rtype: 'callback' }]),
          },
          { name: 'CapacitorUpdater', methods: ['notifyAppReady', 'current'].map(promise) },
          { name: 'CapacitorHttp', methods: ['get'].map(promise) },
          { name: 'UpdateNotifications', methods: ['requestDisplay', 'post'].map(promise) },
          { name: 'Filesystem', methods: ['mkdir', 'downloadFile', 'deleteFile', 'readdir'].map(promise) },
          { name: 'ApkInstaller', methods: ['install'].map(promise) },
        ],
        nativeCallback: (
          _plugin: string,
          _method: string,
          options: { eventName: string },
          callback: (payload: unknown) => void,
        ) => {
          listeners.set(options.eventName, callback)
          return 'fixture-callback'
        },
        nativePromise: async (plugin: string, method: string) => {
          fixture.calls.push(`${plugin}.${method}`)
          if (plugin === 'App' && method === 'getInfo') return fixture.installed
          if (plugin === 'UpdateNotifications' && method === 'requestDisplay') return { allowed }
          if (plugin === 'UpdateNotifications' && method === 'post') return { posted: allowed }
          if (plugin === 'Filesystem' && method === 'readdir') return { files: [] }
          if (plugin === 'Filesystem' && method === 'downloadFile') throw new Error('Synthetic download failure')
          if (plugin === 'CapacitorHttp' && method === 'get') {
            const artifact = { url: 'https://example.invalid/artifact', sha256: 'a'.repeat(64), size: 1 }
            return {
              status: 200,
              data: JSON.stringify({
                version: fixture.version,
                versionCode: fixture.code,
                minNativeVersionCode: fixture.code,
                schemaVersion: schema,
                web: artifact,
                apk: artifact,
                notes: [],
                publishedAt: '2026-12-19T00:00:00Z',
              }),
            }
          }
          return {}
        },
      }
    },
    { allowed, schema: SCHEMA_VERSION },
  )
}

async function openUpdates(page: Page) {
  await page.goto('/settings/updates')
  await page.getByLabel('Release address').fill('https://example.invalid/latest.json')
  await page.getByRole('button', { name: 'Save address' }).click()
  await expect(page.getByText('Release address saved.')).toBeVisible()
}

const calls = (page: Page) => page.evaluate(() => (window as unknown as { apkFixture: Fixture }).apkFixture.calls)

test('an eligible APK prompts without downloading, supports Later, and opts into one tray alert', async ({ page }) => {
  await addFixture(page, true)
  await openUpdates(page)
  await page.getByRole('button', { name: 'Check now' }).click()
  const prompt = page.getByRole('region', { name: 'Android update available' })
  await expect(prompt).toContainText('ASCEND 0.9.0')
  expect(await calls(page)).not.toContain('UpdateNotifications.requestDisplay')
  expect(await calls(page)).not.toContain('Filesystem.downloadFile')

  await prompt.getByRole('button', { name: 'Download update' }).click()
  await expect(prompt.getByRole('status')).toContainText('Nothing was changed')
  expect(await calls(page)).toContain('Filesystem.downloadFile')
  expect(await calls(page)).not.toContain('ApkInstaller.install')
  await prompt.getByRole('button', { name: 'Later' }).click()
  await expect(prompt).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Updates', exact: true })).toBeVisible()
  await expect(prompt).toHaveCount(0)

  await page.getByRole('button', { name: 'Enable Android update notifications' }).click()
  await expect.poll(async () => (await calls(page)).filter((c) => c === 'UpdateNotifications.post').length).toBe(1)
  await page.getByRole('button', { name: 'Check now' }).click()
  await expect(page.getByRole('button', { name: 'Install 0.9.0' })).toBeVisible()
  expect((await calls(page)).filter((c) => c === 'UpdateNotifications.post')).toHaveLength(1)

  await page.evaluate(() => {
    const fixture = (window as unknown as { apkFixture: Fixture }).apkFixture
    fixture.version = '0.9.1'
    fixture.code = 20
  })
  await page.getByRole('button', { name: 'Check now' }).click()
  await expect(prompt).toContainText('ASCEND 0.9.1')
  await expect.poll(async () => (await calls(page)).filter((c) => c === 'UpdateNotifications.post').length).toBe(2)

  await page.goto('/missions/today')
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { apkFixture: Fixture }).apkFixture.tapUpdates()))
    .toBe(true)
  await expect(page).toHaveURL(/\/settings\/updates$/)
})

test('denying Android notification permission leaves the in-app notice working', async ({ page }) => {
  await addFixture(page, false)
  await openUpdates(page)
  await page.getByRole('button', { name: 'Enable Android update notifications' }).click()
  await expect(page.getByText(/Notification permission is off/)).toBeVisible()
  await page.getByRole('button', { name: 'Check now' }).click()
  await expect(page.getByRole('region', { name: 'Android update available' })).toContainText('ASCEND 0.9.0')
  expect(await calls(page)).not.toContain('UpdateNotifications.post')
})

test('banner preference persists without hiding manual updates', async ({ page }) => {
  await addFixture(page, true)
  await openUpdates(page)
  const toggle = page.getByLabel('Hide in-app APK update banner')
  await toggle.click()
  await expect(toggle).toBeChecked()
  await page.getByRole('button', { name: 'Check now' }).click()
  await expect(page.getByRole('button', { name: 'Install 0.9.0' })).toBeVisible()
  await page.reload()
  await expect(toggle).toBeChecked()
  const banner = page.getByRole('region', { name: 'Android update available' })
  await expect(banner).toHaveCount(0)
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await expect(banner).toBeVisible()
})
