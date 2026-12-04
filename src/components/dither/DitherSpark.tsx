import { useEffect, useRef } from 'react'
import { cssColor, threshold } from './bayer'

const PX = 2

/** Dithered area sparkline. The last point is marked in signal orange. */
export function DitherSpark({
  series,
  label,
  height = 64,
  baseline = 'zero',
}: {
  series: number[]
  label: string
  height?: number
  baseline?: 'zero' | 'min'
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const draw = () => {
      const w = Math.max(40, Math.floor(canvas.clientWidth / PX))
      const h = Math.floor(height / PX)
      canvas.width = w
      canvas.height = h
      ctx.clearRect(0, 0, w, h)
      const ink = cssColor('--c-fg', '#181611')
      const signal = cssColor('--c-accent', '#ff4d00')
      const lo = baseline === 'min' ? Math.min(...series) : 0
      const max = Math.max(baseline === 'min' ? lo + 1 : 1, ...series)
      const n = series.length
      const yAt = (x: number) => {
        const pos = (x / (w - 1)) * (n - 1)
        const i = Math.min(n - 2, Math.floor(pos))
        const f = pos - i
        const v = n === 1 ? series[0]! : series[i]! + (series[i + 1]! - series[i]!) * f
        return h - 3 - ((v - lo) / (max - lo)) * (h - 8)
      }
      for (let x = 0; x < w; x++) {
        const yl = yAt(x)
        for (let y = Math.floor(yl); y < h; y++) {
          const depth = (y - yl) / Math.max(1, h - yl)
          const coverage = y - yl < 1.2 ? 1 : 0.62 * Math.pow(1 - depth, 1.4)
          if (coverage > threshold(x, y)) {
            ctx.fillStyle = ink
            ctx.fillRect(x, y, 1, 1)
          }
        }
      }
      ctx.fillStyle = signal
      ctx.fillRect(w - 3, Math.round(yAt(w - 1)) - 1, 3, 3)
    }
    draw()
    window.addEventListener('resize', draw)
    const obs = new MutationObserver(draw)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      window.removeEventListener('resize', draw)
      obs.disconnect()
    }
  }, [series, height, baseline])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className="block w-full"
      style={{ height, imageRendering: 'pixelated' }}
    />
  )
}
