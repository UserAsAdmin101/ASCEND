import type { ReactNode } from 'react'
import { Link } from 'react-router'

const base = 'inline-flex items-center gap-1 border border-line bg-elevated px-2 py-0.5 text-xs text-fg'

/** A small pill that names a related record. It links to the record when it has a page. */
export function RelationChip({ to, title, children }: { to?: string; title?: string; children: ReactNode }) {
  if (to)
    return (
      <Link to={to} title={title} className={`${base} hover:border-fg hover:text-accent-text`}>
        {children}
      </Link>
    )
  return (
    <span title={title} className={base}>
      {children}
    </span>
  )
}
