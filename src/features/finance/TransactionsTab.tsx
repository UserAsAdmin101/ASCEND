import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { db } from '../../database/db'
import { repos } from '../../database/repositories'
import type { Account, Category, Transaction } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR, paiseToDecimal } from '../../lib/money'
import { trash } from '../../lib/trash'
import { duplicateKey } from '../../services/calculations/finance'
import { commitImport, createTransfer, transactionTrash } from '../../services/financeActions'
import {
  buildPreview,
  guessMapping,
  parseCsv,
  toCsv,
  type ImportField,
  type ImportRow,
  type Mapping,
} from '../../services/import/csv'
import { toast } from '../../stores/toasts'
import { AccountSelect, MoneyInput, monthLabel, rupeesToPaise } from './shared'
import { useLedger, type LedgerBundle } from './useLedger'

type Kind = 'expense' | 'income' | 'transfer'
const KIND_LABEL: Record<Kind, string> = { expense: 'Expense', income: 'Income', transfer: 'Transfer' }
const METHODS = ['UPI', 'Debit card', 'Credit card', 'Cash', 'Net banking', 'Bank transfer']
const PAGE = 100

export function TransactionsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const bundle = useLedger()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | Kind>('all')
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [month, setMonth] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [dialog, setDialog] = useState<Transaction | 'new' | null>(null)
  const [importing, setImporting] = useState(false)

  const rows = useMemo(() => {
    if (!bundle) return []
    const q = query.trim().toLowerCase()
    return bundle.ledger.transactions
      .filter((t) => t.deletedAt === null)
      .filter((t) => (kind === 'all' ? true : kind === 'transfer' ? t.type.startsWith('transfer') : t.type === kind))
      .filter(
        (t) =>
          (!categoryId || t.categoryId === categoryId) &&
          (!accountId || t.accountId === accountId) &&
          (!month || t.date.startsWith(month)),
      )
      .filter((t) => !q || t.description.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }, [bundle, query, kind, categoryId, accountId, month])

  if (!bundle) return null
  const { ledger, categories } = bundle
  const accounts = ledger.accounts.filter((a) => a.deletedAt === null)
  const activeAccounts = accounts.filter((a) => !a.archived)
  const catName = new Map(categories.map((c) => [c.id, c.name]))
  const accName = new Map(accounts.map((a) => [a.id, a.name]))
  const months = [...new Set(ledger.transactions.filter((t) => t.deletedAt === null).map((t) => t.date.slice(0, 7)))]
    .sort()
    .reverse()

  if (accounts.length === 0)
    return (
      <EmptyState
        title="Add an account first"
        action={
          <Link
            className="mono text-[10px] uppercase tracking-[0.08em] underline underline-offset-[3px]"
            to="/finance/accounts"
          >
            Go to Accounts
          </Link>
        }
      >
        Transactions belong to an account, so balances and net worth stay accurate.
      </EmptyState>
    )

  function exportCsv() {
    const data = [
      ['Date', 'Type', 'Account', 'Category', 'Description', 'Amount (INR)', 'Payment method', 'Notes'],
      ...rows.map((t) => [
        t.date,
        t.type.replace('_', ' '),
        accName.get(t.accountId) ?? '',
        t.categoryId ? (catName.get(t.categoryId) ?? '') : '',
        t.description,
        paiseToDecimal(t.amount),
        t.paymentMethod,
        t.notes,
      ]),
    ]
    const url = URL.createObjectURL(new Blob([toCsv(data)], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `ascend-transactions-${todayIn(tz)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast(`Exported ${rows.length} transactions`, { tone: 'success' })
  }

  const signed = (t: Transaction) => (t.type === 'income' || t.type === 'transfer_in' ? '+' : '−')
  return (
    <div className="space-y-4">
      <div className="toolbar !mb-0 !border-t-0 !pt-0">
        <input
          type="search"
          className={`${inputClass} w-56!`}
          aria-label="Search transactions"
          placeholder="Search description"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(PAGE)
          }}
        />
        {(['all', 'expense', 'income', 'transfer'] as const).map((k) => (
          <button
            key={k}
            type="button"
            className={`chip-toggle ${kind === k ? 'on' : ''}`}
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k)
              setLimit(PAGE)
            }}
          >
            {k === 'all' ? 'All' : KIND_LABEL[k]}
          </button>
        ))}
        <select
          className={`${inputClass} w-40!`}
          aria-label="Category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value)
            setLimit(PAGE)
          }}
        >
          <option value="">Any category</option>
          {categories
            .filter((c) => c.type === 'expense' || c.type === 'income')
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <select
          className={`${inputClass} w-40!`}
          aria-label="Account"
          value={accountId}
          onChange={(e) => {
            setAccountId(e.target.value)
            setLimit(PAGE)
          }}
        >
          <option value="">Any account</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select
          className={`${inputClass} w-36!`}
          aria-label="Month"
          value={month}
          onChange={(e) => {
            setMonth(e.target.value)
            setLimit(PAGE)
          }}
        >
          <option value="">All time</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        <Button onClick={() => setImporting(true)}>
          <Upload size={14} aria-hidden /> Import CSV
        </Button>
        <Button onClick={exportCsv} disabled={rows.length === 0}>
          <Download size={14} aria-hidden /> Export CSV
        </Button>
        <Button variant="primary" onClick={() => setDialog('new')}>
          <Plus size={14} aria-hidden /> Add transaction
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={
            ledger.transactions.some((t) => t.deletedAt === null)
              ? 'No transactions match these filters'
              : 'No transactions yet'
          }
        >
          Add one, or import a bank statement as CSV.
        </EmptyState>
      ) : (
        <>
          <table className="tbl">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Account</th>
                <th className="r">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((t) => {
                const transfer = t.type.startsWith('transfer')
                return (
                  <tr key={t.id}>
                    <td className="num whitespace-nowrap text-[12px]">{t.date}</td>
                    <td>
                      <span className="font-semibold">{t.description || (transfer ? 'Transfer' : '—')}</span>
                      {t.recurring ? <span className="tag tag-mute ml-2">Recurring</span> : null}
                      {t.paymentMethod ? (
                        <span className="mono ml-2 text-[9px] uppercase text-muted">{t.paymentMethod}</span>
                      ) : null}
                    </td>
                    <td className="text-muted">
                      {transfer ? (
                        <span className="tag">{t.type === 'transfer_out' ? 'Transfer out' : 'Transfer in'}</span>
                      ) : t.categoryId ? (
                        (catName.get(t.categoryId) ?? '—')
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="text-muted">{accName.get(t.accountId) ?? '—'}</td>
                    <td
                      className={`r font-semibold ${t.type === 'income' ? 'text-green' : ''} ${transfer ? 'text-muted' : ''}`}
                    >
                      {signed(t)}
                      {formatINR(t.amount)}
                    </td>
                    <td className="r whitespace-nowrap">
                      {!transfer ? (
                        <IconButton
                          className="border-transparent"
                          aria-label={`Edit ${t.description || 'transaction'}`}
                          onClick={() => setDialog(t)}
                        >
                          <Pencil size={13} />
                        </IconButton>
                      ) : null}
                      <IconButton
                        className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                        aria-label={`Move ${t.description || 'transaction'} to Trash`}
                        onClick={() =>
                          void trash(
                            transactionTrash(db),
                            t.id,
                            transfer ? 'Transfer moved to Trash (both sides)' : 'Moved to Trash',
                          )
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="flex items-center justify-between">
            <span className="mono text-[9.5px] uppercase tracking-[0.08em] text-muted">
              Showing {Math.min(limit, rows.length)} of {rows.length}
            </span>
            {rows.length > limit ? <Button onClick={() => setLimit(limit + PAGE)}>Show more</Button> : null}
          </div>
        </>
      )}

      <TransactionDialog
        bundle={bundle}
        activeAccounts={activeAccounts}
        target={dialog}
        onClose={() => setDialog(null)}
      />
      <ImportDialog open={importing} accounts={activeAccounts} bundle={bundle} onClose={() => setImporting(false)} />
    </div>
  )
}

function TransactionDialog({
  bundle,
  activeAccounts,
  target,
  onClose,
}: {
  bundle: LedgerBundle
  activeAccounts: Account[]
  target: Transaction | 'new' | null
  onClose: () => void
}) {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [kind, setKind] = useState<Kind>('expense')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState('')
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [method, setMethod] = useState('')
  const [description, setDescription] = useState('')
  const [notes, setNotes] = useState('')
  const [recurring, setRecurring] = useState(false)
  const lastTarget = useRef<typeof target>(null)

  if (target !== lastTarget.current) {
    lastTarget.current = target
    if (target === 'new') {
      setKind('expense')
      setAmount('')
      setDate(todayIn(tz))
      setAccountId(activeAccounts[0]?.id ?? '')
      setToAccountId(activeAccounts[1]?.id ?? '')
      setCategoryId('')
      setMethod('')
      setDescription('')
      setNotes('')
      setRecurring(false)
    } else if (target) {
      setKind(target.type === 'income' ? 'income' : 'expense')
      setAmount((target.amount / 100).toFixed(2))
      setDate(target.date)
      setAccountId(target.accountId)
      setCategoryId(target.categoryId ?? '')
      setMethod(target.paymentMethod)
      setDescription(target.description)
      setNotes(target.notes)
      setRecurring(target.recurring)
    }
  }
  const editing = target !== null && target !== 'new'
  const cats = bundle.categories.filter((c) => c.type === (kind === 'income' ? 'income' : 'expense'))

  async function save() {
    const paise = rupeesToPaise(amount)
    if (paise === null) return 'Enter an amount greater than zero, like 250 or 250.50.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Choose a date.'
    if (!accountId) return 'Choose an account.'
    try {
      if (kind === 'transfer') {
        if (!toAccountId) return 'Choose the account the money goes to.'
        await createTransfer(
          { fromAccountId: accountId, toAccountId, amount: paise, date, description: description.trim() },
          db,
        )
        return
      }
      const data = {
        accountId,
        type: kind,
        amount: paise,
        date,
        categoryId: categoryId || null,
        paymentMethod: method.trim(),
        description: description.trim(),
        notes: notes.trim(),
        recurring: kind === 'income' && recurring,
      }
      if (editing) await repos.transactions.update((target as Transaction).id, data)
      else await repos.transactions.create({ ...data, importBatchId: null })
    } catch (e) {
      return e instanceof Error ? e.message : 'Could not save.'
    }
  }

  return (
    <FormDialog
      open={target !== null}
      title={editing ? 'Edit transaction' : 'Add transaction'}
      submitLabel={editing ? 'Save changes' : 'Add transaction'}
      onClose={onClose}
      onSubmit={save}
    >
      {!editing ? (
        <div className="flex gap-2" role="group" aria-label="Type">
          {(['expense', 'income', 'transfer'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`chip-toggle ${kind === k ? 'on' : ''}`}
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-4">
        <Field label="Amount">
          <MoneyInput value={amount} onChange={setAmount} label="Amount" />
        </Field>
        <Field label="Date">
          <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={kind === 'transfer' ? 'From account' : 'Account'}>
          <AccountSelect accounts={activeAccounts} value={accountId} onChange={setAccountId} label="Account" />
        </Field>
        {kind === 'transfer' ? (
          <Field label="To account">
            <AccountSelect
              accounts={activeAccounts.filter((a) => a.id !== accountId)}
              value={toAccountId}
              onChange={setToAccountId}
              label="To account"
              allowNone="Choose…"
            />
          </Field>
        ) : (
          <Field label="Category">
            <select
              className={inputClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Category"
            >
              <option value="">None</option>
              {cats.map((c: Category) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {kind !== 'transfer' ? (
        <Field label="Payment method (optional)">
          <input
            className={inputClass}
            list="methods"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            maxLength={30}
          />
          <datalist id="methods">
            {METHODS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </Field>
      ) : null}
      <Field label="Description">
        <input
          className={inputClass}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={120}
          placeholder={kind === 'income' ? 'November salary' : kind === 'transfer' ? 'Move to savings' : 'Groceries'}
        />
      </Field>
      {kind !== 'transfer' ? (
        <Field label="Notes (optional)">
          <textarea className={`${inputClass} h-16 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      ) : null}
      {kind === 'income' ? (
        <label className="flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} /> Recurring
          income (for example, salary)
        </label>
      ) : null}
      {kind === 'transfer' ? (
        <p className="-mt-1 text-[12px] text-muted">
          A transfer moves money between your accounts. It is not income or an expense and does not change net worth.
        </p>
      ) : null}
    </FormDialog>
  )
}

const FIELDS: { id: ImportField; label: string }[] = [
  { id: 'date', label: 'Date' },
  { id: 'description', label: 'Description' },
  { id: 'amount', label: 'Amount (signed)' },
  { id: 'debit', label: 'Debit' },
  { id: 'credit', label: 'Credit' },
  { id: 'type', label: 'Type (Dr/Cr)' },
  { id: 'category', label: 'Category' },
]

function ImportDialog({
  open,
  accounts,
  bundle,
  onClose,
}: {
  open: boolean
  accounts: Account[]
  bundle: LedgerBundle
  onClose: () => void
}) {
  const [fileName, setFileName] = useState('')
  const [table, setTable] = useState<string[][] | null>(null)
  const [mapping, setMapping] = useState<Mapping>({})
  const [accountId, setAccountId] = useState('')
  const [positiveIsExpense, setPositiveIsExpense] = useState(false)
  const [includeDuplicates, setIncludeDuplicates] = useState(false)
  const [error, setError] = useState('')
  const [wasOpen, setWasOpen] = useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFileName('')
      setTable(null)
      setMapping({})
      setAccountId(accounts[0]?.id ?? '')
      setPositiveIsExpense(false)
      setIncludeDuplicates(false)
      setError('')
    }
  }

  const header = table?.[0] ?? []
  const body = useMemo(() => table?.slice(1) ?? [], [table])
  const existing = useMemo(
    () =>
      new Set(
        bundle.ledger.transactions
          .filter((t) => t.deletedAt === null && t.type !== 'transfer_in' && t.type !== 'transfer_out')
          .map((t) =>
            duplicateKey({
              date: t.date,
              amount: t.amount,
              type: t.type,
              accountId: t.accountId,
              description: t.description,
            }),
          ),
      ),
    [bundle],
  )
  const preview: ImportRow[] = useMemo(
    () =>
      table && accountId
        ? buildPreview(body, mapping, {
            accountId,
            existingKeys: existing,
            categories: bundle.categories.filter((c) => c.type === 'expense' || c.type === 'income'),
            positiveIsExpense,
          })
        : [],
    [table, body, mapping, accountId, existing, bundle.categories, positiveIsExpense],
  )
  const counts = {
    ok: preview.filter((r) => r.status === 'ok').length,
    dup: preview.filter((r) => r.status === 'duplicate').length,
    bad: preview.filter((r) => r.status === 'invalid').length,
  }
  const toImport = counts.ok + (includeDuplicates ? counts.dup : 0)

  async function pick(file: File | undefined) {
    setError('')
    if (!file) return
    if (!/\.csv$|\.txt$/i.test(file.name))
      return setError('Choose a .csv file. For Excel files, use Save As, CSV first.')
    if (file.size > 5 * 1024 * 1024) return setError('That file is larger than 5 MB.')
    const parsed = parseCsv(await file.text())
    if (parsed.length < 2) return setError('The file needs a header row and at least one data row.')
    if (parsed.length > 5001)
      return setError('Import is limited to 5,000 rows at a time. Split the file and import it in parts.')
    setFileName(file.name)
    setTable(parsed)
    setMapping(guessMapping(parsed[0]!))
  }

  async function run() {
    if (!accountId) return 'Choose an account.'
    if (mapping.date === undefined) return 'Choose the Date column.'
    if (mapping.amount === undefined && mapping.debit === undefined && mapping.credit === undefined)
      return 'Choose an Amount column, or Debit and Credit columns.'
    if (toImport === 0) return 'There is nothing to import.'
    try {
      const r = await commitImport({ fileName, accountId, rows: preview, includeDuplicates }, db)
      toast(`Imported ${r.imported} · skipped ${r.skipped} · rejected ${r.rejected}`, { tone: 'success', ms: 6000 })
    } catch (e) {
      return e instanceof Error ? e.message : 'Import failed. Nothing was changed.'
    }
  }

  return (
    <FormDialog
      open={open}
      title="Import transactions from CSV"
      submitLabel={`Import ${toImport || ''}`.trim()}
      onClose={onClose}
      onSubmit={run}
    >
      <Field label="Import into account">
        <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} label="Import into account" />
      </Field>
      <div>
        <input
          id="csv-file"
          type="file"
          accept=".csv,text/csv,.txt"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            void pick(file)
          }}
        />
        <label
          htmlFor="csv-file"
          className="inline-flex h-9 cursor-pointer items-center gap-2 border border-fg px-3.5 text-[12.5px] font-semibold hover:bg-fg hover:text-bg"
        >
          <Upload size={14} aria-hidden /> {fileName || 'Choose CSV file'}
        </label>
        <p className="mt-2 text-[12px] text-muted">
          Existing transactions are never changed. Excel files: save as CSV first.
        </p>
        {error ? (
          <p role="alert" className="mt-2 text-[12.5px] text-danger">
            {error}
          </p>
        ) : null}
      </div>
      {table ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map((f) => (
              <label key={f.id} className="block">
                <span className="label mb-1 block text-[8.5px]">{f.label}</span>
                <select
                  className={inputClass}
                  aria-label={`Column for ${f.label}`}
                  value={mapping[f.id] ?? ''}
                  onChange={(e) =>
                    setMapping({ ...mapping, [f.id]: e.target.value === '' ? undefined : Number(e.target.value) })
                  }
                >
                  <option value="">Not used</option>
                  {header.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Column ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={positiveIsExpense}
              onChange={(e) => setPositiveIsExpense(e.target.checked)}
            />{' '}
            Positive amounts are expenses (credit card statements)
          </label>
          <div className="border border-line p-3" role="status">
            <p className="mono text-[10px] uppercase tracking-[0.08em]">
              <span className="text-green">{counts.ok} new</span> ·{' '}
              <span className="text-warning">{counts.dup} possible duplicates</span> ·{' '}
              <span className="text-accent-text">{counts.bad} invalid</span>
            </p>
            {counts.dup > 0 ? (
              <label className="mt-2 flex items-center gap-2 text-[12.5px]">
                <input
                  type="checkbox"
                  checked={includeDuplicates}
                  onChange={(e) => setIncludeDuplicates(e.target.checked)}
                />{' '}
                Also import the possible duplicates
              </label>
            ) : null}
            {preview
              .filter((r) => r.status === 'invalid')
              .slice(0, 5)
              .map((r) => (
                <p key={r.line} className="mt-1 text-[12px] text-danger">
                  Row {r.line}: {r.reasons.join('; ')}
                </p>
              ))}
            {preview
              .slice(0, 4)
              .filter((r) => r.tx)
              .map((r) => (
                <p key={'p' + r.line} className="num mt-1 text-[12px] text-muted">
                  {r.tx!.date} · {r.tx!.type} · {formatINR(r.tx!.amount)} · {r.tx!.description || '—'}
                </p>
              ))}
          </div>
        </>
      ) : null}
    </FormDialog>
  )
}
