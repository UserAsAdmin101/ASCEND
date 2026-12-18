import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { ContextItem, ContextKind, ContextSource, Skill, StrategicGoal } from '../database/schema'

export const CONTEXT_KINDS: { id: ContextKind; label: string; hint: string }[] = [
  { id: 'ambition', label: 'Ambition', hint: 'What you are working toward.' },
  { id: 'constraint', label: 'Constraint', hint: 'A limit on your time, energy or money.' },
  { id: 'strength', label: 'Strength', hint: 'Something you are already good at.' },
  { id: 'responsibility', label: 'Responsibility', hint: 'A duty that takes your time.' },
]

export const CONTEXT_SOURCES: Record<ContextSource, string> = {
  user: 'You added this',
  inferred: 'Suggested by ASCEND',
}

export interface ContextDraft {
  kind: ContextKind
  title: string
  detail: string
}

/** A suggestion that is not saved until the user adds it. */
export interface ContextSuggestion extends ContextDraft {
  source: ContextSource
}

export function cleanContextKind(value: unknown): ContextKind | null {
  return CONTEXT_KINDS.some((k) => k.id === value) ? (value as ContextKind) : null
}

export function cleanContextDraft(input: unknown): ContextDraft | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as Partial<ContextDraft>
  const kind = cleanContextKind(raw.kind)
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 120) : ''
  const detail = typeof raw.detail === 'string' ? raw.detail.trim().slice(0, 500) : ''
  if (!kind || !title) return null
  return { kind, title, detail }
}

/**
 * Adds a context item. A user-typed item is confirmed at once. A suggestion the user
 * chose to add stays marked as inferred until they press Confirm.
 */
export async function addContextItem(
  input: unknown,
  source: ContextSource = 'user',
  database: AscendDB = defaultDb,
): Promise<ContextItem | null> {
  const draft = cleanContextDraft(input)
  if (!draft) return null
  const confirmed = source === 'user'
  return createRepos(database).contextItems.create({
    ...draft,
    confirmed,
    source,
    confirmedAt: confirmed ? new Date().toISOString() : null,
  })
}

/** Edits the text or kind. The source and the confirmed state stay as they were. */
export async function editContextItem(id: string, input: unknown, database: AscendDB = defaultDb): Promise<boolean> {
  const draft = cleanContextDraft(input)
  if (!draft) return false
  const repos = createRepos(database)
  const item = await repos.contextItems.get(id)
  if (!item) return false
  await repos.contextItems.update(id, draft)
  return true
}

/** Marks an inferred item as confirmed by the user and records when. */
export async function confirmContextItem(id: string, database: AscendDB = defaultDb): Promise<boolean> {
  const repos = createRepos(database)
  const item = await repos.contextItems.get(id)
  if (!item) return false
  if (item.confirmed) return true
  await repos.contextItems.update(id, { confirmed: true, confirmedAt: new Date().toISOString() })
  return true
}

/**
 * Suggestions generated from local records the user already keeps. Only active life goals
 * (as ambitions) and skills at level 4 or higher (as strengths) are read. Journal entries,
 * finance records and notes are never an input, so sensitive detail never lands here by default.
 * A title that already exists in the same kind is left out.
 */
export function suggestContextItems(
  goals: Pick<StrategicGoal, 'title' | 'status' | 'deletedAt'>[],
  skills: Pick<Skill, 'name' | 'currentLevel' | 'deletedAt'>[],
  existing: Pick<ContextItem, 'kind' | 'title'>[],
): ContextSuggestion[] {
  const out: ContextSuggestion[] = []
  const seen = new Set(existing.map((item) => `${item.kind}:${item.title.trim().toLowerCase()}`))
  const push = (s: ContextSuggestion) => {
    const key = `${s.kind}:${s.title.trim().toLowerCase()}`
    if (!s.title.trim() || seen.has(key)) return
    seen.add(key)
    out.push(s)
  }
  for (const goal of goals) {
    if (goal.deletedAt !== null || goal.status !== 'active') continue
    push({
      kind: 'ambition',
      title: goal.title.trim(),
      detail: 'Suggested from your active life goal.',
      source: 'inferred',
    })
  }
  for (const skill of skills) {
    if (skill.deletedAt !== null || skill.currentLevel < 4) continue
    push({
      kind: 'strength',
      title: skill.name.trim(),
      detail: 'Suggested because your skill level is 4 or higher.',
      source: 'inferred',
    })
  }
  return out
}

/** Live items of one kind, in the order they were added. */
export function itemsOfKind(items: ContextItem[], kind: ContextKind): ContextItem[] {
  return items.filter((i) => i.kind === kind).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}
