import { useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Eye, EyeOff, SlidersHorizontal } from 'lucide-react'
import { FieldBand } from '../../components/dither/FieldBand'
import { Button, IconButton } from '../../components/ui/Button'
import { PageHead } from '../../components/ui/PageHead'
import { db } from '../../database/db'
import type { DashboardCardState } from '../../database/settings'
import { useSetting } from '../../hooks/useSetting'
import { useLocalDay } from '../../hooks/useLocalDay'
import { formatLongDate, greetingFor, hourIn } from '../../lib/dates'
import { openFromEarlier, weekCompletion } from '../../services/calculations/dashboard'
import * as C from './cards'
import { CARD_META, DEFAULT_LAYOUT, moveCard, normalizeLayout, type CardId } from './layout'
import { useDashboardData } from './useDashboardData'
import { XpProgressCard } from './XpProgressCard'

const LINKS: Record<CardId, string> = {
  daily: '/missions',
  career: '/career/roadmap',
  habits: '/missions/habits',
  heat: '/analytics',
  priorities: '/missions',
  goals: '/career/goals',
  finance: '/finance/overview',
  activity: '/missions/history',
  tips: '/missions',
}

export function DashboardPage() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [weekStart] = useSetting<0 | 1>('weekStart', 1)
  const [name] = useSetting('displayName', '')
  const [saved, saveLayout] = useSetting<DashboardCardState[]>('dashboardLayout', DEFAULT_LAYOUT)
  const [editing, setEditing] = useState(false)

  const today = useLocalDay(tz)
  const data = useDashboardData(today)
  // `undefined` means the query is still loading; `false` means setup is not done yet.
  const setupDone = useLiveQuery(async () => (await db.settings.get('setupDone'))?.value === true, [])
  const layout = normalizeLayout(saved)
  // New installs go to guided setup first. The check waits for the query so a saved value never flashes.
  if (setupDone === false) return <Navigate to="/setup" replace />

  const ctx = (d: C.Data): C.Data => d
  const renderers: Record<CardId, (d: C.Data) => ReactNode> = {
    daily: (d) => <C.DailyCard data={ctx(d)} today={today} tz={tz} weekStart={weekStart} />,
    career: (d) => <C.CareerCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    habits: (d) => <C.HabitsCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    heat: (d) => <C.HeatCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    priorities: (d) => <C.PrioritiesCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    goals: (d) => <C.GoalsCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    finance: (d) => <C.FinanceCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    activity: (d) => <C.ActivityCard data={d} today={today} tz={tz} weekStart={weekStart} />,
    tips: (d) => <C.TipsCard data={d} today={today} tz={tz} weekStart={weekStart} />,
  }

  const visible = layout.filter((c) => !c.hidden)
  const hidden = layout.filter((c) => c.hidden)
  const toggle = (id: string) => saveLayout(layout.map((c) => (c.id === id ? { ...c, hidden: !c.hidden } : c)))

  const wk = data ? weekCompletion(data.allMissions, today, weekStart) : { done: 0, total: 0, ratio: 0 }
  const earlier = data ? openFromEarlier(data.allMissions, today) : 0
  const caption =
    wk.total === 0
      ? 'Field · no missions planned this week yet'
      : `Field · week ${Math.round(wk.ratio * 100)}% done${earlier ? ` · ${earlier} open from earlier shown in orange` : ''}`

  const hour = hourIn(tz)
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <PageHead
          index="I"
          kicker="Desk"
          title={`${greetingFor(hour)}${name ? `, ${name}` : ''}.`}
          meta={
            data
              ? `${formatLongDate(today)} · ${data.todays.filter((m) => m.status === 'planned' || m.status === 'in_progress').length} open today · ${data.goals.filter((g) => g.status === 'active').length} active goals`
              : formatLongDate(today)
          }
        />
        <Button
          className="mt-6 shrink-0"
          variant={editing ? 'primary' : 'secondary'}
          onClick={() => setEditing((v) => !v)}
          aria-pressed={editing}
        >
          <SlidersHorizontal size={14} aria-hidden /> {editing ? 'Done' : 'Customise'}
        </Button>
      </div>

      {data ? (
        <>
          <FieldBand density={wk.ratio} bursts={earlier} caption={caption} />
          <XpProgressCard />
          {data.due.length > 0 ? (
            <p className="mb-4 text-sm">
              Reviews due:{' '}
              <Link to="/knowledge/learn/review" className="font-semibold text-accent-text underline">
                {data.due.length}
              </Link>
            </p>
          ) : null}
          <div className="grid grid-cols-12 gap-y-4 gap-x-0 lg:gap-y-0 lg:gap-x-12">
            {visible.map((card, i) => {
              const meta = CARD_META[card.id as CardId]
              return (
                <section
                  key={card.id}
                  aria-label={meta.title}
                  className={`panel col-span-12 ${meta.span} ${i < 2 ? '[border-top-color:var(--c-fg)]' : ''}`}
                >
                  <div className="panel-head">
                    <h2 className="label">{meta.title}</h2>
                    {editing ? (
                      <div className="flex items-center gap-1">
                        <IconButton
                          className="size-7"
                          disabled={i === 0}
                          aria-label={`Move ${meta.title} earlier`}
                          onClick={() => void saveLayout(moveCard(layout, card.id, -1))}
                        >
                          <ArrowUp size={13} />
                        </IconButton>
                        <IconButton
                          className="size-7"
                          disabled={i === visible.length - 1}
                          aria-label={`Move ${meta.title} later`}
                          onClick={() => void saveLayout(moveCard(layout, card.id, 1))}
                        >
                          <ArrowDown size={13} />
                        </IconButton>
                        <IconButton
                          className="size-7"
                          aria-label={`Hide ${meta.title}`}
                          onClick={() => void toggle(card.id)}
                        >
                          <EyeOff size={13} />
                        </IconButton>
                      </div>
                    ) : (
                      <Link
                        to={LINKS[card.id as CardId]}
                        className="mono text-[9.5px] uppercase tracking-[0.08em] underline underline-offset-[3px] hover:text-accent-text"
                      >
                        Open
                      </Link>
                    )}
                  </div>
                  {renderers[card.id as CardId](data)}
                </section>
              )
            })}
          </div>

          {editing && hidden.length > 0 ? (
            <div className="mt-4 border-t border-line pt-4">
              <h2 className="label mb-3">Hidden cards</h2>
              <ul className="flex flex-wrap gap-2">
                {hidden.map((c) => (
                  <li key={c.id}>
                    <Button onClick={() => void toggle(c.id)}>
                      <Eye size={14} aria-hidden /> Show {CARD_META[c.id as CardId].title}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
