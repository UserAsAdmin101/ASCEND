import { Link } from 'react-router'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Command, Menu, Moon, Plus, Rows3, Search, Sun } from 'lucide-react'
import { IconButton, Button } from '../ui/Button'
import { useSetting } from '../../hooks/useSetting'
import { useUi } from '../../stores/ui'

export function Topbar({ raised, onOpenMenu }: { raised: boolean; onOpenMenu: () => void }) {
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const openSearch = useUi((s) => s.openSearch)
  const [lastBackupAt] = useSetting<string | null>('lastBackupAt', null)
  const [theme, setTheme] = useSetting<'dark' | 'light'>('theme', 'light')
  const [density, setDensity] = useSetting<'comfortable' | 'compact'>('density', 'comfortable')

  const days = lastBackupAt ? differenceInCalendarDays(new Date(), parseISO(lastBackupAt)) : null
  const stale = days === null || days >= 7
  const backupText = days === null ? 'No backup yet' : days === 0 ? 'Backed up today' : `Backed up ${days}d ago`

  return (
    <header
      className={`flex h-16 shrink-0 items-center gap-2 bg-bg px-4 transition-[border-color,box-shadow] duration-200 md:gap-2.5 md:px-[22px] ${raised ? 'border-b border-line shadow-[0_6px_24px_rgb(var(--ink-rgb)/0.05)]' : 'border-b border-transparent'}`}
    >
      {/* Wrappers carry the responsive display: IconButton's own `inline-grid` would win over `hidden`. */}
      <span className="md:hidden">
        <IconButton className="size-10 shrink-0" aria-label="Open menu" onClick={onOpenMenu}>
          <Menu size={16} />
        </IconButton>
      </span>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search the desk… (press /)"
        className="hidden h-10 max-w-[460px] flex-1 items-center gap-2.5 border border-line2 bg-surface px-3 text-left text-[13px] text-muted transition-colors hover:border-fg sm:flex"
      >
        <Search size={15} aria-hidden />
        <span className="flex-1 truncate">Search the desk…</span>
        <kbd className="kbd">/</kbd>
      </button>
      <span className="flex-1" />
      <Link
        to="/settings/backup"
        className="mr-1 flex items-center gap-2"
        title="All changes are stored in this browser. Click to manage backups."
      >
        <span className={`size-[7px] rounded-full ${stale ? 'bg-amber' : 'bg-green'}`} aria-hidden />
        <span
          className={`mono hidden text-[8.5px] uppercase tracking-[0.1em] sm:inline ${stale ? 'text-warning' : 'text-muted'}`}
        >
          On-device · {backupText}
        </span>
      </Link>
      <span className="hidden md:inline-flex">
        <IconButton
          className="size-10"
          aria-label={density === 'compact' ? 'Use comfortable density' : 'Use compact density'}
          aria-pressed={density === 'compact'}
          title="Toggle density"
          onClick={() => void setDensity(density === 'compact' ? 'comfortable' : 'compact')}
        >
          <Rows3 size={14} />
        </IconButton>
      </span>
      <IconButton
        className="size-10"
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title="Toggle theme"
        onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
      </IconButton>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Open command palette (Ctrl+K)"
        title="Command palette (Ctrl+K)"
        className="mono inline-flex h-10 items-center gap-2 border border-line2 px-3 text-[10.5px] transition-colors hover:border-fg hover:bg-fg hover:text-bg"
      >
        <Command size={14} aria-hidden /> <span className="hidden sm:inline">K</span>
      </button>
      <Button
        variant="primary"
        aria-label="Add mission"
        className="h-10 shrink-0 px-3 text-[12.5px] font-bold sm:px-3.5"
        onClick={openQuickAdd}
      >
        <Plus size={14} aria-hidden /> <span className="hidden sm:inline">Add mission</span>
      </Button>
    </header>
  )
}
