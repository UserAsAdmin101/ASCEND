import { type AscendDB, softDeleteTables } from './db'

/**
 * Categories are the vocabulary ASCEND seeds itself (mission, skill, resource
 * and finance lists), so they are setup rather than work. Settings hold
 * configuration and are already left out by `softDeleteTables`.
 */
const SETUP_TABLES = new Set(['categories'])

/**
 * How many records the app holds: what a backup actually protects. Counting
 * every table (categories, settings) made the reminder claim 50 records on a
 * fresh install after a single mission.
 */
export async function countRecords(database: AscendDB): Promise<number> {
  let total = 0
  for (const table of softDeleteTables(database)) {
    if (SETUP_TABLES.has(table.name)) continue
    total += await table.count()
  }
  return total
}
