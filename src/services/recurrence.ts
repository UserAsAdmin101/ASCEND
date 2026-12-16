import type { AscendDB } from '../database/db'
import { createRepos } from '../database/repositories'
import { datesFrom, matchesRecurrence } from './calculations/missions'

/**
 * Creates mission instances for active templates from `from` through the next `days` days.
 * Idempotent: one instance per template per date. Instances that were deleted, skipped or
 * rescheduled still count as existing, so they are never regenerated. Past dates are never back-filled.
 */
export async function ensureRecurringInstances(database: AscendDB, from: string, days = 7): Promise<number> {
  const repos = createRepos(database)
  const templates = (await repos.missionTemplates.list()).filter((t) => t.active)
  if (templates.length === 0) return 0
  const dates = datesFrom(from, days)
  let created = 0
  await database.transaction('rw', database.missions, async () => {
    const existing = await database.missions.where('scheduledDate').anyOf(dates).toArray()
    const have = new Set(existing.filter((m) => m.templateId).map((m) => `${m.templateId}|${m.scheduledDate}`))
    for (const t of templates) {
      for (const date of dates) {
        if (!matchesRecurrence(t.recurrenceRule, date) || have.has(`${t.id}|${date}`)) continue
        await repos.missions.create({
          title: t.title,
          description: '',
          categoryId: t.categoryId,
          skillId: null,
          templateId: t.id,
          strategicGoalId: null,
          scheduledDate: date,
          status: 'planned',
          priority: t.priority,
          estimateMin: t.estimateMin,
          actualMin: 0,
          completionNotes: '',
          completedAt: null,
        })
        created++
      }
    }
  })
  return created
}
