/**
 * Plan task A26: the Android app needs its own launcher icon, adaptive icon and
 * launch splash. They are painted from the same mark as the web manifest, at the
 * sizes the Capacitor template already uses, so no design asset is duplicated
 * and no image dependency is added.
 *
 *     node scripts/generate-android-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { INK, markPng, pngSize } from './png.mjs'

const RES = new URL('../android/app/src/main/res/', import.meta.url)

/** Density buckets, with the adaptive icon's 108dp canvas and 48dp legacy icon. */
const DENSITIES = [
  { dir: 'mdpi', legacy: 48, adaptive: 108 },
  { dir: 'hdpi', legacy: 72, adaptive: 162 },
  { dir: 'xhdpi', legacy: 96, adaptive: 216 },
  { dir: 'xxhdpi', legacy: 144, adaptive: 324 },
  { dir: 'xxxhdpi', legacy: 192, adaptive: 432 },
]

for (const { dir, legacy, adaptive } of DENSITIES) {
  const mipmap = new URL(`mipmap-${dir}/`, RES)
  // Legacy launchers draw the square icon as-is, so it keeps the ink background.
  writeFileSync(new URL('ic_launcher.png', mipmap), markPng(legacy, legacy, { scale: 0.6 }))
  writeFileSync(new URL('ic_launcher_round.png', mipmap), markPng(legacy, legacy, { scale: 0.55 }))
  // The adaptive foreground sits on `ic_launcher_background`, so it stays transparent.
  writeFileSync(
    new URL('ic_launcher_foreground.png', mipmap),
    markPng(adaptive, adaptive, { scale: 0.5, background: null }),
  )
  console.log(`mipmap-${dir}: launcher ${legacy}px, foreground ${adaptive}px`)
}

/**
 * Splashes keep whatever size the template shipped, so the launch theme scales
 * them exactly as before; only the pixels change (ink ground, small orange mark).
 */
for (const dir of [
  'drawable',
  'drawable-land-mdpi',
  'drawable-land-hdpi',
  'drawable-land-xhdpi',
  'drawable-land-xxhdpi',
  'drawable-land-xxxhdpi',
  'drawable-port-mdpi',
  'drawable-port-hdpi',
  'drawable-port-xhdpi',
  'drawable-port-xxhdpi',
  'drawable-port-xxxhdpi',
]) {
  const file = new URL(`${dir}/splash.png`, RES)
  const { width, height } = pngSize(readFileSync(file))
  writeFileSync(file, markPng(width, height, { scale: 0.24 }))
  console.log(`${dir}/splash.png (${width}x${height})`)
}

void INK
