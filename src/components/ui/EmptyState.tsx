import type { ReactNode } from 'react'

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-mark" aria-hidden>
        —
      </span>
      <p className="mt-2 text-[13px] font-semibold">{title}</p>
      {children ? <p className="mx-auto mt-1 max-w-prose text-[12.5px] text-muted">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
