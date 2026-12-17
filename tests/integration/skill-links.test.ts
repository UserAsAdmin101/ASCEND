import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { removeSkillEvidence, setMilestoneSkills } from '../../src/services/skillActions'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`skill-links-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const milestone = (over: Record<string, unknown> = {}) =>
  repos.milestones.create({
    quarterId: 'q-1',
    title: 'Pass a CCNA practice exam',
    status: 'todo',
    dueDate: null,
    strategicGoalId: null,
    ...over,
  })

const skill = (over: Record<string, unknown> = {}) =>
  repos.skills.create({
    name: 'OSPF',
    categoryId: null,
    currentLevel: 1,
    targetLevel: 4,
    status: 'not_started',
    strategicGoalId: null,
    ...over,
  })

const evidence = (skillId: string, over: Record<string, unknown> = {}) =>
  repos.skillAssessments.create({
    skillId,
    score: 80,
    evidence: 'Configured OSPF between three routers',
    date: '2026-12-17',
    ...over,
  })

describe('milestones link to skills', () => {
  it('links skills, removes a link and re-adds the same row', async () => {
    const m = await milestone()
    const s = await skill()
    await setMilestoneSkills(m.id, [s.id], db)
    const links = await repos.milestoneSkills.list()
    expect(links.map((l) => [l.milestoneId, l.skillId])).toEqual([[m.id, s.id]])

    await setMilestoneSkills(m.id, [], db)
    expect(await repos.milestoneSkills.list()).toHaveLength(0)
    expect(await repos.milestoneSkills.listDeleted()).toHaveLength(1)

    await setMilestoneSkills(m.id, [s.id], db)
    expect((await repos.milestoneSkills.list())[0]!.id).toBe(links[0]!.id)
  })

  it('keeps the skills of one milestone apart from another', async () => {
    const a = await milestone({ title: 'A' })
    const b = await milestone({ title: 'B' })
    const s = await skill()
    await setMilestoneSkills(a.id, [s.id], db)
    await setMilestoneSkills(b.id, [], db)
    const links = await repos.milestoneSkills.list()
    expect(links).toHaveLength(1)
    expect(links[0]!.milestoneId).toBe(a.id)
  })

  it('trashes milestone skill links with the milestone or the skill and restores them', async () => {
    const m = await milestone()
    const s = await skill()
    await setMilestoneSkills(m.id, [s.id], db)

    await repos.milestones.softDelete(m.id)
    expect(await repos.milestoneSkills.list()).toHaveLength(0)
    await repos.milestones.restore(m.id)
    expect(await repos.milestoneSkills.list()).toHaveLength(1)

    await repos.skills.softDelete(s.id)
    expect(await repos.milestoneSkills.list()).toHaveLength(0)
    await repos.skills.restore(s.id)
    expect(await repos.milestoneSkills.list()).toHaveLength(1)
  })
})

describe('removing evidence recomputes job-readiness', () => {
  it('lowers a Job-ready skill to level 5 when its last live evidence goes to Trash', async () => {
    const s = await skill({ currentLevel: 6, status: 'completed' })
    const first = await evidence(s.id)
    const second = await evidence(s.id)

    const one = await removeSkillEvidence(first.id, db)
    expect(one).toEqual({ skillId: s.id, lowered: false })
    expect((await repos.skills.get(s.id))?.currentLevel).toBe(6)

    const two = await removeSkillEvidence(second.id, db)
    expect(two).toEqual({ skillId: s.id, lowered: true })
    expect(await repos.skills.get(s.id)).toMatchObject({ currentLevel: 5, status: 'in_progress' })
  })

  it('ignores blank or trashed evidence when it checks job-readiness', async () => {
    const s = await skill({ currentLevel: 6, status: 'completed' })
    const blank = await evidence(s.id, { evidence: '   ' })
    const trashed = await evidence(s.id)
    await repos.skillAssessments.softDelete(trashed.id)

    // Only a blank row and a trashed row remain, so the skill is no longer Job-ready.
    expect(await removeSkillEvidence(blank.id, db)).toEqual({ skillId: s.id, lowered: true })
    expect((await repos.skills.get(s.id))?.currentLevel).toBe(5)

    await repos.skills.update(s.id, { currentLevel: 6, status: 'completed' })
    const real = await evidence(s.id)
    expect(await removeSkillEvidence(real.id, db)).toEqual({ skillId: s.id, lowered: true })
    expect(await removeSkillEvidence(real.id, db)).toBeNull()
  })

  it('leaves lower levels alone and returns null for a missing assessment', async () => {
    const s = await skill({ currentLevel: 4, status: 'in_progress' })
    const a = await evidence(s.id)
    expect(await removeSkillEvidence(a.id, db)).toEqual({ skillId: s.id, lowered: false })
    expect((await repos.skills.get(s.id))?.currentLevel).toBe(4)
    expect(await removeSkillEvidence('missing', db)).toBeNull()
  })
})
