/**
 * Shared PNG painter for the icon scripts. The project has no image library and
 * no raster toolchain, so the marks are drawn from `src/styles/index.css`'s
 * signal orange on ink, supersampled and box-filtered down to the target size.
 * The PNG container (IHDR/IDAT/IEND with CRC32) is written by hand on top of zlib.
 */
import { deflateSync } from 'node:zlib'

export const INK = [0x18, 0x16, 0x11]
export const ACCENT = [0xff, 0x4d, 0x00]

/** Bars from `src/styles/index.css`: signal orange on ink. */
const BARS = [
  { x: 0.24, width: 0.13, top: 0.52 },
  { x: 0.435, width: 0.13, top: 0.4 },
  { x: 0.63, width: 0.13, top: 0.28 },
]
const BASE = 0.74
/** The mark's own bounding box, used to turn `scale` into a frame fraction. */
const MARK_WIDTH = 0.52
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

export function encodePng(width, height, pixels) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const stride = width * 4
  const raw = Buffer.alloc(height * (stride + 1))
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // filter: none
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/**
 * `scale` is the fraction of the frame's short side the mark occupies: 1 fills
 * it, 0.6 is the app icon, and 0.5 keeps the mark inside the 66dp safe zone of
 * an adaptive foreground. A null `background` leaves the frame transparent, as
 * an adaptive foreground needs; non-square frames (the launch splashes) keep the
 * mark square instead of stretching it.
 */
export function renderMark(width, height, { scale = 0.6, background = INK, mark = ACCENT } = {}) {
  const pixels = Buffer.alloc(width * height * 4)
  const short = Math.min(width, height)
  const k = MARK_WIDTH / scale
  for (let y = 0; y < height; y++) {
    const dy = 0.5 + ((y + 0.5 - height / 2) / short) * k
    for (let x = 0; x < width; x++) {
      const dx = 0.5 + ((x + 0.5 - width / 2) / short) * k
      const onBar = BARS.some((bar) => dx >= bar.x && dx <= bar.x + bar.width && dy >= bar.top && dy <= BASE)
      const at = (y * width + x) * 4
      if (onBar) {
        pixels[at] = mark[0]
        pixels[at + 1] = mark[1]
        pixels[at + 2] = mark[2]
        pixels[at + 3] = 255
      } else if (background) {
        pixels[at] = background[0]
        pixels[at + 1] = background[1]
        pixels[at + 2] = background[2]
        pixels[at + 3] = 255
      }
    }
  }
  return pixels
}

/** Box filter over the supersampled pixels, so the edges are not jagged. */
export function downsample(source, width, height, factor) {
  const out = Buffer.alloc(width * height * 4)
  const sw = width * factor
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 4; channel++) {
        let total = 0
        for (let sy = 0; sy < factor; sy++) {
          for (let sx = 0; sx < factor; sx++) {
            total += source[((y * factor + sy) * sw + (x * factor + sx)) * 4 + channel]
          }
        }
        out[(y * width + x) * 4 + channel] = Math.round(total / (factor * factor))
      }
    }
  }
  return out
}

export function markPng(width, height, options) {
  const source = renderMark(width * SUPERSAMPLE, height * SUPERSAMPLE, options)
  return encodePng(width, height, downsample(source, width, height, SUPERSAMPLE))
}

/** Reads an existing PNG's size so the Android script can match the template's files. */
export function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}
