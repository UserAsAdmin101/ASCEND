import { useEffect, useRef } from 'react'
import { cssColor } from '../dither/bayer'

interface Props {
  /** Lattice spacing in CSS px. Larger means sparser dots. */
  gap?: number
  /** Breadth of the inked field from the left edge, 0..1. The rest stays ghosted. */
  fill?: number
  /** Number of dots painted in the signal colour, spaced evenly across the field. */
  accent?: number
  /** Cursor influence radius in CSS px. */
  radius?: number
  /** Multiplies every dot's alpha. */
  opacity?: number
  className?: string
}

interface Dot {
  /** Resting position: the dot springs back here. */
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  /** Per-dot twist, so the field tears instead of blooming evenly. */
  twist: number
  ink: number
  accent: boolean
}

const DPR_CAP = 2
const DOT = 1.5
const INKED = 0.46
const GHOST = 0.2
const SPRING = 0.055
const DAMPING = 0.88
const PUSH = 34
/** Largest per-frame travel (CSS px) that still counts as at rest. */
const SETTLE = 0.04

/**
 * A printed dot screen: a regular lattice that rests like halftone texture and
 * disintegrates around the cursor, then falls back into formation. Decorative,
 * so it stays out of the accessibility tree and the pointer flow. Static when
 * the reader prefers reduced motion.
 */
export function ParticleField({ gap = 24, fill = 1, accent = 0, radius = 130, opacity = 1, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -9999, y: -9999, lx: -9999, ly: -9999, inside: false, energy: 0.6, at: 0 }
    let dots: Dot[] = []
    let w = 1
    let h = 1
    let rect = canvas.getBoundingClientRect()
    let palette = readPalette()
    let raf = 0
    let alive = true

    const paint = () => {
      ctx.clearRect(0, 0, w, h)
      for (const d of dots) {
        const travel = Math.hypot(d.x - d.hx, d.y - d.hy)
        const fade = 1 - Math.min(0.84, travel / (radius * 1.7))
        const size = Math.max(0.6, DOT * (1 - Math.min(0.55, travel / (radius * 2.4))))
        ctx.globalAlpha = d.ink * fade * opacity
        ctx.fillStyle = d.accent ? palette.accent : palette.ink
        ctx.fillRect(d.x - size / 2, d.y - size / 2, size, size)
      }
      ctx.globalAlpha = 1
    }

    const snap = () => {
      for (const d of dots) {
        d.x = d.hx
        d.y = d.hy
        d.vx = 0
        d.vy = 0
      }
      paint()
    }

    /**
     * One physics step. Returns true while the frame still differs from the last
     * one: a dot resting at its pushed offset is at rest, not moving, so a still
     * cursor must not keep the loop alive.
     */
    const step = () => {
      pointer.energy += (0.6 - pointer.energy) * 0.05
      const push = PUSH * pointer.energy
      let shift = 0
      for (const d of dots) {
        let tx = d.hx
        let ty = d.hy
        if (pointer.inside) {
          const dx = d.hx - pointer.x
          const dy = d.hy - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < radius) {
            const fall = 1 - dist / radius
            const angle = Math.atan2(dy, dx) + d.twist * fall
            const f = fall * fall * push * (dist < 1 ? 0.6 : 1)
            tx += Math.cos(angle) * f
            ty += Math.sin(angle) * f
          }
        }
        const px = d.x
        const py = d.y
        d.vx = (d.vx + (tx - d.x) * SPRING) * DAMPING
        d.vy = (d.vy + (ty - d.y) * SPRING) * DAMPING
        d.x += d.vx
        d.y += d.vy
        const moved = Math.abs(d.x - px) + Math.abs(d.y - py)
        if (moved > shift) shift = moved
      }
      paint()
      return shift > SETTLE
    }

    const loop = () => {
      raf = 0
      if (!alive) return
      if (step()) {
        raf = requestAnimationFrame(loop)
        return
      }
      // At rest. Only when the cursor has left too do we put the field back
      // exactly, so idle frames are identical to a fresh render; a still cursor
      // inside the radius keeps its dots at the offset they settled at.
      if (!pointer.inside) snap()
    }

    const kick = () => {
      if (alive && raf === 0) raf = requestAnimationFrame(loop)
    }

    const build = () => {
      rect = canvas.getBoundingClientRect()
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cols = Math.ceil(w / gap)
      const rows = Math.ceil(h / gap)
      const edge = w * Math.max(0, Math.min(1, fill))
      dots = []
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const hx = col * gap + gap / 2
          const hy = row * gap + gap / 2
          if (hx > w || hy > h) continue
          const i = row * cols + col
          dots.push({
            hx,
            hy,
            x: hx,
            y: hy,
            vx: 0,
            vy: 0,
            twist: (rand(i, 13) - 0.5) * 0.9,
            ink: hx <= edge + gap / 2 ? INKED : GHOST,
            accent: false,
          })
        }
      }
      const marks = Math.min(Math.max(0, Math.round(accent)), dots.length)
      for (let k = 0; k < marks; k++) {
        const d = dots[Math.min(dots.length - 1, Math.floor(((k + 0.5) / marks) * dots.length))]
        if (d) {
          d.accent = true
          d.ink = INKED
        }
      }
      paint()
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      pointer.inside = x > -radius / 2 && x < w + radius / 2 && y > -radius / 2 && y < h + radius / 2
      if (!pointer.inside) return
      const dt = Math.max(8, now - pointer.at)
      const speed = (Math.hypot(x - pointer.lx, y - pointer.ly) / dt) * 16
      pointer.energy = Math.min(1.8, Math.max(pointer.energy * 0.85, 0.6 + speed * 0.07))
      pointer.x = x
      pointer.y = y
      pointer.lx = x
      pointer.ly = y
      pointer.at = now
      kick()
    }

    const onPointerLeave = () => {
      pointer.inside = false
      pointer.x = -9999
      pointer.y = -9999
      kick()
    }

    const syncRect = () => {
      rect = canvas.getBoundingClientRect()
    }

    build()

    const resize = new ResizeObserver(() => {
      build()
      kick()
    })
    resize.observe(canvas)
    const theme = new MutationObserver(() => {
      palette = readPalette()
      paint()
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    if (!still) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      window.addEventListener('pointerdown', onPointerMove, { passive: true })
      document.addEventListener('pointerleave', onPointerLeave)
      window.addEventListener('scroll', syncRect, true)
      document.addEventListener('visibilitychange', onVisibility)
    }

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      theme.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('scroll', syncRect, true)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [gap, fill, accent, radius, opacity])

  return <canvas ref={ref} aria-hidden className={`absolute inset-0 h-full w-full ${className ?? ''}`} />
}

function readPalette(): { ink: string; accent: string } {
  return { ink: cssColor('--c-fg', '#181611'), accent: cssColor('--c-accent', '#ff4d00') }
}

/** Deterministic hash in 0..1, so a field rebuilds identically. */
function rand(i: number, seed: number): number {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
  return v - Math.floor(v)
}
