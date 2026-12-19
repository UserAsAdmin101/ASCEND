import { usePracticePlayer } from '../../hooks/usePracticePlayer'
import { useSetting } from '../../hooks/useSetting'
import { Button } from '../../components/ui/Button'
import { demonstration } from '../../services/music'
import { SA_OPTIONS, noteName } from '../../services/pitch'
import { chordLessons, shapes } from '../../services/workshopShapes'

function Diagram({ name }: { name: string }) {
  const shape = shapes[name]!
  return (
    <figure className="w-28 border border-line p-2">
      <figcaption className="text-center text-sm font-semibold">{name}</figcaption>
      <svg viewBox="0 0 100 120" role="img" aria-label={name + ' frets from string six to one ' + [...shape].join(' ')}>
        {Array.from({ length: 6 }, (_, i) => (
          <line
            key={i}
            x1="10"
            x2="90"
            y1={20 + i * 18}
            y2={20 + i * 18}
            stroke="currentColor"
            strokeWidth={i === 0 ? 3 : 1}
          />
        ))}
        {[...shape].map((v, i) => (
          <g key={i}>
            <line x1={10 + 16 * i} x2={10 + 16 * i} y1="20" y2="110" stroke="currentColor" />
            {v === 'x' || v === '0' ? (
              <text x={10 + 16 * i} y="14" fill="currentColor" textAnchor="middle" fontSize="13">
                {v === 'x' ? '×' : '○'}
              </text>
            ) : (
              <circle cx={10 + 16 * i} cy={11 + Number(v) * 18} r="6.1" fill="currentColor" />
            )}
          </g>
        ))}
      </svg>
      <p className="text-center font-mono text-xs">{[...shape].join(' ')}</p>
    </figure>
  )
}

export function ExercisePreview({ slug, vocal }: { slug: string; vocal: boolean }) {
  const player = usePracticePlayer()
  const [saved] = useSetting<number | null>('practiceSa', null)
  const sa = saved !== null && SA_OPTIONS.includes(saved) ? saved : 60
  const example = demonstration(slug, sa)
  const chords = chordLessons[slug]
  return (
    <div className="mb-4 space-y-3 border-b border-line pb-4">
      {chords && (
        <>
          <p className="text-sm">Read from thick E to thin E. × skip · ○ open · dots show frets 1–5 from the top.</p>
          <div className="flex flex-wrap gap-2">
            {chords.map((name) => (
              <Diagram key={name} name={name} />
            ))}
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => (player.active ? player.stop() : void player.start('demo', slug, sa, 60, 4, false, 35))}>
          {player.active ? 'Stop playback' : 'Play here'}
        </Button>
        <span className="text-sm">
          {vocal ? 'Sa · ' + noteName(sa) : 'Standard tuning'} · 60 BPM{' '}
          {player.active && ' · Beat ' + (player.beat + 1) + '/' + example.beats}
        </span>
      </div>
      <p className="text-xs text-muted">Synthesized guide · {example.hint}</p>
      {player.error && <p role="alert">{player.error}</p>}
    </div>
  )
}
