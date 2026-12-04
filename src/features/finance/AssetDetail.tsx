import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import type { InvestmentTxType } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINR, formatScaled, parseScaled, valueInPaise } from '../../lib/money'
import { trash } from '../../lib/trash'
import { holdingFor, holdingValue } from '../../services/calculations/finance'
import { AccountSelect, MoneyInput, rupeesToPaise } from './shared'
import { ASSET_TYPES } from './InvestmentsTab'
import { useLedger } from './useLedger'

const TX_LABEL: Record<InvestmentTxType, string> = { buy: 'Buy', sell: 'Sell', dividend: 'Dividend' }

export function AssetDetail() {
  const { assetId = '' } = useParams()
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const bundle = useLedger()
  const [trade, setTrade] = useState(false)
  const [valuing, setValuing] = useState(false)
  const [type, setType] = useState<InvestmentTxType>('buy')
  const [date, setDate] = useState('')
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')
  const [total, setTotal] = useState('')
  const [account, setAccount] = useState('')
  const [vDate, setVDate] = useState('')
  const [vValue, setVValue] = useState('')

  if (!bundle) return null
  const { ledger } = bundle
  const asset = ledger.assets.find((a) => a.id === assetId && a.deletedAt === null)
  if (!asset)
    return (
      <EmptyState
        title="Investment not found"
        action={
          <Link className="mono text-[10px] uppercase underline" to="/finance/investments">
            Back to investments
          </Link>
        }
      >
        It may be in Trash.
      </EmptyState>
    )

  const v = holdingValue(assetId, ledger)
  const txs = ledger.investmentTx
    .filter((t) => t.assetId === assetId && t.deletedAt === null)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const vals = ledger.valuations
    .filter((x) => x.assetId === assetId && x.deletedAt === null)
    .sort((a, b) => b.valuationDate.localeCompare(a.valuationDate))
  const accounts = ledger.accounts
  const q = parseScaled(qty, 6)
  const pr = parseScaled(price, 4)
  const computed = q !== null && pr !== null ? valueInPaise(q, pr) : null

  function openTrade() {
    setType('buy')
    setDate(todayIn(tz))
    setQty('')
    setPrice('')
    setTotal('')
    setAccount('')
    setTrade(true)
  }

  async function saveTrade() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Choose a date.'
    let quantity = 0,
      unitPrice = 0,
      amount: number | null
    if (type === 'dividend') {
      amount = rupeesToPaise(total)
      if (amount === null) return 'Enter the dividend amount.'
    } else {
      if (q === null || q <= 0) return 'Enter the number of units (up to 6 decimals).'
      if (pr === null || pr <= 0) return 'Enter the price per unit (up to 4 decimals).'
      quantity = q
      unitPrice = pr
      amount = total.trim() ? rupeesToPaise(total) : computed
      if (amount === null || amount <= 0) return 'The total amount must be greater than zero.'
      if (type === 'sell') {
        const held = holdingFor(assetId, ledger, date).quantity
        if (quantity > held) return `You only held ${formatScaled(held, 6)} units on ${date}.`
      }
    }
    await repos.investmentTransactions.create({
      assetId,
      type,
      quantity,
      price: unitPrice,
      amount,
      date,
      fundingAccountId: account || null,
      notes: '',
    })
  }

  async function saveValuation() {
    const mv = rupeesToPaise(vValue)
    if (mv === null) return 'Enter the current market value of the whole holding.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vDate)) return 'Choose a date.'
    await repos.valuations.create({ assetId, valuationDate: vDate, marketValue: mv, notes: '' })
  }

  const stat = (label: string, value: string, tone = '') => (
    <div>
      <span className="label mb-1 block text-[8.5px]">{label}</span>
      <span className={`k-num ${tone}`}>{value}</span>
    </div>
  )

  return (
    <div className="space-y-6">
      <Link
        to="/finance/investments"
        className="mono inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] hover:text-accent-text"
      >
        <ArrowLeft size={12} aria-hidden /> Investments
      </Link>
      <div>
        <h2 className="serif text-[34px] leading-tight">{asset.name}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-2">
          <span className="tag">{ASSET_TYPES[asset.type]}</span>
          {asset.symbol ? <span className="tag tag-mute">{asset.symbol}</span> : null}
          {asset.platform ? <span className="mono text-[9.5px] uppercase text-muted">{asset.platform}</span> : null}
        </p>
      </div>
      {v.oversold ? (
        <p role="alert" className="border border-accent bg-surface p-3 text-[12.5px] text-accent-text">
          Your sales add up to more units than you bought. Check the trades below.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-fg pt-5 md:grid-cols-6">
        {stat('Units held', formatScaled(v.quantity, 6))}
        {stat('Invested', formatINR(v.invested))}
        {stat('Cost held', formatINR(v.costBasis))}
        {stat('Value', formatINR(v.value))}
        {stat(
          'Unrealised',
          v.estimated ? '—' : formatINR(v.unrealized),
          v.unrealized < 0 ? 'text-accent-text' : v.unrealized > 0 ? 'text-green' : '',
        )}
        {stat(
          'Realised',
          formatINR(v.realized),
          v.realized < 0 ? 'text-accent-text' : v.realized > 0 ? 'text-green' : '',
        )}
      </div>
      {v.estimated ? (
        <p className="text-[12.5px] text-muted">
          No valuation yet, so the value is carried at cost and unrealised profit is not shown. Record a valuation to
          see it.
        </p>
      ) : null}
      {v.stale ? (
        <p className="text-[12.5px] text-muted">
          Trades happened after your latest valuation, so the value is adjusted. Record a fresh valuation for an
          accurate figure.
        </p>
      ) : null}

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="label">Trades · {txs.length}</h3>
            <Button variant="primary" onClick={openTrade}>
              <Plus size={14} aria-hidden /> Add trade
            </Button>
          </div>
          {txs.length === 0 ? (
            <p className="text-muted">No trades yet. Record a purchase to start.</p>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th className="r">Units</th>
                  <th className="r">Price</th>
                  <th className="r">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.id}>
                    <td className="num text-[12px]">{t.date}</td>
                    <td>
                      <span
                        className={`tag ${t.type === 'dividend' ? 'tag-green' : t.type === 'sell' ? 'tag-signal' : ''}`}
                      >
                        {TX_LABEL[t.type]}
                      </span>
                    </td>
                    <td className="r">{t.type === 'dividend' ? '—' : formatScaled(t.quantity, 6)}</td>
                    <td className="r">{t.type === 'dividend' ? '—' : formatINR(Math.round(t.price / 100))}</td>
                    <td className="r font-semibold">{formatINR(t.amount)}</td>
                    <td className="r">
                      <IconButton
                        className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                        aria-label={`Move ${TX_LABEL[t.type]} on ${t.date} to Trash`}
                        onClick={() => void trash(repos.investmentTransactions, t.id)}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="label">Valuations · {vals.length}</h3>
            <Button
              onClick={() => {
                setVDate(todayIn(tz))
                setVValue('')
                setValuing(true)
              }}
            >
              <Plus size={14} aria-hidden /> Record valuation
            </Button>
          </div>
          {vals.length === 0 ? (
            <p className="text-muted">
              A valuation is what the whole holding is worth on a date. Record one whenever you check.
            </p>
          ) : (
            <ul>
              {vals.map((x) => (
                <li key={x.id} className="flex items-center gap-3 border-b border-dashed border-line py-2.5">
                  <span className="num text-[12px] text-muted">{x.valuationDate}</span>
                  <span className="num flex-1 text-right font-semibold">{formatINR(x.marketValue)}</span>
                  <IconButton
                    className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                    aria-label={`Move valuation on ${x.valuationDate} to Trash`}
                    onClick={() => void trash(repos.valuations, x.id)}
                  >
                    <Trash2 size={13} />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <FormDialog
        open={trade}
        title={`Add trade: ${asset.name}`}
        submitLabel="Add trade"
        onClose={() => setTrade(false)}
        onSubmit={saveTrade}
      >
        <div className="flex gap-2" role="group" aria-label="Trade type">
          {(['buy', 'sell', 'dividend'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`chip-toggle ${type === k ? 'on' : ''}`}
              aria-pressed={type === k}
              onClick={() => setType(k)}
            >
              {TX_LABEL[k]}
            </button>
          ))}
        </div>
        <Field label="Date">
          <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {type !== 'dividend' ? (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Units">
              <input
                className={inputClass}
                inputMode="decimal"
                aria-label="Units"
                value={qty}
                onChange={(e) => setQty(e.target.value.replace(/[^\d.,]/g, ''))}
                placeholder="12.345"
              />
            </Field>
            <Field label="Price per unit">
              <MoneyInput value={price} onChange={setPrice} label="Price per unit" />
            </Field>
          </div>
        ) : null}
        <Field label={type === 'dividend' ? 'Dividend received' : 'Total amount (optional, defaults to units × price)'}>
          <MoneyInput value={total} onChange={setTotal} label="Total amount" />
        </Field>
        {type !== 'dividend' && computed !== null ? (
          <p className="num -mt-2 text-[12px] text-muted">Units × price = {formatINR(computed)}</p>
        ) : null}
        <Field label={type === 'buy' ? 'Paid from' : 'Received into'}>
          <AccountSelect
            accounts={accounts}
            value={account}
            onChange={setAccount}
            allowNone="Not tracked in an account"
            label="Account"
          />
        </Field>
        <p className="-mt-2 text-[12px] text-muted">
          {type === 'buy'
            ? 'A purchase is not an expense: it moves cash into this investment.'
            : type === 'sell'
              ? 'Profit is calculated first-in, first-out.'
              : 'Dividends are tracked separately and are not counted as profit or income.'}
        </p>
      </FormDialog>

      <FormDialog
        open={valuing}
        title="Record valuation"
        submitLabel="Record valuation"
        onClose={() => setValuing(false)}
        onSubmit={saveValuation}
      >
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date">
            <input type="date" className={inputClass} value={vDate} onChange={(e) => setVDate(e.target.value)} />
          </Field>
          <Field label="Value of the whole holding">
            <MoneyInput value={vValue} onChange={setVValue} label="Market value" />
          </Field>
        </div>
        <p className="-mt-2 text-[12px] text-muted">Use the total current value, not the price per unit.</p>
      </FormDialog>
    </div>
  )
}
