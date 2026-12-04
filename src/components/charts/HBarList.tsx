import { ProgressBar, type Pattern, type Tone } from '../ui/Progress'

export interface HBarRow {
  label: string
  value: number
  display: string
  note?: string
}

const STYLES: { tone: Tone; pattern: Pattern }[] = [
  { tone: 'blue', pattern: 'diag' },
  { tone: 'green', pattern: 'dots' },
  { tone: 'magenta', pattern: 'cross' },
  { tone: 'teal', pattern: 'horiz' },
  { tone: 'amber', pattern: 'vert' },
]

/** Horizontal patterned bars with the value always printed as text. `max` defaults to the largest value. */
export function HBarList({ rows, max, label }: { rows: HBarRow[]; max?: number; label: string }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul aria-label={label} className="mt-3 flex flex-col gap-2.5">
      {rows.map((r, i) => {
        const s = STYLES[i % STYLES.length]!
        return (
          <li key={r.label} className="grid grid-cols-[130px_1fr_92px] items-center gap-3">
            <span className="mono truncate text-[9.5px] uppercase tracking-[0.06em]" title={r.label}>
              {r.label}
            </span>
            <ProgressBar
              value={(r.value / top) * 100}
              label={`${r.label}: ${r.display}`}
              tone={s.tone}
              pattern={s.pattern}
              height={14}
            />
            <span className="num text-right text-[12px]">
              {r.display}
              {r.note ? <span className="tag tag-mute ml-1.5">{r.note}</span> : null}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
