import { NavLink } from 'react-router'

/** Toolbar strip of mono chip links, as in the reference's filter toolbar. */
export function SectionTabs({ label, tabs }: { label: string; tabs: { to: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="toolbar">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} className={({ isActive }) => `chip-toggle ${isActive ? 'on' : ''}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}
