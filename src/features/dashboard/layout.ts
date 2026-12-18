import type { DashboardCardState } from '../../database/settings'

export type CardId = 'daily' | 'career' | 'habits' | 'heat' | 'priorities' | 'goals' | 'finance' | 'activity' | 'tips'

export const CARD_META: Record<CardId, { title: string; span: string }> = {
  daily: { title: 'Today · missions', span: 'lg:col-span-7' },
  career: { title: 'Current quarter', span: 'lg:col-span-5' },
  habits: { title: 'Personal development · this week', span: 'lg:col-span-7' },
  heat: { title: 'Activity · 13 weeks', span: 'lg:col-span-5' },
  priorities: { title: 'Today’s missions', span: 'lg:col-span-7' },
  goals: { title: 'Goal progress', span: 'lg:col-span-12' },
  finance: { title: 'Finance snapshot', span: 'lg:col-span-5' },
  activity: { title: 'Recent activity', span: 'lg:col-span-12' },
  tips: { title: 'Desk notes', span: 'lg:col-span-12' },
}

export const DEFAULT_LAYOUT: DashboardCardState[] = (Object.keys(CARD_META) as CardId[]).map((id) => ({
  id,
  hidden: false,
}))

/** Keeps saved order, drops unknown cards (including ones from older versions), appends any new card. */
export function normalizeLayout(saved: DashboardCardState[] | undefined): DashboardCardState[] {
  const known = new Set<string>(Object.keys(CARD_META))
  const kept = (saved ?? []).filter((c) => known.has(c.id))
  const have = new Set(kept.map((c) => c.id))
  return [...kept, ...DEFAULT_LAYOUT.filter((c) => !have.has(c.id))]
}

export function moveCard(layout: DashboardCardState[], id: string, direction: -1 | 1): DashboardCardState[] {
  const visible = layout.filter((c) => !c.hidden)
  const idx = visible.findIndex((c) => c.id === id)
  const swapWith = visible[idx + direction]
  if (idx === -1 || !swapWith) return layout
  const next = [...layout]
  const a = next.findIndex((c) => c.id === id)
  const b = next.findIndex((c) => c.id === swapWith.id)
  ;[next[a], next[b]] = [next[b]!, next[a]!]
  return next
}
