import { ChevronDown } from 'lucide-react'
import type { ReactNode, Ref } from 'react'

type DisclosureProps = {
  title: string
  summary?: string
  children: ReactNode
  compact?: boolean
  detailsRef?: Ref<HTMLDetailsElement>
}

export function Disclosure({ title, summary, children, compact, detailsRef }: DisclosureProps) {
  return (
    <details ref={detailsRef} className={'group border border-line bg-surface ' + (compact ? 'rounded-sm' : '')}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 outline-offset-[-3px] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block break-words text-sm font-medium">{title}</span>
          {summary && <span className="block break-words text-xs text-muted">{summary}</span>}
        </span>
        <ChevronDown
          size={16}
          aria-hidden
          className="shrink-0 motion-safe:transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="min-w-0 border-t border-line px-3 py-3">{children}</div>
    </details>
  )
}
