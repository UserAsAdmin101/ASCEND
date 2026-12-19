import { useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'
import { SectionTabs } from '../../components/ui/SectionTabs'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { periodBuckets, type Bucket, type Granularity } from '../../services/calculations/analytics'

export interface AnalyticsCtx {
  granularity: Granularity
  buckets: Bucket[]
  today: string
  tz: string
  weekStart: 0 | 1
}

const TABS = [
  { to: 'career', label: 'Career' },
  { to: 'finance', label: 'Finance' },
  { to: 'habits', label: 'Habits and learning' },
  { to: 'monthly', label: 'Monthly report' },
  { to: 'xp', label: 'XP journal' },
]
const OPTIONS: { id: Granularity; label: string; count: number; plural: string }[] = [
  { id: 'week', label: 'Weekly', count: 12, plural: 'weeks' },
  { id: 'month', label: 'Monthly', count: 12, plural: 'months' },
  { id: 'quarter', label: 'Quarterly', count: 8, plural: 'quarters' },
  { id: 'year', label: 'Yearly', count: 4, plural: 'years' },
]

export function AnalyticsLayout() {
  const showingXp = /^\/analytics\/xp\/?$/.test(useLocation().pathname)
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [weekStart] = useSetting<0 | 1>('weekStart', 1)
  const [granularity, setGranularity] = useState<Granularity>('month')
  const today = todayIn(tz)
  const opt = OPTIONS.find((o) => o.id === granularity)!
  const buckets = useMemo(
    () => periodBuckets(today, granularity, opt.count, weekStart),
    [today, granularity, opt.count, weekStart],
  )
  const ctx: AnalyticsCtx = { granularity, buckets, today, tz, weekStart }
  return (
    <div>
      <PageHead
        index="VI"
        kicker="Record"
        title="Analytics"
        meta={`Last ${opt.count} ${opt.plural} · every figure comes from your records · unfinished periods are marked partial`}
      />
      <SectionTabs label="Analytics" tabs={TABS} />
      {!showingXp ? (
        <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Period">
          <span className="label mr-1">Period</span>
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`chip-toggle ${granularity === o.id ? 'on' : ''}`}
              aria-pressed={granularity === o.id}
              onClick={() => setGranularity(o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : null}
      <Outlet context={ctx} />
    </div>
  )
}
