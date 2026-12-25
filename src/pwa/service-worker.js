/**
 * ASCEND's service worker (plan tasks A9 and A18).
 *
 * Hand-written on purpose: the app needs a cached shell, not a full asset
 * manifest, and a workbox plugin would be a dependency for one file.
 *
 * Rules:
 * - The cache name carries the app version and a per-build id, so a new build
 *   never reuses a previous shell; activate deletes every older `ascend-` cache.
 * - Navigations are network-first, so a deploy is picked up as soon as the user
 *   is online. The cached shell is only a fallback for being offline.
 * - Fingerprinted `/assets/*` are cache-first, because their names change.
 * - A new worker waits until the page asks for it, and the page then reloads
 *   into the new build. An old shell can never quietly keep running against a
 *   migrated database.
 */
const APP_VERSION = '__APP_VERSION__'
const BUILD_ID = '__BUILD_ID__'
const CACHE = `ascend-${APP_VERSION}-${BUILD_ID}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      // `reload` bypasses the HTTP cache so the shell is the one just deployed.
      await cache.add(new Request('/', { cache: 'reload' })).catch(() => {})
      // Include lazy routes and PDF support files even before their first use.
      const files = '__OFFLINE_FILES__'
      if (Array.isArray(files)) {
        for (let i = 0; i < files.length; i += 16) {
          await Promise.allSettled(
            files.slice(i, i + 16).map((path) => cache.add(new Request(path, { cache: 'reload' }))),
          )
        }
      }
      await Promise.allSettled([cache.add('/manifest.webmanifest'), cache.add('/favicon.svg')])
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names.filter((name) => name.startsWith('ascend-') && name !== CACHE).map((name) => caches.delete(name)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

async function cacheFirst(request) {
  // Same-origin static files can carry Vary: Origin when served by Vite.
  const cached = await (await caches.open(CACHE)).match(request, { ignoreVary: true })
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

async function networkFirstShell(request) {
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(CACHE)
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    const cache = await caches.open(CACHE)
    return (await cache.match(request)) || (await cache.match('/')) || Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // The worker itself is never served from the cache.
  if (url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstShell(request))
  } else if (
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(cacheFirst(request))
  }
})
