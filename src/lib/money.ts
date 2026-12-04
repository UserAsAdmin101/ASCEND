/**
 * Money is stored as integer paise. Quantities are integer micro-units (1e-6)
 * and unit prices are integer 1e-4 rupees, so products are exact (BigInt).
 */
export type Paise = number

export function parseRupees(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, '')
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned)
  if (!match) return null
  const [, sign, whole = '0', frac = ''] = match
  const paise = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  if (!Number.isSafeInteger(paise)) return null
  return sign === '-' ? -paise : paise
}

export function formatINR(paise: Paise): string {
  const negative = paise < 0
  const abs = Math.abs(paise)
  const rupees = new Intl.NumberFormat('en-IN').format(BigInt(Math.trunc(abs / 100)))
  const frac = String(abs % 100).padStart(2, '0')
  return `${negative ? '-' : ''}₹${rupees}.${frac}`
}

/** quantityMicro (1e-6 units) x priceE4 (1e-4 rupees per unit) -> paise, rounded half away from zero. */
export function valueInPaise(quantityMicro: number, priceE4: number): Paise {
  const product = BigInt(quantityMicro) * BigInt(priceE4)
  const negative = product < 0n
  const abs = negative ? -product : product
  const rounded = (abs + 50_000_000n) / 100_000_000n
  return Number(negative ? -rounded : rounded)
}

/** Parses a non-negative decimal string into an integer scaled by 10^decimals, or null if invalid or too precise. */
export function parseScaled(input: string, decimals: number): number | null {
  const m = new RegExp(`^(\\d+)(?:\\.(\\d{1,${decimals}}))?$`).exec(input.replace(/[,\s]/g, ''))
  if (!m) return null
  const value = Number(m[1]) * 10 ** decimals + Number((m[2] ?? '').padEnd(decimals, '0') || 0)
  return Number.isSafeInteger(value) ? value : null
}

/** Inverse of parseScaled, without trailing zeros. */
export function formatScaled(value: number, decimals: number): string {
  const whole = Math.trunc(value / 10 ** decimals)
  const frac = String(value % 10 ** decimals)
    .padStart(decimals, '0')
    .replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : String(whole)
}

/** Whole-rupee display for headline numbers, rounded half away from zero. */
export function formatINRWhole(paise: Paise): string {
  const abs = Math.abs(paise)
  const rupees = new Intl.NumberFormat('en-IN').format(BigInt(Math.floor((abs + 50) / 100)))
  return `${paise < 0 ? '-' : ''}₹${rupees}`
}

/** Plain decimal for CSV export, e.g. 123450 -> "1234.50". */
export function paiseToDecimal(paise: Paise): string {
  const abs = Math.abs(paise)
  return `${paise < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

/** Short amounts for chart labels: ₹950, ₹4.5k, ₹1.2L, ₹3.4Cr. */
export function formatCompactINR(paise: Paise): string {
  const rupees = Math.round(Math.abs(paise) / 100)
  const trim = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, '')
  const body =
    rupees >= 1e7
      ? `${trim(rupees / 1e7)}Cr`
      : rupees >= 1e5
        ? `${trim(rupees / 1e5)}L`
        : rupees >= 1e3
          ? `${trim(rupees / 1e3)}k`
          : String(rupees)
  return `${paise < 0 ? '-' : ''}₹${body}`
}
