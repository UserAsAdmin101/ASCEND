import { BetaFeedback } from './BetaFeedback'
import { Tour } from '../onboarding/Tour'
import { NavLink, Outlet } from 'react-router'
import { PageHead } from '../../components/ui/PageHead'

const LINKS = [
  { to: 'profile', label: 'Profile' },
  { to: 'appearance', label: 'Appearance' },
  { to: 'backup', label: 'Backup and restore' },
  { to: 'updates', label: 'Updates' },
  { to: 'trash', label: 'Trash' },
  { to: 'storage', label: 'Storage' },
  { to: 'about', label: 'About ASCEND' },
]

export function SettingsLayout() {
  return (
    <div>
      <PageHead index="VIII" kicker="System" title="Settings" meta="Everything stays on this device" />
      <Tour replay />
      <div className="mb-4 max-w-3xl">
        <BetaFeedback />
      </div>
      <div className="grid gap-8 border-t border-line pt-6 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Settings" className="flex flex-row flex-wrap gap-1 lg:flex-col">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `border px-3 py-2 text-[13px] font-semibold transition-colors ${isActive ? 'border-fg bg-fg text-bg' : 'border-transparent hover:border-line2'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="max-w-3xl space-y-4">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
