/**
 * Registration and the update prompt's state (plan tasks A9 and A18).
 *
 * A new worker installs but waits; the page only hands over when the user asks,
 * and then reloads into the new build. That is what stops a cached shell from
 * outliving a schema migration.
 */

import { isNativeApp } from '../lib/platform'

type Listener = () => void

const listeners = new Set<Listener>()
let waiting: ServiceWorker | null = null
let reloading = false

export function isUpdateReady(): boolean {
  return waiting !== null
}

export function subscribeToUpdate(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function announce(worker: ServiceWorker): void {
  waiting = worker
  for (const listener of listeners) listener()
}

/** Only called from `main.tsx`, after the first render. Development has no worker. */
export async function registerServiceWorker(): Promise<void> {
  // Inside the Android app the shell ships with the APK, so a service worker has
  // nothing to update: the store install is the update (plan task A26).
  if (isNativeApp()) return
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })

  // A worker that was already waiting when this page opened.
  if (registration.waiting && navigator.serviceWorker.controller) announce(registration.waiting)

  registration.addEventListener('updatefound', () => {
    const installing = registration.installing
    installing?.addEventListener('statechange', () => {
      // No controller means this is the first install, not an update.
      if (installing.state === 'installed' && navigator.serviceWorker.controller) announce(installing)
    })
  })

  // An installed app stays open for days; check again whenever it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update().catch(() => {})
  })
}

/** Hands over to the waiting worker, then reloads once it controls the page. */
export function applyUpdate(): void {
  if (!waiting) {
    location.reload()
    return
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    location.reload()
  })
  waiting.postMessage({ type: 'SKIP_WAITING' })
}
