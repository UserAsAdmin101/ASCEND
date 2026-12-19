import type { Account } from '../../database/schema'
import { inputClass } from '../../components/ui/Button'
export function MoneyInput({
  value,
  onChange,
  label,
  allowZero = false,
}: {
  value: string
  onChange: (v: string) => void
  label?: string
  allowZero?: boolean
}) {
  return (
    <div className="relative">
      <span
        className="mono pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-muted"
        aria-hidden
      >
        ₹
      </span>
      <input
        className={`${inputClass} num pl-7`}
        inputMode="decimal"
        placeholder={allowZero ? '0.00' : '0.00'}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
      />
    </div>
  )
}

export function AccountSelect({
  accounts,
  value,
  onChange,
  label,
  allowNone,
}: {
  accounts: Account[]
  value: string
  onChange: (v: string) => void
  label?: string
  allowNone?: string
}) {
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {allowNone ? <option value="">{allowNone}</option> : null}
      {accounts
        .filter((a) => a.deletedAt === null && !a.archived)
        .map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
    </select>
  )
}
