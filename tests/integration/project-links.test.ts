import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { setProjectMilestones, setProjectSkills } from '../../src/services/projectActions'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`project-links-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const project = (over: Record<string, unknown> = {}) =>
  repos.projects.create({
    title: 'Home lab for CCNA',
    description: '',
    status: 'planned',
    startDate: null,
    deadline: null,
    repoUrl: '',
    notes: '',
    strategicGoalId: null,
    ...over,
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

describe('projects link to milestones and skills', () => {
  it('links milestones and skills, then removes a link and re-adds the same row', async () => {
    const p = await project()
    const m = await milestone()
    const s = await skill()

    await setProjectMilestones(p.id, [m.id], db)
    await setProjectSkills(p.id, [s.id], db)

    const milestoneLinks = await repos.projectMilestones.list()
    const skillLinks = await repos.projectSkills.list()
    expect(milestoneLinks.map((l) => [l.projectId, l.milestoneId])).toEqual([[p.id, m.id]])
    expect(skillLinks.map((l) => [l.projectId, l.skillId])).toEqual([[p.id, s.id]])

    await setProjectMilestones(p.id, [], db)
    await setProjectSkills(p.id, [], db)
    expect(await repos.projectMilestones.list()).toHaveLength(0)
    expect(await repos.projectSkills.list()).toHaveLength(0)
    expect(await repos.projectMilestones.listDeleted()).toHaveLength(1)
    expect(await repos.projectSkills.listDeleted()).toHaveLength(1)

    await setProjectMilestones(p.id, [m.id], db)
    await setProjectSkills(p.id, [s.id], db)
    expect((await repos.projectMilestones.list())[0]!.id).toBe(milestoneLinks[0]!.id)
    expect((await repos.projectSkills.list())[0]!.id).toBe(skillLinks[0]!.id)
  })

  it('keeps the links of one project apart from another', async () => {
    const a = await project({ title: 'A' })
    const b = await project({ title: 'B' })
    const m = await milestone()
    const s = await skill()
    await setProjectMilestones(a.id, [m.id], db)
    await setProjectSkills(a.id, [s.id], db)
    await setProjectMilestones(b.id, [], db)
    await setProjectSkills(b.id, [], db)

    expect(await repos.projectMilestones.list()).toHaveLength(1)
    expect(await repos.projectSkills.list()).toHaveLength(1)
    expect((await repos.projectMilestones.list())[0]!.projectId).toBe(a.id)
    expect((await repos.projectSkills.list())[0]!.projectId).toBe(a.id)
  })
})

describe('soft delete rules for project links', () => {
  it('trashes the link rows with the project and restores them together', async () => {
    const p = await project()
    const m = await milestone()
    const s = await skill()
    await setProjectMilestones(p.id, [m.id], db)
    await setProjectSkills(p.id, [s.id], db)

    await repos.projects.softDelete(p.id)
    expect(await repos.projectMilestones.list()).toHaveLength(0)
    expect(await repos.projectSkills.list()).toHaveLength(0)
    expect(await repos.projectMilestones.listDeleted()).toHaveLength(1)
    expect(await repos.projectSkills.listDeleted()).toHaveLength(1)

    await repos.projects.restore(p.id)
    expect(await repos.projectMilestones.list()).toHaveLength(1)
    expect(await repos.projectSkills.list()).toHaveLength(1)
    expect((await repos.milestones.get(m.id))?.deletedAt).toBeNull()
    expect((await repos.skills.get(s.id))?.deletedAt).toBeNull()
  })

  it('removes project links when the milestone or skill goes to Trash', async () => {
    const p = await project()
    const m = await milestone()
    const s = await skill()
    await setProjectMilestones(p.id, [m.id], db)
    await setProjectSkills(p.id, [s.id], db)

    await repos.milestones.softDelete(m.id)
    await repos.skills.softDelete(s.id)

    expect(await repos.projectMilestones.list()).toHaveLength(0)
    expect(await repos.projectSkills.list()).toHaveLength(0)
    expect((await repos.projects.get(p.id))?.deletedAt).toBeNull()

    await repos.milestones.restore(m.id)
    await repos.skills.restore(s.id)
    expect(await repos.projectMilestones.list()).toHaveLength(1)
    expect(await repos.projectSkills.list()).toHaveLength(1)
  })
})
