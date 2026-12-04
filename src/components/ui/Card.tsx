import type { HTMLAttributes, ReactNode } from 'react'

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={`border border-line bg-surface p-5 ${className}`} {...rest} />
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="mb-4 flex items-center justify-between gap-3">
      <h2 className="label">{title}</h2>
      {action}
    </header>
  )
}
