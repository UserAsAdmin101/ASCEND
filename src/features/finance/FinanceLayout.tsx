import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'
import { SectionTabs } from '../../components/ui/SectionTabs'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { formatINRWhole } from '../../lib/money'
import { netWorth } from '../../services/calculations/finance'
import { saveSnapshot } from '../../services/financeActions'
import { useLedger } from './useLedger'

const TABS = [
  { to: 'overview', label: 'Overview' },
  { to: 'transactions', label: 'Transactions' },
  { to: 'accounts', label: 'Accounts' },
  { to: 'investments', label: 'Investments' },
  { to: 'goals', label: 'Goals' },
  { to: 'reports', label: 'Reports' },
]

export function FinanceLayout() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const bundle = useLedger()
  useEffect(() => {
    void saveSnapshot(todayIn(tz), db)
  }, [tz])
  const nw = bundle ? netWorth(bundle.ledger) : null
  const empty = bundle ? bundle.ledger.accounts.filter((a) => a.deletedAt === null).length === 0 : true
  return (
    <div>
      <PageHead
        index="V"
        kicker="Ledger"
        title="Finance"
        meta={
          nw && !empty
            ? `Net worth ${formatINRWhole(nw.netWorth)}${nw.estimated ? ' · includes estimates' : ''} · all amounts in ₹`
            : 'Accounts, transactions, investments and goals · all amounts in ₹'
        }
      />
      <SectionTabs label="Finance" tabs={TABS} />
      <Outlet />
    </div>
  )
}
