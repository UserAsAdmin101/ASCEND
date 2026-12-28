import { Outlet } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'
import { SectionTabs } from '../../components/ui/SectionTabs'
import { useCounts } from '../../hooks/useCounts'

const TABS = [
  { to: 'overview', label: 'Overview' },
  { to: 'foundation', label: 'Career Compass' },
  { to: 'networking', label: 'Networking' },
  { to: 'goals', label: 'Life goals' },
  { to: 'roadmap', label: 'Roadmap' },
  { to: 'skills', label: 'Skills' },
  { to: 'projects', label: 'Projects' },
]

export function CareerLayout() {
  const c = useCounts()
  return (
    <div>
      <PageHead
        index="II"
        kicker="Path"
        title="Career"
        meta={
          c
            ? `${c.goals} active goals · ${c.skills} skills · ${c.projects} projects`
            : 'Goals, roadmap, skills and projects'
        }
      />
      <SectionTabs label="Career" tabs={TABS} />
      <Outlet />
    </div>
  )
}
