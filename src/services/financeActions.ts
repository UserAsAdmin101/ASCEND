import { addDays, endOfMonth, format, parseISO, startOfMonth } from 'date-fns'
import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { Transaction } from '../database/schema'
import type { Paise } from '../lib/money'
import { netWorth, type LedgerData } from './calculations/finance'
import type { ImportRow } from './import/csv'

/** Loads every finance table. The calculation functions ignore soft-deleted rows themselves. */
export async function loadLedger(database: AscendDB = defaultDb): Promise<LedgerData> {
  const [accounts, transactions, assets, investmentTx, valuations, liabilities, liabilityPayments] = await Promise.all([
    database.accounts.toArray(),
    database.transactions.toArray(),
    database.investmentAssets.toArray(),
    database.investmentTransactions.toArray(),
    database.valuations.toArray(),
    database.liabilities.toArray(),
    database.liabilityPayments.toArray(),
  ])
  return { accounts, transactions, assets, investmentTx, valuations, liabilities, liabilityPayments }
}

export interface TransferInput {
  fromAccountId: string
  toAccountId: string
  amount: Paise
  date: string
  description: string
  notes?: string
}

/** Creates both legs and the pair link in one transaction, so a transfer can never be half-recorded. */
export async function createTransfer(
  input: TransferInput,
  database: AscendDB = defaultDb,
): Promise<{ out: Transaction; in: Transaction }> {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.')
  if (input.fromAccountId === input.toAccountId) throw new Error('Choose two different accounts.')
  const repos = createRepos(database)
  return database.transaction('rw', database.transactions, database.transferPairs, database.accounts, async () => {
    for (const id of [input.fromAccountId, input.toAccountId]) {
      const a = await database.accounts.get(id)
      if (!a || a.deletedAt !== null) throw new Error('That account no longer exists.')
    }
    const common = {
      amount: input.amount,
      date: input.date,
      categoryId: null,
      paymentMethod: '',
      description: input.description,
      notes: input.notes ?? '',
      recurring: false,
      importBatchId: null,
    }
    const out = await repos.transactions.create({ ...common, accountId: input.fromAccountId, type: 'transfer_out' })
    const inn = await repos.transactions.create({ ...common, accountId: input.toAccountId, type: 'transfer_in' })
    await repos.transferPairs.create({ sourceTransactionId: out.id, destinationTransactionId: inn.id })
    return { out, in: inn }
  })
}

/**
 * Soft-delete and restore for transactions. A transfer is two legs, so deleting or restoring
 * either leg does the same to the other leg and to the pair link.
 */
export function transactionTrash(database: AscendDB = defaultDb) {
  const repos = createRepos(database)
  async function group(id: string): Promise<{ legs: string[]; pairId: string | null }> {
    const pair = (await database.transferPairs.toArray()).find(
      (p) => p.sourceTransactionId === id || p.destinationTransactionId === id,
    )
    return pair
      ? { legs: [pair.sourceTransactionId, pair.destinationTransactionId], pairId: pair.id }
      : { legs: [id], pairId: null }
  }
  return {
    async softDelete(id: string): Promise<void> {
      const { legs, pairId } = await group(id)
      await database.transaction('rw', database.transactions, database.transferPairs, async () => {
        for (const leg of legs) await repos.transactions.softDelete(leg)
        if (pairId) await repos.transferPairs.softDelete(pairId)
      })
    },
    async restore(id: string): Promise<void> {
      const { legs, pairId } = await group(id)
      await database.transaction('rw', database.transactions, database.transferPairs, async () => {
        for (const leg of legs) await repos.transactions.restore(leg)
        if (pairId) await repos.transferPairs.restore(pairId)
      })
    },
  }
}

export interface ImportResult {
  batchId: string
  imported: number
  skipped: number
  rejected: number
}

/**
 * Writes only new transactions. Existing records are never changed. Rows that look like duplicates
 * are skipped unless the caller opts in, and invalid rows are always rejected. All or nothing.
 */
export async function commitImport(
  input: { fileName: string; accountId: string; rows: ImportRow[]; includeDuplicates: boolean },
  database: AscendDB = defaultDb,
): Promise<ImportResult> {
  const repos = createRepos(database)
  const toImport = input.rows.filter(
    (r) => r.tx && (r.status === 'ok' || (input.includeDuplicates && r.status === 'duplicate')),
  )
  const rejected = input.rows.filter((r) => r.status === 'invalid').length
  const skipped = input.rows.length - toImport.length - rejected
  return database.transaction('rw', database.importBatches, database.transactions, database.accounts, async () => {
    const account = await database.accounts.get(input.accountId)
    if (!account || account.deletedAt !== null) throw new Error('Choose an account to import into.')
    const batch = await repos.importBatches.create({
      fileName: input.fileName,
      importedAt: new Date().toISOString(),
      imported: toImport.length,
      skipped,
      rejected,
    })
    for (const r of toImport) {
      const t = r.tx!
      await repos.transactions.create({
        accountId: input.accountId,
        type: t.type,
        amount: t.amount,
        date: t.date,
        categoryId: t.categoryId,
        paymentMethod: '',
        description: t.description,
        notes: '',
        recurring: false,
        importBatchId: batch.id,
      })
    }
    return { batchId: batch.id, imported: toImport.length, skipped, rejected }
  })
}

/** Writes (or updates) the net worth snapshot for one date, computed from the ledger. */
export async function saveSnapshot(date: string, database: AscendDB = defaultDb): Promise<void> {
  const data = await loadLedger(database)
  if (data.accounts.length === 0 && data.assets.length === 0 && data.liabilities.length === 0) return
  const nw = netWorth(data, date)
  const repos = createRepos(database)
  const existing = (await database.netWorthSnapshots.where('date').equals(date).toArray()).find(
    (s) => s.deletedAt === null,
  )
  const values = {
    date,
    assets: nw.assets,
    liabilities: nw.liabilities,
    netWorth: nw.netWorth,
    estimated: nw.estimated,
  }
  if (existing) await repos.netWorthSnapshots.update(existing.id, values)
  else await repos.netWorthSnapshots.create(values)
}

/**
 * Snapshots are a cache: history can always be recomputed from the ledger. This fills one snapshot per
 * month end from the first recorded activity up to today, so gaps from days the app was not opened are covered.
 */
export async function rebuildSnapshots(today: string, database: AscendDB = defaultDb): Promise<number> {
  const data = await loadLedger(database)
  const dates = [
    ...data.transactions.map((t) => t.date),
    ...data.investmentTx.map((t) => t.date),
    ...data.valuations.map((v) => v.valuationDate),
    ...data.liabilityPayments.map((p) => p.date),
  ]
    .filter(Boolean)
    .sort()
  if (dates.length === 0) {
    await saveSnapshot(today, database)
    return 0
  }
  const targets: string[] = []
  for (let m = startOfMonth(parseISO(dates[0]!)); format(m, 'yyyy-MM-dd') <= today; m = addDays(endOfMonth(m), 1)) {
    const end = format(endOfMonth(m), 'yyyy-MM-dd')
    if (end < today) targets.push(end)
  }
  targets.push(today)
  for (const d of targets) await saveSnapshot(d, database)
  return targets.length
}
