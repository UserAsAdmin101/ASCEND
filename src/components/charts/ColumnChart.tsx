import type { Bucket } from '../../services/calculations/analytics'
import { TONE, type Pattern, type Tone } from '../ui/Progress'

export interface Series {
  name: string
  values: (number | null)[]
  tone: Tone
  pattern: Pattern
}

/**
 * Patterned column chart. The drawing is decorative; a hidden table carries every value, so the data
 * never depends on color or pattern alone. Unfinished periods are drawn dashed and labelled partial.
 */
export function ColumnChart({
  buckets,
  series,
  format,
  label,
  height = 150,
}: {
  buckets: Bucket[]
  series: Series[]
  format: (n: number) => string
  label: string
  height?: number
}) {
  const max = Math.max(0, ...series.flatMap((s) => s.values.map((v) => v ?? 0)))
  const dense = buckets.length > 8
  return (
    <figure className="m-0">
      <figcaption className="sr-only">{label}</figcaption>
      <div aria-hidden className="flex items-end gap-2 border-b border-fg" style={{ height }}>
        {buckets.map((b, i) => (
          <div
            key={b.key}
            className="flex h-full min-w-0 flex-1 items-end justify-center gap-[3px]"
            title={`${b.label}${b.partial ? ' (partial)' : ''}: ${series.map((s) => `${s.name} ${s.values[i] === null ? '—' : format(s.values[i]!)}`).join(', ')}`}
          >
            {series.map((s) => {
              const v = s.values[i] ?? null
              const h = v === null || max === 0 ? 0 : Math.max(v > 0 ? 3 : 0, (v / max) * (height - 22))
              return (
                <div
                  key={s.name}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end"
                  style={{ maxWidth: 38 }}
                >
                  {!dense ? (
                    <span className="mono mb-0.5 truncate text-[8px] text-muted">
                      {v === null ? '—' : v > 0 ? format(v) : ''}
                    </span>
                  ) : null}
                  <div
                    className={`w-full border border-fg pat-${s.pattern} ${TONE[s.tone]} ${b.partial ? 'border-dashed opacity-60' : ''}`}
                    style={{ height: h, borderBottomWidth: 0 }}
                  />
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-2">
        {buckets.map((b) => (
          <div key={b.key} className="min-w-0 flex-1 text-center">
            <span className="mono block truncate text-[8.5px] uppercase tracking-[0.04em]">{b.label}</span>
            {b.partial ? (
              <span className="mono block text-[7.5px] uppercase tracking-[0.08em] text-accent-text">partial</span>
            ) : null}
          </div>
        ))}
      </div>
      {series.length > 1 ? (
        <p aria-hidden className="label mt-2 flex flex-wrap gap-x-4 text-[8.5px]">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <i className={`inline-block size-2.5 border border-fg pat-${s.pattern} ${TONE[s.tone]}`} />
              {s.name}
            </span>
          ))}
        </p>
      ) : null}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Period</th>
            {series.map((s) => (
              <th key={s.name}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {buckets.map((b, i) => (
            <tr key={b.key}>
              <th>
                {b.label}
                {b.partial ? ' (partial)' : ''}
              </th>
              {series.map((s) => (
                <td key={s.name}>
                  {s.values[i] === null || s.values[i] === undefined ? 'no data' : format(s.values[i]!)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
