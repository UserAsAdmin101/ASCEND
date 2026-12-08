import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ArrowUpRight, CornerDownLeft, Download, Moon, Plus, Search } from 'lucide-react'
import { NAV_ITEMS } from '../../components/layout/nav'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { platformVerb } from '../../lib/platform'
import { createBackup, downloadBackup, isBackupDelivered, recordBackupMade } from '../../services/backup/backup'
import { searchAll, type SearchHit } from '../../services/search'
import { useUi } from '../../stores/ui'
import { toast } from '../../stores/toasts'

interface Item {
  key: string
  group: string
  title: string
  sub: string
  icon: ReactNode
  preview: { label: string; title: string; sub: string; rows: [string, string][] }
  run: () => void | Promise<void>
}

const DIM = 'text-[rgb(243_239_230/0.62)]'

function mark(title: string, q: string): ReactNode {
  const i = q ? title.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return title
  return (
    <>
      {title.slice(0, i)}
      <mark className="bg-transparent font-bold text-[#ff7a38] underline underline-offset-2">
        {title.slice(i, i + q.length)}
      </mark>
      {title.slice(i + q.length)}
    </>
  )
}

export function CommandPalette() {
  const open = useUi((s) => s.searchOpen)
  const close = useUi((s) => s.closeSearch)
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [theme, setTheme] = useSetting<'dark' | 'light'>('theme', 'light')
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setQuery('')
      setHits([])
      setActive(0)
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    let cancelled = false
    const id = setTimeout(async () => {
      const found = await searchAll(db, query, todayIn(tz))
      if (!cancelled) {
        setHits(found)
        setActive(0)
      }
    }, 120)
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [query, tz])

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase()
    const act = (title: string, sub: string, icon: ReactNode, rows: [string, string][], run: Item['run']): Item => ({
      key: 'a:' + title,
      group: 'Actions',
      title,
      sub,
      icon,
      preview: { label: 'Action', title, sub, rows },
      run,
    })
    const actions: Item[] = [
      act('Add mission', 'Create · N', <Plus size={14} />, [['Shortcut', 'N']], () => {
        close()
        openQuickAdd()
      }),
      act('Write today’s journal entry', 'Create · journal', <Plus size={14} />, [['Section', 'VII']], () => {
        close()
        navigate('/journal')
      }),
      ...NAV_ITEMS.map((n, i) =>
        act(
          `Go to ${n.label}`,
          `View · ${i + 1}`,
          <ArrowUpRight size={14} />,
          [
            ['Section', n.index],
            ['Shortcut', String(i + 1)],
          ],
          () => {
            close()
            navigate(n.to)
          },
        ),
      ),
      act(
        theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        'Appearance',
        <Moon size={14} />,
        [],
        () => {
          void setTheme(theme === 'dark' ? 'light' : 'dark')
          close()
        },
      ),
      act(`${platformVerb()} backup`, 'Data', <Download size={14} />, [['Format', 'JSON']], async () => {
        close()
        const handoff = await downloadBackup(await createBackup(db))
        if (!isBackupDelivered(handoff)) {
          toast('Nothing was saved, so no backup was recorded.', { tone: 'danger', ms: 5000 })
          return
        }
        await recordBackupMade(db)
        toast('Backup saved', { tone: 'success' })
      }),
    ]
    const shownActions = q ? actions.filter((a) => a.title.toLowerCase().includes(q)) : actions.slice(0, 5)
    const hitItems: Item[] = hits.map((h) => ({
      key: h.kind + h.id,
      group: h.kind + 's',
      title: h.label,
      sub: `${h.kind}${h.detail ? ' · ' + h.detail : ''}`,
      icon: <Search size={14} />,
      preview: { label: h.kind, title: h.label, sub: h.detail, rows: h.meta },
      run: () => {
        close()
        navigate(h.to)
      },
    }))
    return [...shownActions, ...hitItems]
  }, [query, hits, theme, setTheme, close, navigate, openQuickAdd])

  const current = items[Math.min(active, items.length - 1)]
  let lastGroup = ''

  return (
    <dialog ref={ref} onClose={close} aria-label="Command palette" className="palette mx-auto mt-[10vh]">
      <div className="flex items-center gap-3 border-b border-[rgb(243_239_230/0.16)] px-4 py-3.5">
        <Search size={16} className={DIM} aria-hidden />
        <input
          className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#f3efe6] outline-none placeholder:text-[rgb(243_239_230/0.62)]"
          type="search"
          role="combobox"
          aria-expanded
          aria-controls="palette-list"
          aria-label="Search everything"
          autoComplete="off"
          spellCheck={false}
          placeholder="Type a command, a mission, a skill, a resource…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, items.length - 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              void current?.run()
            }
          }}
        />
        <kbd className={`mono border border-[rgb(243_239_230/0.16)] px-1.5 py-0.5 text-[9px] ${DIM}`}>esc</kbd>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[1fr_252px]">
        <ul id="palette-list" role="listbox" aria-label="Results" className="max-h-[400px] overflow-y-auto p-2">
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null
            lastGroup = it.group
            return (
              <li key={it.key} role="presentation">
                {header ? (
                  <p className={`mono px-2.5 pb-1.5 pt-2.5 text-[8px] uppercase tracking-[0.16em] ${DIM}`}>{header}</p>
                ) : null}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => void it.run()}
                  className={`flex w-full items-center gap-2.5 border-0 border-l-2 px-2.5 py-2 text-left text-[#f3efe6] ${i === active ? 'border-l-accent bg-[rgb(243_239_230/0.09)]' : 'border-l-transparent hover:bg-[rgb(243_239_230/0.06)]'}`}
                >
                  <span className={i === active ? '' : DIM}>{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{mark(it.title, query.trim())}</span>
                    <span className={`mono block truncate text-[8.5px] uppercase tracking-[0.06em] ${DIM}`}>
                      {it.sub}
                    </span>
                  </span>
                  {i === active ? <CornerDownLeft size={12} className={DIM} aria-hidden /> : null}
                </button>
              </li>
            )
          })}
          {query.trim().length >= 2 && items.length === 0 ? (
            <li
              role="presentation"
              className={`mono px-3 py-7 text-center text-[10px] uppercase tracking-[0.08em] ${DIM}`}
            >
              No matches for “{query.trim()}”
            </li>
          ) : null}
        </ul>

        <aside
          aria-live="polite"
          className="hidden overflow-y-auto border-l border-[rgb(243_239_230/0.16)] p-4 sm:block"
        >
          {current ? (
            <>
              <p className={`mono text-[8px] uppercase tracking-[0.14em] ${DIM}`}>{current.preview.label}</p>
              <p className="serif mb-1.5 mt-2 text-[21px] leading-tight">{current.preview.title}</p>
              {current.preview.sub ? <p className={`text-[11.5px] ${DIM}`}>{current.preview.sub}</p> : null}
              {current.preview.rows.length ? (
                <dl className="mono mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[9.5px]">
                  {current.preview.rows.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className={`uppercase tracking-[0.06em] ${DIM}`}>{k}</dt>
                      <dd className="truncate text-right">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <p
                className={`mono mt-4 border-t border-dashed border-[rgb(243_239_230/0.16)] pt-2.5 text-[8px] uppercase tracking-[0.14em] ${DIM}`}
              >
                Enter to run
              </p>
            </>
          ) : null}
        </aside>
      </div>

      <div
        className={`mono flex gap-[18px] border-t border-[rgb(243_239_230/0.16)] px-4 py-2.5 text-[8px] uppercase tracking-[0.12em] ${DIM}`}
      >
        <span>↑↓ Navigate</span>
        <span>↵ Open</span>
        <span>esc Close</span>
      </div>
    </dialog>
  )
}
