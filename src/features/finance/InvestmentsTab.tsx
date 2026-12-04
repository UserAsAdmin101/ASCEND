import { useState } from 'react'
import { Link } from 'react-router'
import { Plus, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { repos } from '../../database/repositories'
import type { AssetType } from '../../database/schema'
import { formatINR, formatScaled } from '../../lib/money'
import { trash } from '../../lib/trash'
import { portfolio } from '../../services/calculations/finance'
import { useLedger } from './useLedger'

export const ASSET_TYPES: Record<AssetType, string> = {
  stock: 'Stock',
  mutual_fund: 'Mutual fund',
  etf: 'ETF',
  fixed_deposit: 'Fixed deposit',
  other: 'Other',
}

export function InvestmentsTab() {
  const bundle = useLedger()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<AssetType>('mutual_fund')
  const [symbol, setSymbol] = useState('')
  const [platform, setPlatform] = useState('')
  if (!bundle) return null
  const { ledger } = bundle
  const p = portfolio(ledger)
  const assets = ledger.assets.filter((a) => a.deletedAt === null)

  async function add() {
    if (!name.trim()) return 'Enter the name of the investment.'
    await repos.investmentAssets.create({
      name: name.trim(),
      type,
      symbol: symbol.trim(),
      platform: platform.trim(),
      notes: '',
    })
    setName('')
    setSymbol('')
    setPlatform('')
  }

  const stat = (label: string, value: string, note?: string, tone = '') => (
    <div>
      <span className="label mb-1 block text-[8.5px]">{label}</span>
      <span className={`k-num ${tone}`}>{value}</span>
      {note ? (
        <span className="mono mt-0.5 block text-[8.5px] uppercase tracking-[0.08em] text-muted">{note}</span>
      ) : null}
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden /> Add investment
        </Button>
        <span className="text-[12.5px] text-muted">
          ASCEND records your investments by hand. It never trades or connects to a broker.
        </span>
      </div>

      {assets.length === 0 ? (
        <EmptyState title="No investments yet">
          Add a stock, mutual fund, ETF or fixed deposit, then record purchases and valuations. Money invested, current
          value and profit are kept separate.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-fg pt-5 md:grid-cols-5">
            {stat('Money invested', formatINR(p.invested), 'All purchases')}
            {stat('Current value', formatINR(p.currentValue), p.estimated ? 'Includes estimates' : 'From valuations')}
            {stat(
              'Unrealised P&L',
              formatINR(p.unrealized),
              'Value minus cost held',
              p.unrealized < 0 ? 'text-accent-text' : p.unrealized > 0 ? 'text-green' : '',
            )}
            {stat(
              'Realised P&L',
              formatINR(p.realized),
              'FIFO, from sales',
              p.realized < 0 ? 'text-accent-text' : p.realized > 0 ? 'text-green' : '',
            )}
            {stat('Dividends', formatINR(p.dividends), 'Not counted as profit above')}
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Investment</th>
                <th className="r">Units</th>
                <th className="r">Cost held</th>
                <th className="r">Value</th>
                <th className="r">Unrealised</th>
                <th className="r">Realised</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r) => {
                const a = assets.find((x) => x.id === r.assetId)!
                return (
                  <tr key={r.assetId}>
                    <td>
                      <Link
                        to={`/finance/investments/${r.assetId}`}
                        className="font-semibold underline-offset-[3px] hover:underline"
                      >
                        {a.name}
                      </Link>
                      <span className="tag ml-2">{ASSET_TYPES[a.type]}</span>
                      {r.oversold ? <span className="tag tag-signal ml-1.5">Check sales</span> : null}
                    </td>
                    <td className="r">{formatScaled(r.quantity, 6)}</td>
                    <td className="r">{formatINR(r.costBasis)}</td>
                    <td className="r">
                      {formatINR(r.value)}
                      {r.estimated ? (
                        <span className="tag tag-mute ml-1.5">Estimate</span>
                      ) : r.stale ? (
                        <span className="tag tag-mute ml-1.5">Adjusted</span>
                      ) : null}
                    </td>
                    <td
                      className={`r ${r.unrealized < 0 ? 'text-accent-text' : r.unrealized > 0 ? 'text-green' : 'text-muted'}`}
                    >
                      {r.estimated ? '—' : formatINR(r.unrealized)}
                    </td>
                    <td
                      className={`r ${r.realized < 0 ? 'text-accent-text' : r.realized > 0 ? 'text-green' : 'text-muted'}`}
                    >
                      {formatINR(r.realized)}
                    </td>
                    <td className="r">
                      <IconButton
                        className="border-transparent hover:border-transparent hover:bg-elevated hover:text-accent-text"
                        aria-label={`Move ${a.name} to Trash`}
                        onClick={() => void trash(repos.investmentAssets, a.id)}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mono text-[9px] uppercase tracking-[0.06em] text-muted">
            Estimate = no valuation recorded, so the value is carried at cost. Adjusted = trades happened after the
            latest valuation; record a fresh one.
          </p>
        </>
      )}

      <FormDialog
        open={adding}
        title="Add investment"
        submitLabel="Add investment"
        onClose={() => setAdding(false)}
        onSubmit={add}
      >
        <Field label="Name">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Nifty 50 index fund"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Type">
            <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as AssetType)}>
              {Object.entries(ASSET_TYPES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Symbol (optional)">
            <input className={inputClass} value={symbol} onChange={(e) => setSymbol(e.target.value)} maxLength={20} />
          </Field>
        </div>
        <Field label="Platform or broker (optional)">
          <input className={inputClass} value={platform} onChange={(e) => setPlatform(e.target.value)} maxLength={40} />
        </Field>
      </FormDialog>
    </div>
  )
}
