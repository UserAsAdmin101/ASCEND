import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import type { JournalEntry, JournalTag, JournalType } from '../database/schema'
import { isBlankEntry } from './calculations/analytics'

export interface JournalDraft {
  type: JournalType
  key: string
  title: string
  content: string
  prompts: Record<string, string>
  tags: JournalTag[]
}

export const JOURNAL_LIMITS = { title: 120, content: 20000, prompt: 2000 }

/**
 * Saves one entry per type and period. Creates it, updates it, or, if everything was cleared, moves the
 * existing entry to Trash instead of leaving an empty one. Returns the saved entry, or null.
 */
export async function saveJournalEntry(
  draft: JournalDraft,
  database: AscendDB = defaultDb,
): Promise<JournalEntry | null> {
  const repos = createRepos(database)
  const clean = {
    title: draft.title.trim().slice(0, JOURNAL_LIMITS.title),
    content: draft.content.slice(0, JOURNAL_LIMITS.content),
    prompts: Object.fromEntries(
      Object.entries(draft.prompts)
        .map(([k, v]) => [k, v.slice(0, JOURNAL_LIMITS.prompt)])
        .filter(([, v]) => (v as string).trim() !== ''),
    ) as Record<string, string>,
    tags: [...new Set(draft.tags)],
  }
  return database.transaction('rw', database.journalEntries, async () => {
    const existing = (await database.journalEntries.where('date').equals(draft.key).toArray()).find(
      (e) => e.type === draft.type && e.deletedAt === null,
    )
    if (isBlankEntry(clean)) {
      if (existing) await repos.journalEntries.softDelete(existing.id)
      return null
    }
    if (existing) {
      await repos.journalEntries.update(existing.id, clean)
      return { ...existing, ...clean }
    }
    return repos.journalEntries.create({ date: draft.key, type: draft.type, ...clean })
  })
}
