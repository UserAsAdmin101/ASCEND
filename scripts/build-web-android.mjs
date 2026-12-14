/**
 * The web half of `pnpm android:build` and `pnpm android:release`.
 *
 * It is the same Vite build as the site, with `BUILD_TARGET=android`, which
 * stops `vite.config.ts` from emitting `sw.js`. Inside the app the shell ships
 * with the APK, so a service worker has nothing to fetch, and its cache would
 * sit between the native update and the page. The build fails here if a worker
 * file still lands in `dist/`, so a release cannot ship one by accident.
 *
 * The public release feed is compiled in as the update address, so a new install
 * updates itself without anyone pasting a URL in Settings.
 */
import { existsSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { manifestUrl } from './release-url.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url))

/** Every name a bundler has been known to give a service worker. */
const workerPattern = /^(sw|service-worker|registerSW)\.js$|^workbox-.*\.js$/i

const updateUrl = manifestUrl()
console.log(`Update address baked in: ${updateUrl}`)

const result = spawnSync(process.execPath, [vite, 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, BUILD_TARGET: 'android', VITE_UPDATE_MANIFEST_URL: updateUrl },
})

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)

const offenders = existsSync(dist) ? readdirSync(dist).filter((name) => workerPattern.test(name)) : []

if (offenders.length > 0) {
  console.error(`A service worker must not ship inside the Android app, but dist/ holds: ${offenders.join(', ')}`)
  console.error('Fix the build, not this message: the app would keep a cached shell over its own update.')
  process.exit(1)
}

console.log('Android web bundle built without a service worker.')
