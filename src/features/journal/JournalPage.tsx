import { entries as quickEntries, movement, summary } from '../training/quick'
import {
  normalizeWorkoutTags,
  workoutMarkerClass,
  workoutLabels,
  workoutTags,
  type WorkoutTag,
} from '../../lib/workoutTags'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, addMonths, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { Button, IconButton, inputClass } from '../../components/ui/Button'
import { PageHead } from '../../components/ui/PageHead'
import { repos } from '../../database/repositories'
import type { JournalEntry, JournalTag, JournalType } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn, weekRange } from '../../lib/dates'
import { journalTasks, withoutPlanned } from '../../lib/journalTasks'
import { trash } from '../../lib/trash'
import { toast } from '../../stores/toasts'
import { PROMPTS, findJournalEntry, journalKey, searchJournal } from '../../services/calculations/analytics'
import { JOURNAL_LIMITS, saveJournalEntry } from '../../services/journalActions'
import { setJournalUnsaved } from '../../services/update/busy'

const TYPES: JournalType[] = ['daily', 'weekly', 'monthly']
const TAGS: { id: JournalTag; label: string }[] = [
  { id: 'achievement', label: 'Achievement' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'lesson', label: 'Lesson learned' },
  { id: 'career', label: 'Career' },
  { id: 'financial', label: 'Financial' },
]
const isDate = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s)

interface Draft {
  title: string
  content: string
  prompts: Record<string, string>
  tags: JournalTag[]
}
const BLANK: Draft = { title: '', content: '', prompts: {}, tags: [] }
const fromEntry = (e: JournalEntry | undefined): Draft =>
  e ? { title: e.title, content: e.content, prompts: { ...e.prompts }, tags: [...e.tags] } : BLANK

export function JournalPage() {
  const { date: dateParam } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [weekStart] = useSetting<0 | 1>('weekStart', 1)
  const today = todayIn(tz)
  const date = isDate(dateParam) ? dateParam : today
  const typeParam = params.get('type')
  const type: JournalType = TYPES.includes(typeParam as JournalType) ? (typeParam as JournalType) : 'daily'
  const key = journalKey(type, date, weekStart)
  const keyId = `${type}|${key}`

  const entries = useLiveQuery(() => repos.journalEntries.list(), [])
  const existing = entries ? findJournalEntry(entries, type, key) : undefined
  const sig = `${keyId}|${existing?.id ?? ''}`

  const [draft, setDraft] = useState<Draft>(BLANK)
  const [status, setStatus] = useState('')
  const [view, setView] = useState(date.slice(0, 7))
  const [query, setQuery] = useState('')
  const [tagFilter, setTagFilter] = useState<JournalTag | 'all'>('all')
  const [addedTasks, setAddedTasks] = useState<string[]>([])

  const draftRef = useRef<Draft>(BLANK)
  const dirty = useRef(false)
  const target = useRef({ type, key })
  const loadedKey = useRef('')
  const loadedSig = useRef('')
  const timer = useRef<number | undefined>(undefined)

  // An update must not reload the page under text that is not saved yet (src/services/update).
  function markUnsaved(value: boolean) {
    dirty.current = value
    setJournalUnsaved(value)
  }

  async function flush() {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    markUnsaved(false)
    setStatus('Saving…')
    try {
      await saveJournalEntry({ ...target.current, ...draftRef.current })
      setStatus('Saved')
    } catch {
      markUnsaved(true)
      setStatus('Could not save. Your text is still here.')
    }
  }
  const flushRef = useRef(flush)
  useEffect(() => {
    flushRef.current = flush
  })

  function load(e: JournalEntry | undefined) {
    const d = fromEntry(e)
    draftRef.current = d
    setDraft(d)
    setStatus(e ? 'Saved' : '')
  }

  useEffect(() => {
    if (!entries) return
    if (loadedKey.current !== keyId) {
      void (async () => {
        await flushRef.current()
        load(existing)
        loadedKey.current = keyId
        loadedSig.current = sig
        target.current = { type, key }
        setView(date.slice(0, 7))
      })()
    } else if (sig !== loadedSig.current && !dirty.current) {
      load(existing)
      loadedSig.current = sig
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, keyId, sig])

  useEffect(
    () => () => {
      void flushRef.current()
      setJournalUnsaved(false)
    },
    [],
  )
  useEffect(() => {
    // Save as soon as the tab is hidden, and warn before leaving with text that is not saved yet.
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flushRef.current()
    }
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        void flushRef.current()
        e.preventDefault()
        e.returnValue = ''
      }
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', () => void flushRef.current())
    window.addEventListener('beforeunload', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [])

  function edit(patch: Partial<Draft>) {
    const next = { ...draftRef.current, ...patch }
    draftRef.current = next
    setDraft(next)
    markUnsaved(true)
    setStatus('Unsaved changes')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flushRef.current(), 500)
  }

  async function go(nextDate: string, nextType: JournalType = type) {
    await flush()
    navigate(`/journal/${nextDate}?type=${nextType}`)
  }

  const dailyDates = useMemo(
    () => new Set((entries ?? []).filter((e) => e.type === 'daily').map((e) => e.date)),
    [entries],
  )
  const cells = useMemo(() => {
    const first = startOfMonth(parseISO(`${view}-01`))
    const start = startOfWeek(first, { weekStartsOn: weekStart })
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [view, weekStart])
  const rangeStart = format(cells[0]!, 'yyyy-MM-dd')
  const rangeEnd = format(cells[cells.length - 1]!, 'yyyy-MM-dd')
  const quick = useLiveQuery(() => quickEntries(rangeStart, rangeEnd), [rangeStart, rangeEnd])
  const workouts = useLiveQuery(() => repos.missions.workoutsBetween(rangeStart, rangeEnd), [rangeStart, rangeEnd])
  const byDate = useMemo(() => {
    const result = new Map<string, WorkoutTag[]>()
    for (const row of workouts ?? []) {
      result.set(
        row.scheduledDate,
        normalizeWorkoutTags([...(result.get(row.scheduledDate) ?? []), ...(row.workoutTags ?? [])]),
      )
    }
    return result
  }, [workouts])
  const weekdays = useMemo(() => cells.slice(0, 7).map((d) => format(d, 'EEEEE')), [cells])
  const history = useMemo(
    () => searchJournal(entries ?? [], query, tagFilter).slice(0, 40),
    [entries, query, tagFilter],
  )

  const periodLabel =
    type === 'daily'
      ? format(parseISO(key), 'EEEE, d MMMM yyyy')
      : type === 'weekly'
        ? `Week of ${format(parseISO(key), 'd MMM')} to ${format(parseISO(weekRange(key, weekStart).end), 'd MMM yyyy')}`
        : format(parseISO(key), 'MMMM yyyy')
  const shiftView = (n: number) => setView(format(addMonths(parseISO(`${view}-01`), n), 'yyyy-MM'))
  const hasPrompts = Object.values(draft.prompts).some((v) => v.trim())

  // Lines that read like work, from a rule pass over this entry (src/lib/journalTasks).
  // A line already planned for today is left out, so a reload adds no duplicate.
  const plannedToday = useLiveQuery(() => repos.missions.forDate(today), [today])
  const suggestions = withoutPlanned(journalTasks(draft.content), plannedToday ?? [], today).filter(
    (t) => !addedTasks.includes(t),
  )

  async function addMission(title: string) {
    await repos.missions.create({
      title,
      description: '',
      categoryId: null,
      skillId: null,
      templateId: null,
      strategicGoalId: null,
      scheduledDate: today,
      status: 'planned',
      priority: 'medium',
      estimateMin: null,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
    })
    setAddedTasks((list) => [...list, title])
    toast('Mission added for today', { tone: 'success' })
  }

  return (
    <div>
      <PageHead
        index="VII"
        kicker="Notes"
        title="Journal"
        meta={`${(entries ?? []).length} entries · private, stored only on this device`}
      />
      <div className="grid gap-x-10 gap-y-8 border-t border-fg pt-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-8">
          <section aria-label="Calendar">
            <div className="mb-2 flex items-center justify-between">
              <IconButton aria-label="Previous month" onClick={() => shiftView(-1)}>
                <ChevronLeft size={14} />
              </IconButton>
              <h2 className="mono text-[10px] uppercase tracking-[0.12em]">
                {format(parseISO(`${view}-01`), 'MMMM yyyy')}
              </h2>
              <IconButton aria-label="Next month" onClick={() => shiftView(1)}>
                <ChevronRight size={14} />
              </IconButton>
            </div>
            <div className="grid grid-cols-7 gap-px text-center">
              {weekdays.map((w, i) => (
                <span key={i} className="mono pb-1 text-[8.5px] uppercase text-muted">
                  {w}
                </span>
              ))}
              {cells.map((c) => {
                const iso = format(c, 'yyyy-MM-dd')
                const inMonth = iso.startsWith(view)
                const selected = iso === date
                const logs = quick?.filter((row) => row.day === iso) ?? []
                const training = normalizeWorkoutTags([
                  ...(byDate.get(iso) ?? []),
                  ...logs.map((row) => movement(row.exercise).tag),
                ])
                const workout = [training.map((tag) => workoutLabels[tag]).join(', '), summary(logs, true)]
                  .filter(Boolean)
                  .join(', ')
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => void go(iso)}
                    aria-label={`${format(c, 'd MMMM yyyy')}${dailyDates.has(iso) ? ', has an entry' : ''}${workout ? ', workouts: ' + workout : ''}`}
                    aria-current={iso === today ? 'date' : undefined}
                    className={`relative aspect-square border text-[11.5px] ${selected ? 'border-fg bg-fg text-bg' : 'border-transparent hover:border-line2'} ${!inMonth && !selected ? 'text-muted' : ''} ${iso === today && !selected ? '!border-accent' : ''}`}
                  >
                    {format(c, 'd')}
                    {training.length > 0 && (
                      <span aria-hidden className="pointer-events-none absolute right-[2px] top-[2px] flex gap-[2px]">
                        {training.map((tag) => (
                          <i
                            key={tag}
                            data-workout-tag={tag}
                            className={`size-[4px] ${selected ? 'bg-bg' : 'bg-accent-text'} ${workoutMarkerClass[tag]}`}
                          />
                        ))}
                      </span>
                    )}
                    {dailyDates.has(iso) ? (
                      <i
                        className={`absolute bottom-1 left-1/2 size-1 -translate-x-1/2 ${selected ? 'bg-bg' : 'bg-accent'}`}
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className="mono mt-2 text-[9px] uppercase tracking-[0.08em] underline underline-offset-[3px] hover:text-accent-text"
              onClick={() => void go(today)}
            >
              Jump to today
            </button>
          </section>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted" aria-label="Workout markers">
            {workoutTags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-1">
                <i aria-hidden className={`size-2 bg-accent-text ${workoutMarkerClass[tag]}`} />
                {workoutLabels[tag]}
              </span>
            ))}
          </div>
          <Link to="/training" className="inline-block text-sm underline">
            Training
          </Link>
          <section aria-label="Search entries">
            <h2 className="label mb-2">Search history</h2>
            <input
              type="search"
              className={inputClass}
              aria-label="Search journal"
              placeholder="Search entries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className={`${inputClass} mt-2`}
              aria-label="Filter by tag"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value as JournalTag | 'all')}
            >
              <option value="all">Any tag</option>
              {TAGS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <ul className="mt-3 max-h-80 overflow-y-auto">
              {history.length === 0 ? (
                <li className="py-3 text-[12.5px] text-muted">
                  {(entries ?? []).length === 0 ? 'No entries yet.' : 'No entries match.'}
                </li>
              ) : null}
              {history.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => void go(e.date, e.type)}
                    className="block w-full border-b border-dashed border-line px-1 py-2 text-left hover:bg-elevated"
                  >
                    <span className="mono block text-[8.5px] uppercase tracking-[0.08em] text-muted">
                      {e.type} · {e.date}
                    </span>
                    <span className="block truncate text-[12.5px] font-semibold">
                      {e.title || e.content.slice(0, 60) || Object.values(e.prompts)[0]?.slice(0, 60) || 'Entry'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <section aria-label="Editor" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Entry type">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip-toggle ${type === t ? 'on' : ''}`}
                aria-pressed={type === t}
                onClick={() => void go(date, t)}
              >
                {t === 'daily' ? 'Daily' : t === 'weekly' ? 'Weekly reflection' : 'Monthly review'}
              </button>
            ))}
            <span className="flex-1" />
            <span role="status" className="mono text-[9px] uppercase tracking-[0.08em] text-muted">
              {status}
            </span>
          </div>
          <h2 className="serif text-[30px] leading-tight">{periodLabel}</h2>

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="label mb-1.5 block">Title (optional)</span>
              <input
                className={inputClass}
                value={draft.title}
                maxLength={JOURNAL_LIMITS.title}
                onChange={(e) => edit({ title: e.target.value })}
              />
            </label>
            <div role="group" aria-label="Tags" className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`chip-toggle ${draft.tags.includes(t.id) ? 'on' : ''}`}
                  aria-pressed={draft.tags.includes(t.id)}
                  onClick={() =>
                    edit({
                      tags: draft.tags.includes(t.id) ? draft.tags.filter((x) => x !== t.id) : [...draft.tags, t.id],
                    })
                  }
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="label mb-1.5 block">Entry</span>
              <textarea
                className={`${inputClass} h-72 resize-y py-3 leading-relaxed`}
                aria-label="Entry text"
                value={draft.content}
                maxLength={JOURNAL_LIMITS.content}
                placeholder="Write freely. Nothing here is shared or sent anywhere."
                onChange={(e) => edit({ content: e.target.value })}
              />
              <span className="mono mt-1 block text-right text-[8.5px] text-muted">
                {draft.content.length.toLocaleString()} / {JOURNAL_LIMITS.content.toLocaleString()}
              </span>
            </label>
            <details open={hasPrompts} className="border border-line">
              <summary className="mono px-3 py-2.5 text-[10px] uppercase tracking-[0.1em]">Optional prompts</summary>
              <div className="space-y-3 border-t border-line p-3">
                {PROMPTS.map((p) => (
                  <label key={p.id} className="block">
                    <span className="mb-1 block text-[12.5px] font-semibold">{p.label}</span>
                    <textarea
                      className={`${inputClass} h-16 py-2`}
                      value={draft.prompts[p.id] ?? ''}
                      maxLength={JOURNAL_LIMITS.prompt}
                      onChange={(e) => edit({ prompts: { ...draft.prompts, [p.id]: e.target.value } })}
                    />
                  </label>
                ))}
              </div>
            </details>
            {suggestions.length ? (
              <section className="border border-line">
                <h3 className="mono px-3 py-2.5 text-[10px] uppercase tracking-[0.1em]">From this entry</h3>
                <p className="border-t border-line px-3 py-2 text-[12px] text-muted">
                  Lines that read like work. Add one as a mission for today.
                </p>
                <ul className="border-t border-line">
                  {suggestions.map((task) => (
                    <li
                      key={task}
                      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-dashed border-line px-3 py-2 last:border-b-0"
                    >
                      <span className="min-w-0 flex-1 text-[13px]">{task}</span>
                      <button type="button" className="chip-toggle" onClick={() => void addMission(task)}>
                        + Add as mission
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {existing ? (
              <Button
                variant="ghost"
                onClick={async () => {
                  window.clearTimeout(timer.current)
                  markUnsaved(false)
                  await trash(repos.journalEntries, existing.id, 'Entry moved to Trash')
                }}
              >
                <Trash2 size={14} aria-hidden /> Move this entry to Trash
              </Button>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
