import type { AscendDB } from '../database/db'
import { db as defaultDb } from '../database/db'
import { createRepos } from '../database/repositories'
import { levelBlocker } from './calculations/career'
import { syncLinks } from './links'

/**
 * Makes one milestone point at exactly `wanted` skills.
 * Existing link rows are restored instead of duplicated, and removed rows go to Trash.
 */
export async function setMilestoneSkills(
  milestoneId: string,
  wanted: string[],
  database: AscendDB = defaultDb,
): Promise<void> {
  const repos = createRepos(database)
  const rows = (await repos.milestoneSkills.list({ includeDeleted: true })).filter((r) => r.milestoneId === milestoneId)
  await syncLinks({
    rows,
    targetOf: (r) => r.skillId,
    wanted,
    create: (skillId) => repos.milestoneSkills.create({ milestoneId, skillId }),
    softDelete: (id) => repos.milestoneSkills.softDelete(id),
    restore: (id) => repos.milestoneSkills.restore(id),
  })
}

export interface RemoveEvidenceResult {
  skillId: string
  /** True when the skill lost Job-ready because no live evidence is left. */
  lowered: boolean
}

/**
 * Moves one piece of skill evidence to Trash, then checks job-readiness.
 * A Job-ready skill (level 6) with no live practical evidence drops to level 5
 * (Intermediate) and counts as in progress, so the label stays honest.
 * Returns null when the assessment is missing or already in Trash.
 */
export async function removeSkillEvidence(
  assessmentId: string,
  database: AscendDB = defaultDb,
): Promise<RemoveEvidenceResult | null> {
  const repos = createRepos(database)
  const assessment = await repos.skillAssessments.get(assessmentId)
  if (!assessment) return null
  await repos.skillAssessments.softDelete(assessmentId)
  const skill = await repos.skills.get(assessment.skillId)
  if (!skill || skill.currentLevel !== 6) return { skillId: assessment.skillId, lowered: false }
  const remaining = (await repos.skillAssessments.list()).filter((a) => a.skillId === skill.id)
  if (levelBlocker(6, remaining) === null) return { skillId: skill.id, lowered: false }
  await repos.skills.update(skill.id, { currentLevel: 5, status: 'in_progress' })
  return { skillId: skill.id, lowered: true }
}
