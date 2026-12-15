import { NavLink } from 'react-router'

interface Tab {
  to: string
  label: string
  /** Match the path exactly, for a tab that is a prefix of another tab. */
  end?: boolean
}

/** Toolbar strip of mono chip links, as in the reference's filter toolbar. */
export function SectionTabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav aria-label={label} className="toolbar">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `chip-toggle ${isActive ? 'on' : ''}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
