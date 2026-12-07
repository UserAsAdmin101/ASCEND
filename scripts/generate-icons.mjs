/**
 * Plan task A9: the manifest needs PNG icons, and the project has no image
 * library. This writes them with zlib and a hand-rolled PNG encoder instead of
 * adding a dependency. Run once; the PNGs are committed.
 *
 *     node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const INK = [0x18, 0x16, 0x11]
const ACCENT = [0xff, 0x4d, 0x00]

/** Bars from `src/styles/index.css`: signal orange on ink. */
const BARS = [
  { x: 0.24, width: 0.13, top: 0.52 },
  { x: 0.435, width: 0.13, top: 0.4 },
  { x: 0.63, width: 0.13, top: 0.28 },
]
const BASE = 0.74
const SUPERSAMPLE = 3

function crcTable() {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
}
const CRC = crcTable()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0 // filter: none
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/** Bars inset by `scale`: 1 fills the square, smaller leaves the maskable safe zone. */
function render(size, scale) {
  const pixels = Buffer.alloc(size * size * 4)
  const map = (v) => 0.5 + (v - 0.5) * scale
  for (let y = 0; y < size; y++) {
    const py = map((y + 0.5) / size)
    for (let x = 0; x < size; x++) {
      const px = map((x + 0.5) / size)
      const onBar = BARS.some((bar) => px >= bar.x && px <= bar.x + bar.width && py >= bar.top && py <= BASE)
      const color = onBar ? ACCENT : INK
      const at = (y * size + x) * 4
      pixels[at] = color[0]
      pixels[at + 1] = color[1]
      pixels[at + 2] = color[2]
      pixels[at + 3] = 255
    }
  }
  return pixels
}

/** Box filter over the supersampled pixels, so the edges are not jagged. */
function downsample(source, size, factor) {
  const out = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      for (let channel = 0; channel < 4; channel++) {
        let total = 0
        for (let sy = 0; sy < factor; sy++) {
          for (let sx = 0; sx < factor; sx++) {
            total += source[((y * factor + sy) * size * factor + (x * factor + sx)) * 4 + channel]
          }
        }
        out[(y * size + x) * 4 + channel] = Math.round(total / (factor * factor))
      }
    }
  }
  return out
}

function icon(size, scale) {
  return encodePng(size, downsample(render(size * SUPERSAMPLE, scale), size, SUPERSAMPLE))
}

const targets = [
  ['public/icons/icon-192.png', 192, 0.86],
  ['public/icons/icon-512.png', 512, 0.86],
  // Maskable icons can be cropped to a circle; keep the mark inside the 80 % safe zone.
  ['public/icons/icon-maskable-512.png', 512, 0.66],
]

mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true })
for (const [path, size, scale] of targets) {
  const file = new URL(`../${path}`, import.meta.url)
  writeFileSync(file, icon(size, scale))
  console.log(`${path} (${size}x${size})`)
}
