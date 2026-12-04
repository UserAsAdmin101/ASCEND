import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'
import { SectionTabs } from '../../components/ui/SectionTabs'
import { db } from '../../database/db'
import { useCounts } from '../../hooks/useCounts'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { ensureRecurringInstances } from '../../services/recurrence'

const TABS = [
  { to: 'today', label: 'Today' },
  { to: 'upcoming', label: 'Upcoming' },
  { to: 'recurring', label: 'Recurring' },
  { to: 'habits', label: 'Habits' },
  { to: 'history', label: 'History' },
]

export function MissionsLayout() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const c = useCounts()
  useEffect(() => {
    void ensureRecurringInstances(db, todayIn(tz), 7)
  }, [tz])
  return (
    <div>
      <PageHead
        index="III"
        kicker="Daily"
        title="Missions"
        meta={c ? `${c.openToday} open today` : 'Daily execution'}
      />
      <SectionTabs label="Missions" tabs={TABS} />
      <Outlet />
    </div>
  )
}
