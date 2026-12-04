import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { ProgressBar } from '../../components/ui/Progress'
import { repos } from '../../database/repositories'
import type { FinancialGoal, Priority } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR } from '../../lib/money'
import { trash } from '../../lib/trash'
import { accountBalance, goalProgress } from '../../services/calculations/finance'
import { AccountSelect, MoneyInput, rupeesToPaise } from './shared'
import { useLedger } from './useLedger'

export function GoalsTab() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const bundle = useLedger()
  const [editing, setEditing] = useState<FinancialGoal | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [target, setTarget] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [source, setSource] = useState<'contributions' | 'account'>('contributions')
  const [accountId, setAccountId] = useState('')
  const [adding, setAdding] = useState<FinancialGoal | null>(null)
  const [cAmount, setCAmount] = useState('')
  const [cDate, setCDate] = useState('')

  if (!bundle) return null
  const { ledger, contributions } = bundle
  const goals = bundle.goals.filter((g) => g.deletedAt === null).sort((a, b) => a.priority.localeCompare(b.priority))
  const accounts = ledger.accounts.filter((a) => a.deletedAt === null)

  function open(g: FinancialGoal | 'new') {
    setTitle(g === 'new' ? '' : g.title)
    setTarget(g === 'new' ? '' : (g.targetAmount / 100).toFixed(2))
    setTargetDate(g === 'new' ? '' : (g.targetDate ?? ''))
    setPriority(g === 'new' ? 'medium' : g.priority)
    setSource(g === 'new' ? 'contributions' : g.source)
    setAccountId(g === 'new' ? '' : (g.accountId ?? ''))
    setEditing(g)
  }

  async function save() {
    if (!title.trim()) return 'Enter a goal name, for example “House down payment”.'
    const t = rupeesToPaise(target)
    if (t === null) return 'Enter a target amount greater than zero.'
    if (source === 'account' && !accountId) return 'Choose the account whose balance counts toward this goal.'
    const data = {
      title: title.trim(),
      targetAmount: t,
      targetDate: targetDate || null,
      priority,
      source,
      accountId: source === 'account' ? accountId : null,
      notes: '',
    }
    if (editing === 'new') await repos.financialGoals.create(data)
    else if (editing) await repos.financialGoals.update(editing.id, data)
  }

  async function addContribution() {
    if (!adding) return
    const amount = rupeesToPaise(cAmount)
    if (amount === null) return 'Enter an amount greater than zero.'
    await repos.goalContributions.create({ goalId: adding.id, date: cDate, amount, accountId: null })
  }

  return (
    <div className="space-y-5">
      <Button variant="primary" onClick={() => open('new')}>
        <Plus size={14} aria-hidden /> Add goal
      </Button>
      {goals.length === 0 ? (
        <EmptyState title="No financial goals yet">
          Set a target, such as a house or an emergency fund, and see how much to save each month. The estimate assumes
          no investment returns.
        </EmptyState>
      ) : (
        <ul className="grid gap-x-12 lg:grid-cols-2">
          {goals.map((g) => {
            const linked = g.accountId ? accountBalance(g.accountId, ledger) : null
            const p = goalProgress(g, contributions, linked, today)
            const mine = contributions
              .filter((c) => c.goalId === g.id && c.deletedAt === null)
              .sort((a, b) => b.date.localeCompare(a.date))
            return (
              <li key={g.id} className="border-t border-line py-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-semibold">{g.title}</p>
                    <p className="mt-1 flex flex-wrap gap-1.5">
                      <span className="tag">{g.priority} priority</span>
                      {g.targetDate ? <span className="tag tag-mute">By {g.targetDate}</span> : null}
                      {p.status === 'achieved' ? <span className="tag tag-green">Achieved</span> : null}
                      {p.status === 'overdue' ? <span className="tag tag-signal">Past target date</span> : null}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <IconButton className="border-transparent" aria-label={`Edit ${g.title}`} onClick={() => open(g)}>
                      <Pencil size={13} />
                    </IconButton>
                    <IconButton
                      className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                      aria-label={`Move ${g.title} to Trash`}
                      onClick={() => void trash(repos.financialGoals, g.id)}
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                </div>
                <p className="serif num mt-3 text-[40px] leading-none">
                  {Math.round(p.percent)}
                  <span className="k-unit">%</span>
                </p>
                <div className="mt-2">
                  <ProgressBar value={p.percent} label={`${g.title} progress`} height={18} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <dt className="label text-[8.5px]">Saved</dt>
                    <dd className="num font-semibold">{formatINR(p.saved)}</dd>
                  </div>
                  <div>
                    <dt className="label text-[8.5px]">Remaining</dt>
                    <dd className="num font-semibold">{formatINR(p.remaining)}</dd>
                  </div>
                  <div>
                    <dt className="label text-[8.5px]">Target</dt>
                    <dd className="num font-semibold">{formatINR(g.targetAmount)}</dd>
                  </div>
                </dl>
                {p.requiredMonthly !== null && p.requiredMonthly > 0 ? (
                  <p className="mt-3 border-t border-dashed border-line2 pt-3 text-[12.5px]">
                    Save <strong className="num">{formatINR(p.requiredMonthly)}</strong> a month for {p.monthsLeft}{' '}
                    month{p.monthsLeft === 1 ? '' : 's'}.
                    <span className="mt-1 block text-[11.5px] text-muted">
                      Assumes no investment returns and an even monthly saving. It is a plain division, not a forecast.
                    </span>
                  </p>
                ) : p.status === 'no_date' ? (
                  <p className="mt-3 text-[12px] text-muted">Add a target date to see the monthly amount needed.</p>
                ) : null}
                {g.source === 'account' ? (
                  <p className="mono mt-3 text-[9px] uppercase tracking-[0.06em] text-muted">
                    Counts the balance of{' '}
                    {ledger.accounts.find((a) => a.id === g.accountId)?.name ?? 'a deleted account'}
                  </p>
                ) : (
                  <div className="mt-3">
                    <Button
                      onClick={() => {
                        setAdding(g)
                        setCAmount('')
                        setCDate(today)
                      }}
                    >
                      <Plus size={13} aria-hidden /> Add contribution
                    </Button>
                    {mine.slice(0, 3).map((c) => (
                      <p key={c.id} className="num mt-1.5 flex items-center justify-between text-[12px] text-muted">
                        <span>
                          {c.date} · {formatINR(c.amount)}
                        </span>
                        <button
                          type="button"
                          className="hover:text-accent-text"
                          aria-label="Move contribution to Trash"
                          onClick={() => void trash(repos.goalContributions, c.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </p>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <FormDialog
        open={editing !== null}
        title={editing === 'new' ? 'Add goal' : 'Edit goal'}
        submitLabel="Save goal"
        onClose={() => setEditing(null)}
        onSubmit={save}
      >
        <Field label="Goal">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Target amount">
            <MoneyInput value={target} onChange={setTarget} label="Target amount" />
          </Field>
          <Field label="Target date (optional)">
            <input
              type="date"
              className={inputClass}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </Field>
          <Field label="Priority">
            <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </Field>
          <Field label="Progress comes from">
            <select className={inputClass} value={source} onChange={(e) => setSource(e.target.value as typeof source)}>
              <option value="contributions">Contributions I add</option>
              <option value="account">An account balance</option>
            </select>
          </Field>
        </div>
        {source === 'account' ? (
          <Field label="Account">
            <AccountSelect
              accounts={accounts}
              value={accountId}
              onChange={setAccountId}
              allowNone="Choose…"
              label="Goal account"
            />
          </Field>
        ) : null}
      </FormDialog>

      <FormDialog
        open={adding !== null}
        title={adding ? `Contribution: ${adding.title}` : 'Contribution'}
        submitLabel="Add contribution"
        onClose={() => setAdding(null)}
        onSubmit={addContribution}
      >
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount">
            <MoneyInput value={cAmount} onChange={setCAmount} label="Contribution amount" />
          </Field>
          <Field label="Date">
            <input type="date" className={inputClass} value={cDate} onChange={(e) => setCDate(e.target.value)} />
          </Field>
        </div>
        <p className="-mt-2 text-[12px] text-muted">
          A contribution is a record toward the goal. It does not move money between accounts.
        </p>
      </FormDialog>
    </div>
  )
}
