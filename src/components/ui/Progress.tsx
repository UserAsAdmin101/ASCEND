export type Tone = 'accent' | 'green' | 'blue' | 'magenta' | 'teal' | 'amber'
export type Pattern = 'diag' | 'dots' | 'cross' | 'horiz' | 'vert'

export const TONE: Record<Tone, string> = {
  accent: 'bg-accent',
  green: 'bg-green',
  blue: 'bg-blue',
  magenta: 'bg-magenta',
  teal: 'bg-teal',
  amber: 'bg-amber',
}

/** Bordered track with a patterned (dithered) fill. */
export function ProgressBar({
  value,
  label,
  tone = 'accent',
  pattern = 'diag',
  height = 14,
}: {
  value: number
  label: string
  tone?: Tone
  pattern?: Pattern
  height?: number
}) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="q-bar"
      style={{ height }}
    >
      <div className={`q-fill pat-${pattern} ${TONE[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
