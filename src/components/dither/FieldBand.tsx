import { ParticleField } from '../particles/ParticleField'

interface Props {
  /** 0..1: how much of this week's plan is done. Fills the field from the left. */
  density: number
  /** Number of open missions from earlier days, marked in the signal colour. */
  bursts: number
  caption: string
}

/**
 * The field: a dot screen filled in proportion to this week's completion, with
 * signal marks for missions carried over. The screen disintegrates under the
 * cursor and falls back into formation when it leaves.
 */
export function FieldBand({ density, bursts, caption }: Props) {
  return (
    <figure className="mb-7">
      <div className="relative h-[88px] border-y border-line">
        <ParticleField gap={10} fill={0.03 + 0.94 * density} accent={bursts} radius={100} />
      </div>
      <figcaption className="mono mt-2.5 flex items-center gap-2 text-[8.5px] uppercase tracking-[0.1em] text-muted">
        <span className="size-1.5 shrink-0 bg-accent" aria-hidden />
        <span className="truncate">{caption}</span>
      </figcaption>
    </figure>
  )
}
