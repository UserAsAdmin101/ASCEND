import type { Account } from '../../database/schema'
import { inputClass } from '../../components/ui/Button'
import { formatINR, parseRupees } from '../../lib/money'

export const ACCOUNT_TYPES: Record<Account['type'], string> = {
  cash: 'Cash',
  bank: 'Bank account',
  savings: 'Savings',
  emergency_fund: 'Emergency fund',
  wallet: 'Wallet',
}

/** Positive rupee amount from a text field, or null when blank or invalid. */
export function rupeesToPaise(text: string): number | null {
  const p = parseRupees(text)
  return p !== null && p > 0 ? p : null
}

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

export const money = formatINR

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' })
}
