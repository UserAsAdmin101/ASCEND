import { NavLink } from 'react-router'
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { useCounts } from '../../hooks/useCounts'
import { useSetting } from '../../hooks/useSetting'
import { useUi } from '../../stores/ui'
import { NAV_ITEMS } from './nav'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '··'
  return (parts[0]![0]! + (parts[1]?.[0] ?? '')).toUpperCase()
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [collapsed, setCollapsed] = useSetting('sidebarCollapsed', false)
  const [name] = useSetting('displayName', '')
  const counts = useCounts()
  const openShortcuts = useUi((s) => s.openShortcuts)
  // The rail is a desktop preference; the drawer on a phone always shows its labels.
  const rail = collapsed && !open

  const chip = (to: string): string | null => {
    if (!counts) return null
    if (to === '/career') return String(counts.skills)
    if (to === '/missions') return String(counts.openToday)
    if (to === '/knowledge') return String(counts.resources)
    return null
  }

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="fixed inset-0 z-30 cursor-default bg-[rgb(24_22_17/0.45)] md:hidden"
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col overflow-y-auto border-r border-line bg-bg px-4 pb-4 pt-5 transition-[transform,width] duration-300 md:static md:z-10 md:shrink-0 md:translate-x-0 md:overflow-visible ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${rail ? 'md:w-[76px] md:px-3' : 'w-[236px]'}`}
        aria-label="Primary"
      >
        <div className={`flex items-center gap-2.5 ${rail ? 'justify-center' : ''}`}>
          <svg viewBox="0 0 24 24" className="size-[26px] shrink-0" aria-hidden>
            <rect x="2" y="15" width="5" height="7" fill="currentColor" />
            <rect x="9.5" y="9" width="5" height="13" fill="currentColor" />
            <rect x="17" y="2" width="5" height="20" className="fill-accent" />
          </svg>
          <span className={`text-[17px] font-extrabold tracking-[0.06em] ${rail ? 'sr-only' : ''}`}>ASCEND</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="ml-auto grid size-8 place-items-center border border-line text-muted hover:text-fg md:hidden"
          >
            <X size={14} aria-hidden />
          </button>
        </div>
        {!rail ? (
          <p className="serif mb-5 ml-9 mt-1.5 text-[13.5px] italic leading-snug text-muted">
            Build skills. Build wealth. Build yourself.
          </p>
        ) : (
          <div className="mb-5" />
        )}

        <nav className="flex flex-col gap-1" aria-label="Sections">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
            const n = chip(to)
            return (
              <NavLink
                key={to}
                to={to}
                title={rail ? label : undefined}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 border px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                    isActive ? 'border-fg bg-fg text-bg' : 'border-transparent hover:border-line2'
                  } ${rail ? 'justify-center px-0' : ''}`
                }
              >
                <Icon size={16} aria-hidden />
                <span className={rail ? 'sr-only' : ''}>{label}</span>
                {!rail && n !== null ? (
                  <span className="mono ml-auto min-w-6 border border-current/40 px-1.5 text-center text-[9.5px] opacity-80">
                    {n}
                  </span>
                ) : null}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto pt-4">
          {!rail ? (
            <div className="flex items-center gap-2.5 border border-line p-2.5">
              <span className="mono grid size-8 shrink-0 place-items-center border-l-[3px] border-accent bg-fg text-[10px] text-bg">
                {initials(name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold leading-tight">{name || 'Your desk'}</span>
                <span className="label block text-[9px] tracking-[0.1em]">Personal</span>
              </span>
            </div>
          ) : null}
          <div
            className={`mono mt-2.5 flex items-center gap-2.5 text-[8.5px] uppercase tracking-[0.08em] text-muted ${rail ? 'flex-col' : ''}`}
          >
            {!rail ? <span>On-device</span> : null}
            <button
              type="button"
              className="underline underline-offset-[3px] hover:text-accent-text"
              onClick={openShortcuts}
            >
              Keys
            </button>
            <button
              type="button"
              onClick={() => void setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`hidden items-center gap-1 underline underline-offset-[3px] hover:text-accent-text md:inline-flex ${rail ? '' : 'ml-auto'}`}
            >
              {collapsed ? (
                <PanelLeftOpen size={14} />
              ) : (
                <>
                  <PanelLeftClose size={12} aria-hidden /> Collapse
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
