import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import type { Account, AccountType, Liability } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR, parseRupees } from '../../lib/money'
import { trash } from '../../lib/trash'
import { accountBalance, liabilityOutstanding } from '../../services/calculations/finance'
import { toast } from '../../stores/toasts'
import { ACCOUNT_TYPES, AccountSelect, MoneyInput, rupeesToPaise } from './shared'
import { useLedger } from './useLedger'

export function AccountsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const bundle = useLedger()
  const [editing, setEditing] = useState<Account | 'new' | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<AccountType>('bank')
  const [opening, setOpening] = useState('')
  const [loan, setLoan] = useState<Liability | 'new' | null>(null)
  const [lName, setLName] = useState('')
  const [lAmount, setLAmount] = useState('')
  const [lRate, setLRate] = useState('')
  const [paying, setPaying] = useState<Liability | null>(null)
  const [pAmount, setPAmount] = useState('')
  const [pDate, setPDate] = useState('')
  const [pAccount, setPAccount] = useState('')

  if (!bundle) return null
  const { ledger } = bundle
  const accounts = ledger.accounts.filter((a) => a.deletedAt === null)
  const liabilities = ledger.liabilities.filter((l) => l.deletedAt === null)
  const total = accounts.reduce((s, a) => s + accountBalance(a.id, ledger), 0)
  const used = (id: string) =>
    ledger.transactions.some((t) => t.accountId === id && t.deletedAt === null) ||
    ledger.investmentTx.some((t) => t.fundingAccountId === id && t.deletedAt === null) ||
    ledger.liabilityPayments.some((p) => p.accountId === id && p.deletedAt === null)

  function openAccount(a: Account | 'new') {
    setName(a === 'new' ? '' : a.name)
    setType(a === 'new' ? 'bank' : a.type)
    setOpening(a === 'new' || a.openingBalance === 0 ? '' : (a.openingBalance / 100).toFixed(2))
    setEditing(a)
  }

  async function saveAccount() {
    if (!name.trim()) return 'Enter an account name.'
    const ob = opening.trim() === '' ? 0 : parseRupees(opening)
    if (ob === null) return 'Opening balance must be a number like 2500 or 2500.50.'
    const data = { name: name.trim(), type, openingBalance: ob }
    if (editing === 'new') await repos.accounts.create({ ...data, archived: false, notes: '' })
    else if (editing) await repos.accounts.update(editing.id, data)
  }

  function openLoan(l: Liability | 'new') {
    setLName(l === 'new' ? '' : l.name)
    setLAmount(l === 'new' ? '' : (l.outstandingAmount / 100).toFixed(2))
    setLRate(l === 'new' || l.interestRate === null ? '' : String(l.interestRate))
    setLoan(l)
  }

  async function saveLoan() {
    if (!lName.trim()) return 'Enter a name, for example “Education loan”.'
    const amount = rupeesToPaise(lAmount)
    if (amount === null) return 'Enter the amount owed, greater than zero.'
    const rate = lRate.trim() === '' ? null : Number(lRate)
    if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 100))
      return 'Interest rate must be between 0 and 100.'
    const data = { name: lName.trim(), outstandingAmount: amount, interestRate: rate, notes: '' }
    if (loan === 'new') await repos.liabilities.create(data)
    else if (loan) await repos.liabilities.update(loan.id, data)
  }

  async function savePayment() {
    if (!paying) return
    const amount = rupeesToPaise(pAmount)
    if (amount === null) return 'Enter the payment amount.'
    if (amount > liabilityOutstanding(paying.id, ledger)) return 'That is more than is currently owed.'
    await repos.liabilityPayments.create({ liabilityId: paying.id, date: pDate, amount, accountId: pAccount || null })
    toast('Payment recorded', { tone: 'success' })
  }

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="label">
            Accounts · total <span className="num text-fg">{formatINR(total)}</span>
          </h2>
          <Button variant="primary" onClick={() => openAccount('new')}>
            <Plus size={14} aria-hidden /> Add account
          </Button>
        </div>
        {accounts.length === 0 ? (
          <EmptyState title="No accounts yet">
            Add where your money is kept: a bank account, cash, savings or an emergency fund. Balances are calculated
            from your opening balance and your records.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {accounts.map((a) => {
              const bal = accountBalance(a.id, ledger)
              return (
                <li key={a.id} className={`lift border border-line bg-surface p-5 ${a.archived ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-semibold">{a.name}</p>
                      <span className="tag mt-1">{ACCOUNT_TYPES[a.type]}</span>
                      {a.archived ? <span className="tag tag-mute ml-1.5">Archived</span> : null}
                    </div>
                    <div className="flex gap-1">
                      <IconButton
                        className="size-7 border-transparent"
                        aria-label={`Edit ${a.name}`}
                        onClick={() => openAccount(a)}
                      >
                        <Pencil size={13} />
                      </IconButton>
                      <IconButton
                        className="size-7 border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                        disabled={used(a.id)}
                        title={used(a.id) ? 'This account has records. Archive it instead.' : 'Move to Trash'}
                        aria-label={`Move ${a.name} to Trash`}
                        onClick={() => void trash(repos.accounts, a.id)}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  </div>
                  <p className={`serif num mt-4 text-[34px] leading-none ${bal < 0 ? 'text-accent-text' : ''}`}>
                    {formatINR(bal)}
                  </p>
                  <p className="mono mt-1.5 text-[9px] uppercase tracking-[0.08em] text-muted">
                    Opening {formatINR(a.openingBalance)}
                  </p>
                  <label className="mt-3 flex items-center gap-2 border-t border-dashed border-line pt-3 text-[12px] text-muted">
                    <input
                      type="checkbox"
                      checked={a.archived}
                      onChange={(e) => void repos.accounts.update(a.id, { archived: e.target.checked })}
                    />{' '}
                    Archive (hide from pickers, keep records)
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="label">Liabilities · loans and debts</h2>
          <Button onClick={() => openLoan('new')}>
            <Plus size={14} aria-hidden /> Add liability
          </Button>
        </div>
        {liabilities.length === 0 ? (
          <p className="text-muted">
            No liabilities recorded. Add loans or credit card balances so net worth is accurate.
          </p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Name</th>
                <th className="r">Originally</th>
                <th className="r">Interest</th>
                <th className="r">Outstanding</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liabilities.map((l) => (
                <tr key={l.id}>
                  <td className="font-semibold">{l.name}</td>
                  <td className="r">{formatINR(l.outstandingAmount)}</td>
                  <td className="r">{l.interestRate === null ? '—' : `${l.interestRate}%`}</td>
                  <td className="r font-semibold">{formatINR(liabilityOutstanding(l.id, ledger))}</td>
                  <td className="r whitespace-nowrap">
                    <Button
                      className="h-8"
                      onClick={() => {
                        setPaying(l)
                        setPAmount('')
                        setPDate(todayIn(tz))
                        setPAccount('')
                      }}
                    >
                      Record payment
                    </Button>
                    <IconButton
                      className="ml-1 border-transparent"
                      aria-label={`Edit ${l.name}`}
                      onClick={() => openLoan(l)}
                    >
                      <Pencil size={13} />
                    </IconButton>
                    <IconButton
                      className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                      aria-label={`Move ${l.name} to Trash`}
                      onClick={() => void trash(repos.liabilities, l.id)}
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mono mt-3 text-[9px] uppercase tracking-[0.06em] text-muted">
          Payments reduce the amount owed. Interest is not calculated automatically; edit the amount if interest is
          added.
        </p>
      </section>

      <FormDialog
        open={editing !== null}
        title={editing === 'new' ? 'Add account' : 'Edit account'}
        submitLabel="Save account"
        onClose={() => setEditing(null)}
        onSubmit={saveAccount}
      >
        <Field label="Name">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="HDFC salary account"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Type">
            <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as AccountType)}>
              {Object.entries(ACCOUNT_TYPES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Opening balance">
            <MoneyInput value={opening} onChange={setOpening} label="Opening balance" allowZero />
          </Field>
        </div>
        <p className="-mt-2 text-[12px] text-muted">
          The opening balance is what the account held before your first recorded transaction.
        </p>
      </FormDialog>

      <FormDialog
        open={loan !== null}
        title={loan === 'new' ? 'Add liability' : 'Edit liability'}
        submitLabel="Save"
        onClose={() => setLoan(null)}
        onSubmit={saveLoan}
      >
        <Field label="Name">
          <input className={inputClass} value={lName} onChange={(e) => setLName(e.target.value)} maxLength={60} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount owed">
            <MoneyInput value={lAmount} onChange={setLAmount} label="Amount owed" />
          </Field>
          <Field label="Interest % a year (optional)">
            <input
              className={inputClass}
              inputMode="decimal"
              value={lRate}
              onChange={(e) => setLRate(e.target.value.replace(/[^\d.]/g, ''))}
            />
          </Field>
        </div>
      </FormDialog>

      <FormDialog
        open={paying !== null}
        title={paying ? `Payment: ${paying.name}` : 'Payment'}
        submitLabel="Record payment"
        onClose={() => setPaying(null)}
        onSubmit={savePayment}
      >
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount">
            <MoneyInput value={pAmount} onChange={setPAmount} label="Payment amount" />
          </Field>
          <Field label="Date">
            <input type="date" className={inputClass} value={pDate} onChange={(e) => setPDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Paid from">
          <AccountSelect
            accounts={accounts}
            value={pAccount}
            onChange={setPAccount}
            allowNone="Not tracked in an account"
            label="Paid from"
          />
        </Field>
      </FormDialog>
    </div>
  )
}
