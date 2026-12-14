import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * On the phone the page is served from `https://localhost`, so the release file
 * on github.com is another origin, and GitHub sends no CORS header. A plain
 * fetch is refused by the WebView with "Failed to fetch", which is what a real
 * install showed. These tests pin the fix: the native request is used there,
 * and the plain fetch is still used in the browser.
 */
const nativeGet = vi.fn()

vi.mock('@capacitor/core', () => ({
  CapacitorHttp: { get: (options: unknown) => nativeGet(options) },
}))

const { fetchText } = await import('../../src/services/update')

const CAPACITOR = (globalThis as { Capacitor?: unknown }).Capacitor

function asPhone(on: boolean) {
  ;(globalThis as { Capacitor?: { isNativePlatform: () => boolean } }).Capacitor = on
    ? { isNativePlatform: () => true }
    : undefined
}

afterEach(() => {
  ;(globalThis as { Capacitor?: unknown }).Capacitor = CAPACITOR
  vi.restoreAllMocks()
  nativeGet.mockReset()
})

const URL_ = 'https://github.com/UserAsAdmin101/ASCEND/releases/latest/download/latest.json'

describe('fetching the release file', () => {
  it('uses a native request on the phone, so no origin rule blocks it', async () => {
    asPhone(true)
    nativeGet.mockResolvedValue({ status: 200, data: '{"version":"0.7.4"}' })
    const browserFetch = vi.spyOn(globalThis, 'fetch')

    await expect(fetchText(URL_, 5000)).resolves.toBe('{"version":"0.7.4"}')
    expect(nativeGet).toHaveBeenCalledWith({
      url: URL_,
      responseType: 'text',
      connectTimeout: 5000,
      readTimeout: 5000,
    })
    expect(browserFetch).not.toHaveBeenCalled()
  })

  it('reports a bad status from the native request as an answer it could not use', async () => {
    asPhone(true)
    nativeGet.mockResolvedValue({ status: 404, data: 'Not Found' })
    await expect(fetchText(URL_)).rejects.toThrow('The release server answered 404.')
  })

  it('rejects an answer that is not text', async () => {
    asPhone(true)
    nativeGet.mockResolvedValue({ status: 200, data: { parsed: true } })
    await expect(fetchText(URL_)).rejects.toThrow('is not text')
  })

  it('still uses the ordinary fetch in the browser', async () => {
    asPhone(false)
    const browserFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{"version":"0.7.4"}', { status: 200 }))

    await expect(fetchText(URL_)).resolves.toBe('{"version":"0.7.4"}')
    expect(nativeGet).not.toHaveBeenCalled()
    expect(browserFetch).toHaveBeenCalledWith(URL_, expect.objectContaining({ cache: 'no-store', credentials: 'omit' }))
  })

  it('reports a non-2xx answer from the browser fetch', async () => {
    asPhone(false)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('nope', { status: 503 }))
    await expect(fetchText(URL_)).rejects.toThrow('The release server answered 503.')
  })
})
