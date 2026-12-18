import { addDays, format, parseISO, startOfWeek } from 'date-fns'

export const DEFAULT_TZ = 'Asia/Kolkata'

/** Business dates are local date strings (YYYY-MM-DD) in the user timezone. */
export function localDate(value: Date | string, tz: string = DEFAULT_TZ): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/** Validate a real calendar day without interpreting it in the host time zone. */
export function isBusinessDate(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const parsed = new Date(day)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day
}

export const todayIn = (tz: string = DEFAULT_TZ): string => localDate(new Date(), tz)

export function weekRange(day: string, weekStartsOn: 0 | 1): { start: string; end: string } {
  const start = startOfWeek(parseISO(day), { weekStartsOn })
  return { start: format(start, 'yyyy-MM-dd'), end: format(addDays(start, 6), 'yyyy-MM-dd') }
}

export function hourIn(tz: string = DEFAULT_TZ, now: Date = new Date()): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(now)
  return Number(h) % 24
}

/** Local time as HH:MM in the user timezone. */
export function hhmmIn(tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24
  const m = parts.find((p) => p.type === 'minute')?.value ?? '00'
  return `${String(h).padStart(2, '0')}:${m.padStart(2, '0')}`
}

export function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const formatLongDate = (day: string): string => format(parseISO(day), 'EEEE, d MMMM yyyy')
