// Retire the old PWA worker without deleting browser databases or backups.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim()
  await self.registration.unregister()
})()))
