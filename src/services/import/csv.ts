import { isValid, parse } from 'date-fns'
import { parseRupees, type Paise } from '../../lib/money'
import { duplicateKey } from '../calculations/finance'
import type { Category, TransactionType } from '../../database/schema'

/** RFC 4180 style parser: quoted fields, escaped quotes, CRLF or LF, and comma, semicolon or tab delimiters. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const first = clean.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = [',', ';', '\t'].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0]![0]
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]!
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === delimiter) {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((f) => f.trim() !== '')) rows.push(row)
      row = []
    } else field += c
  }
  row.push(field)
  if (row.some((f) => f.trim() !== '')) rows.push(row)
  return rows.map((r) => r.map((f) => f.trim()))
}

export type ImportField = 'date' | 'description' | 'amount' | 'type' | 'debit' | 'credit' | 'category'
export type Mapping = Partial<Record<ImportField, number>>

const GUESS: Record<ImportField, RegExp> = {
  date: /^(date|txn date|transaction date|value date|posted)/i,
  description: /(description|narration|details|particulars|memo|payee|remarks)/i,
  amount: /^(amount|amt|value)$/i,
  type: /^(type|dr\/cr|cr\/dr|direction)$/i,
  debit: /(debit|withdrawal|paid out|dr\b)/i,
  credit: /(credit|deposit|paid in|cr\b)/i,
  category: /^(category|group)$/i,
}

export function guessMapping(header: string[]): Mapping {
  const m: Mapping = {}
  for (const field of Object.keys(GUESS) as ImportField[]) {
    const idx = header.findIndex((h, i) => GUESS[field].test(h) && !Object.values(m).includes(i))
    if (idx !== -1) m[field] = idx
  }
  return m
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Returns YYYY-MM-DD or null. Day first is assumed for numeric dates (Indian statements). */
export function parseDate(input: string): string | null {
  const s = input.trim()
  if (!s) return null
  let y: number, mo: number, d: number
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)
  if (m) {
    y = +m[1]!
    mo = +m[2]!
    d = +m[3]!
  } else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s))) {
    d = +m[1]!
    mo = +m[2]!
    y = +m[3]!
    if (m[3]!.length === 2) y += 2000
  } else if ((m = /^(\d{1,2})[ -]([A-Za-z]{3})[a-z]*[ ,-]+(\d{2}|\d{4})$/.exec(s))) {
    d = +m[1]!
    mo = MONTHS.indexOf(m[2]!.toLowerCase()) + 1
    y = +m[3]!
    if (m[3]!.length === 2) y += 2000
    if (mo === 0) return null
  } else return null
  if (y < 2000 || y > 2100) return null
  const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return isValid(parse(iso, 'yyyy-MM-dd', new Date())) ? iso : null
}

function amountOf(raw: string): { paise: Paise; negative: boolean } | null {
  let s = raw.trim()
  if (!s) return null
  let negative = false
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1)
  }
  if (/cr$/i.test(s)) s = s.replace(/\s*cr$/i, '')
  if (/dr$/i.test(s)) {
    negative = true
    s = s.replace(/\s*dr$/i, '')
  }
  const p = parseRupees(s)
  if (p === null) return null
  return { paise: Math.abs(p), negative: negative || p < 0 }
}

export interface ImportRow {
  line: number
  status: 'ok' | 'duplicate' | 'invalid'
  reasons: string[]
  tx?: {
    date: string
    amount: Paise
    type: Extract<TransactionType, 'income' | 'expense'>
    description: string
    categoryId: string | null
  }
}

export interface PreviewOptions {
  accountId: string
  existingKeys: Set<string>
  categories: Category[]
  /** For statements where outflows are positive numbers. */
  positiveIsExpense?: boolean
}

export function buildPreview(rows: string[][], mapping: Mapping, opts: PreviewOptions): ImportRow[] {
  const cell = (r: string[], f: ImportField) => (mapping[f] === undefined ? '' : (r[mapping[f]!] ?? ''))
  const catByName = new Map(opts.categories.map((c) => [c.name.toLowerCase(), c.id]))
  return rows.map((r, i) => {
    const line = i + 2
    const reasons: string[] = []
    const date = parseDate(cell(r, 'date'))
    if (!date) reasons.push(`Unreadable date “${cell(r, 'date')}”`)

    let paise = 0
    let type: 'income' | 'expense' | null = null
    if (mapping.debit !== undefined || mapping.credit !== undefined) {
      const debit = amountOf(cell(r, 'debit'))
      const credit = amountOf(cell(r, 'credit'))
      if (debit && debit.paise > 0 && !(credit && credit.paise > 0)) {
        paise = debit.paise
        type = 'expense'
      } else if (credit && credit.paise > 0 && !(debit && debit.paise > 0)) {
        paise = credit.paise
        type = 'income'
      } else reasons.push('Needs exactly one of debit or credit')
    } else {
      const a = amountOf(cell(r, 'amount'))
      if (!a) reasons.push(`Unreadable amount “${cell(r, 'amount')}”`)
      else if (a.paise === 0) reasons.push('Amount is zero')
      else {
        paise = a.paise
        const t = cell(r, 'type')
        if (/^(dr|debit|expense|withdraw)/i.test(t)) type = 'expense'
        else if (/^(cr|credit|income|deposit)/i.test(t)) type = 'income'
        else type = (opts.positiveIsExpense ? !a.negative : a.negative) ? 'expense' : 'income'
      }
    }
    if (reasons.length || !date || !type) return { line, status: 'invalid' as const, reasons }

    const description = cell(r, 'description')
    const categoryId = catByName.get(cell(r, 'category').toLowerCase()) ?? null
    const key = duplicateKey({ date, amount: paise, type, accountId: opts.accountId, description })
    const tx = { date, amount: paise, type, description, categoryId }
    return opts.existingKeys.has(key)
      ? { line, status: 'duplicate' as const, reasons: ['Matches an existing transaction'], tx }
      : { line, status: 'ok' as const, reasons: [], tx }
  })
}

export function toCsv(rows: string[][]): string {
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  return rows.map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n'
}
