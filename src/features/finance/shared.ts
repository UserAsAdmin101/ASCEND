import type { Account } from '../../database/schema'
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

export { MoneyInput, AccountSelect } from './MoneyInputs'
export const money = formatINR

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' })
}
