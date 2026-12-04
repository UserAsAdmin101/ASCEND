import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { SCHEMA_VERSION } from '../../src/database/migrations'
import { accountBalance, duplicateKey, netWorth } from '../../src/services/calculations/finance'
import { buildPreview } from '../../src/services/import/csv'
import {
  commitImport,
  createTransfer,
  loadLedger,
  rebuildSnapshots,
  saveSnapshot,
  transactionTrash,
} from '../../src/services/financeActions'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import Dexie from 'dexie'

let n = 0
let db: AscendDB
let repos: Repos
const acct = (name: string, openingBalance = 0) =>
  repos.accounts.create({ name, type: 'bank', openingBalance, archived: false, notes: '' })
const exp = (accountId: string, amount: number, date: string, description = '') =>
  repos.transactions.create({
    accountId,
    type: 'expense',
    amount,
    date,
    categoryId: null,
    paymentMethod: '',
    description,
    notes: '',
    recurring: false,
    importBatchId: null,
  })

beforeEach(async () => {
  db = new AscendDB(`fin-${++n}`)
  await db.open()
  repos = createRepos(db)
})

describe('transfers', () => {
  it('creates two legs and a pair atomically, and moves money without changing net worth', async () => {
    const a = await acct('A', 100000),
      b = await acct('B', 0)
    const before = netWorth(await loadLedger(db)).netWorth
    await createTransfer(
      { fromAccountId: a.id, toAccountId: b.id, amount: 25000, date: '2026-11-10', description: 'move' },
      db,
    )
    const ledger = await loadLedger(db)
    expect(accountBalance(a.id, ledger)).toBe(75000)
    expect(accountBalance(b.id, ledger)).toBe(25000)
    expect(netWorth(ledger).netWorth).toBe(before)
    expect(await db.transferPairs.count()).toBe(1)
    expect(await db.transactions.count()).toBe(2)
  })
  it('rejects invalid transfers without writing anything', async () => {
    const a = await acct('A')
    await expect(
      createTransfer({ fromAccountId: a.id, toAccountId: a.id, amount: 100, date: '2026-11-10', description: '' }, db),
    ).rejects.toThrow('different')
    await expect(
      createTransfer(
        { fromAccountId: a.id, toAccountId: 'missing', amount: 100, date: '2026-11-10', description: '' },
        db,
      ),
    ).rejects.toThrow('no longer exists')
    await expect(
      createTransfer({ fromAccountId: a.id, toAccountId: 'x', amount: 0, date: '2026-11-10', description: '' }, db),
    ).rejects.toThrow('greater than zero')
    expect(await db.transactions.count()).toBe(0)
    expect(await db.transferPairs.count()).toBe(0)
  })
  it('deleting and restoring either leg affects the whole transfer', async () => {
    const a = await acct('A', 100000),
      b = await acct('B', 0)
    const { out } = await createTransfer(
      { fromAccountId: a.id, toAccountId: b.id, amount: 25000, date: '2026-11-10', description: '' },
      db,
    )
    const trash = transactionTrash(db)
    await trash.softDelete(out.id)
    let ledger = await loadLedger(db)
    expect(accountBalance(a.id, ledger)).toBe(100000)
    expect(accountBalance(b.id, ledger)).toBe(0)
    await trash.restore(out.id)
    ledger = await loadLedger(db)
    expect(accountBalance(a.id, ledger)).toBe(75000)
    expect(accountBalance(b.id, ledger)).toBe(25000)
  })
  it('deleting a normal transaction only removes that one, and keeps it for backups', async () => {
    const a = await acct('A', 100000)
    const t = await exp(a.id, 1000, '2026-11-10')
    await transactionTrash(db).softDelete(t.id)
    expect(accountBalance(a.id, await loadLedger(db))).toBe(100000)
    expect(await db.transactions.count()).toBe(1)
  })
})

describe('import commit', () => {
  const header = ['Date', 'Description', 'Amount']
  it('imports new rows, skips duplicates and rejects invalid ones, never touching existing data', async () => {
    const a = await acct('A')
    const existing = await exp(a.id, 4550, '2026-11-01', 'Chai')
    const keys = new Set([
      duplicateKey({
        date: existing.date,
        amount: existing.amount,
        type: 'expense',
        accountId: a.id,
        description: 'Chai',
      }),
    ])
    const rows = buildPreview(
      [
        ['01/11/2026', 'Chai', '-45.50'],
        ['02/11/2026', 'Lunch', '-120'],
        ['bad', 'x', '5'],
        ['03/11/2026', 'Salary', '1000'],
      ],
      { date: 0, description: 1, amount: 2 },
      { accountId: a.id, existingKeys: keys, categories: [] },
    )
    const result = await commitImport({ fileName: 'stmt.csv', accountId: a.id, rows, includeDuplicates: false }, db)
    expect(result).toMatchObject({ imported: 2, skipped: 1, rejected: 1 })
    expect(await db.transactions.count()).toBe(3)
    expect((await db.transactions.get(existing.id))!.updatedAt).toBe(existing.updatedAt)
    const batch = await db.importBatches.get(result.batchId)
    expect(batch).toMatchObject({ fileName: 'stmt.csv', imported: 2, skipped: 1, rejected: 1 })
    const imported = (await db.transactions.toArray()).filter((t) => t.importBatchId === result.batchId)
    expect(imported).toHaveLength(2)
  })
  it('can include duplicates when the user opts in', async () => {
    const a = await acct('A')
    const rows = buildPreview(
      [['01/11/2026', 'Chai', '-45.50']],
      { date: 0, description: 1, amount: 2 },
      {
        accountId: a.id,
        existingKeys: new Set([
          duplicateKey({ date: '2026-11-01', amount: 4550, type: 'expense', accountId: a.id, description: 'Chai' }),
        ]),
        categories: [],
      },
    )
    expect(rows[0]!.status).toBe('duplicate')
    expect((await commitImport({ fileName: 'f', accountId: a.id, rows, includeDuplicates: true }, db)).imported).toBe(1)
  })
  it('rolls back everything if the account is missing', async () => {
    const rows = buildPreview(
      [['01/11/2026', 'x', '-5']],
      { date: 0, description: 1, amount: 2 },
      { accountId: 'nope', existingKeys: new Set(), categories: [] },
    )
    await expect(
      commitImport({ fileName: 'f', accountId: 'nope', rows, includeDuplicates: false }, db),
    ).rejects.toThrow()
    expect(await db.importBatches.count()).toBe(0)
    expect(await db.transactions.count()).toBe(0)
  })
  void header
})

describe('net worth snapshots', () => {
  it('saves one snapshot per date and updates it instead of duplicating', async () => {
    const a = await acct('A', 100000)
    await saveSnapshot('2026-11-15', db)
    await exp(a.id, 5000, '2026-11-10')
    await saveSnapshot('2026-11-15', db)
    const snaps = await db.netWorthSnapshots.toArray()
    expect(snaps).toHaveLength(1)
    expect(snaps[0]).toMatchObject({ date: '2026-11-15', netWorth: 95000, assets: 95000, liabilities: 0 })
  })
  it('rebuilds month-end history from the ledger, covering days the app was never opened', async () => {
    const a = await acct('A', 0)
    await repos.transactions.create({
      accountId: a.id,
      type: 'income',
      amount: 100000,
      date: '2026-09-10',
      categoryId: null,
      paymentMethod: '',
      description: '',
      notes: '',
      recurring: false,
      importBatchId: null,
    })
    await exp(a.id, 30000, '2026-10-20')
    const count = await rebuildSnapshots('2026-11-15', db)
    expect(count).toBe(3) // 30 Sep, 31 Oct, today
    const byDate = Object.fromEntries((await db.netWorthSnapshots.toArray()).map((s) => [s.date, s.netWorth]))
    expect(byDate).toEqual({ '2026-09-30': 100000, '2026-10-31': 70000, '2026-11-15': 70000 })
  })
  it('does nothing when there is no finance data', async () => {
    await saveSnapshot('2026-11-15', db)
    expect(await db.netWorthSnapshots.count()).toBe(0)
  })
})

describe('schema 3 migration and backups', () => {
  it('upgrades a schema-2 database without losing data', async () => {
    const v2 = new Dexie('fin-mig')
    v2.version(1).stores({ settings: 'key', missions: 'id, scheduledDate, status, skillId, categoryId' })
    v2.version(2).stores({ resources: 'id, type, status, categoryId' })
    await v2.table('missions').add({
      id: 'm1',
      title: 'Old',
      scheduledDate: '2026-11-16',
      status: 'planned',
      createdAt: 'a',
      updatedAt: 'a',
      deletedAt: null,
    })
    await v2.table('resources').add({ id: 'r1', title: 'Res', createdAt: 'a', updatedAt: 'a', deletedAt: null })
    v2.close()
    const upgraded = new AscendDB('fin-mig')
    await upgraded.open()
    expect(upgraded.verno).toBe(SCHEMA_VERSION)
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(3)
    expect((await upgraded.missions.get('m1'))?.title).toBe('Old')
    expect((await upgraded.resources.get('r1'))?.title).toBe('Res')
    expect(await upgraded.transactions.count()).toBe(0)
  })
  it('round-trips finance data through backup and restore, including deleted rows', async () => {
    const a = await acct('A', 50000)
    const t = await exp(a.id, 1000, '2026-11-10', 'Chai')
    await repos.transactions.softDelete(t.id)
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION)
    expect(backup.counts.transactions).toBe(1)
    const v = await validateBackup(backup, db)
    expect(v.ok).toBe(true)
    await db.transactions.clear()
    await db.accounts.clear()
    if (v.ok) await restoreBackup(db, v.backup)
    expect(await db.accounts.count()).toBe(1)
    expect((await db.transactions.toArray())[0]!.deletedAt).not.toBeNull()
  })
  it('restores an older schema-2 backup into schema 3', async () => {
    const backup = JSON.parse(JSON.stringify(await createBackup(db)))
    backup.schemaVersion = 2
    for (const tname of [
      'accounts',
      'transactions',
      'transferPairs',
      'investmentAssets',
      'investmentTransactions',
      'valuations',
      'liabilities',
      'liabilityPayments',
      'financialGoals',
      'goalContributions',
      'netWorthSnapshots',
      'importBatches',
    ])
      delete backup.tables[tname]
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(backup.tables)))
    backup.checksum = 'sha256:' + [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('')
    expect((await validateBackup(backup, db)).ok).toBe(true)
  })
})
