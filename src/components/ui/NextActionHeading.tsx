export function NextActionHeading({ label, title, detail }: { label?: string; title: string; detail?: string }) {
  return (
    <div className="min-w-0">
      {label && <p className="label mb-1">{label}</p>}
      <h2 className="serif text-3xl leading-tight">{title}</h2>
      {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
    </div>
  )
}
