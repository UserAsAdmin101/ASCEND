import type { BaseRecord } from '../database/schema'

/**
 * Makes the active link rows for one owner match `wanted` target IDs.
 * `rows` must include soft-deleted rows so a re-added link is restored instead of duplicated.
 */
export async function syncLinks<R extends BaseRecord>(opts: {
  rows: R[]
  targetOf: (row: R) => string
  wanted: string[]
  create: (targetId: string) => Promise<unknown>
  softDelete: (id: string) => Promise<void>
  restore: (id: string) => Promise<void>
}): Promise<void> {
  const wanted = new Set(opts.wanted)
  const byTarget = new Map<string, R>()
  for (const row of opts.rows) byTarget.set(opts.targetOf(row), row)

  for (const row of opts.rows) {
    if (row.deletedAt === null && !wanted.has(opts.targetOf(row))) await opts.softDelete(row.id)
  }
  for (const target of wanted) {
    const existing = byTarget.get(target)
    if (!existing) await opts.create(target)
    else if (existing.deletedAt !== null) await opts.restore(existing.id)
  }
}
