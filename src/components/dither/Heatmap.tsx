import { format, parseISO } from 'date-fns'
import { heatLevel, type HeatCell } from '../../services/calculations/dashboard'

/** Weeks as columns, days as rows. Each cell carries a text label, so it never relies on color or pattern alone. */
export function Heatmap({ cells, today, weeks = 13 }: { cells: HeatCell[]; today: string; weeks?: number }) {
  const max = Math.max(0, ...cells.map((c) => c.count))
  return (
    <div>
      <div
        role="img"
        aria-label={`Activity over the last ${weeks} weeks: ${cells.reduce((s, c) => s + c.count, 0)} completed missions and study sessions`}
        className="grid gap-[3px]"
        style={{
          gridTemplateRows: 'repeat(7, 1fr)',
          gridAutoFlow: 'column',
          gridTemplateColumns: `repeat(${weeks}, 1fr)`,
        }}
      >
        {cells.map((c) => (
          <i
            key={c.date}
            title={`${format(parseISO(c.date), 'EEE d MMM')}: ${c.count}`}
            className={`heat-cell ${c.future ? 'opacity-30' : ''} heat-${heatLevel(c.count, max)} ${c.date === today ? 'heat-today' : ''}`}
          />
        ))}
      </div>
      <div className="label mt-3 flex items-center gap-2 text-[8.5px]">
        <span>Less</span>
        <span className="inline-flex gap-0.5">
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className={`heat-cell heat-${l} inline-block !size-2.5`} />
          ))}
        </span>
        <span>More</span>
      </div>
    </div>
  )
}
