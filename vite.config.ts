import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/**
 * Plan task A9: emit the hand-written service worker at the root of the build,
 * with the app version and a per-build id substituted into its cache name. No
 * plugin dependency, and a new build can never reuse an old shell.
 */
function serviceWorker(): Plugin {
  return {
    name: 'ascend-service-worker',
    apply: 'build',
    generateBundle() {
      // `pnpm android:web` builds the same app for the APK. A service worker
      // there has nothing to fetch — the shell ships inside the APK — and a
      // cached one would outlive the native update, so the file is left out.
      if (process.env.BUILD_TARGET === 'android') return
      const template = readFileSync(new URL('./src/pwa/service-worker.js', import.meta.url), 'utf8')
      const source = template
        .replaceAll('__APP_VERSION__', pkg.version)
        .replaceAll('__BUILD_ID__', Date.now().toString(36))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // Release builds set this from a GitHub variable; an unsigned manifest is
    // still accepted, but SHA-256 is then the only integrity check (docs/UPDATES.md).
    // The test run never inherits it: a shell that exports the key would change
    // what the updater tests see, and they pass `publicKey` themselves.
    __UPDATE_PUBLIC_KEY__: JSON.stringify(process.env.VITEST ? '' : (process.env.UPDATE_PUBLIC_KEY ?? '').trim()),
  },
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
  },
})
