import type { ReactNode } from 'react'

/** Editorial page header: roman-numeral kicker, serif title, mono meta line. */
export function PageHead({
  index,
  kicker,
  title,
  meta,
}: {
  index: string
  kicker: string
  title: string
  meta?: ReactNode
}) {
  return (
    <header className="mb-5">
      <p className="vh-index">
        {index} / {kicker}
      </p>
      <h1 className="vh-title">{title}</h1>
      {meta ? <p className="vh-meta">{meta}</p> : null}
    </header>
  )
}
