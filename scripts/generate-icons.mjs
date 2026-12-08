/**
 * Plan task A9: the manifest needs PNG icons, and the project has no image
 * library. This writes them from `scripts/png.mjs` instead of adding a
 * dependency. Run once; the PNGs are committed.
 *
 *     node scripts/generate-icons.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { markPng } from './png.mjs'

const targets = [
  ['public/icons/icon-192.png', 192, 0.6],
  ['public/icons/icon-512.png', 512, 0.6],
  // Maskable icons can be cropped to a circle; keep the mark inside the 80 % safe zone.
  ['public/icons/icon-maskable-512.png', 512, 0.55],
]

mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true })
for (const [path, size, scale] of targets) {
  writeFileSync(new URL(`../${path}`, import.meta.url), markPng(size, size, { scale }))
  console.log(`${path} (${size}x${size})`)
}
