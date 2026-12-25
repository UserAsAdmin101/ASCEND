import { Outlet } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'
import { SectionTabs } from '../../components/ui/SectionTabs'

const TABS = [
  { to: '/knowledge', label: 'Resources', end: true },
  { to: '/knowledge/reading', label: 'Reading' },
  { to: '/knowledge/learn', label: 'Learn' },
]

export function KnowledgeLayout() {
  return (
    <div>
      <PageHead index="IV" kicker="Library" title="Knowledge" meta="Resources and lessons · kept on this device" />
      <SectionTabs label="Knowledge" tabs={TABS} />
      <Outlet />
    </div>
  )
}
