import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { DeleteBlockedError } from '../../src/database/integrity'
import { createRepos, type Repos } from '../../src/database/repositories'
import { searchAll } from '../../src/services/search'
import { rescheduleMission } from '../../src/services/missionActions'
import { descendantsOf, setGoalLinks, wouldCycle } from '../../src/services/strategicGoalActions'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`sg-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const goal = (over: Record<string, unknown> = {}) =>
  repos.strategicGoals.create({
    title: 'Become a network engineer',
    description: '',
    domain: 'career',
    priority: 'high',
    targetDate: null,
    status: 'active',
    successCriteria: '',
    parentId: null,
    ...over,
  })

const careerGoal = () =>
  repos.careerGoals.create({ title: 'Network engineer role', targetDate: null, status: 'active', notes: '' })

const financialGoal = () =>
  repos.financialGoals.create({
    title: 'Emergency fund',
    targetAmount: 30000000,
    targetDate: null,
    priority: 'high',
    source: 'contributions',
    accountId: null,
    notes: '',
  })

describe('strategic goals link to existing domain goals', () => {
  it('links a career goal and a financial goal without moving or changing them', async () => {
    const broad = await goal()
    const career = await careerGoal()
    const financial = await financialGoal()

    await setGoalLinks(broad.id, 'career', [career.id], db)
    await setGoalLinks(broad.id, 'financial', [financial.id], db)

    const links = await repos.strategicGoalLinks.list()
    expect(links.map((l) => [l.targetType, l.targetId]).sort()).toEqual([
      ['career', career.id],
      ['financial', financial.id],
    ])
    expect(await repos.careerGoals.list()).toEqual([career])
    expect(await repos.financialGoals.list()).toEqual([financial])
  })

  it('removes a link and re-adds the same row instead of duplicating it', async () => {
    const broad = await goal()
    const career = await careerGoal()

    await setGoalLinks(broad.id, 'career', [career.id], db)
    const first = (await repos.strategicGoalLinks.list())[0]!
    await setGoalLinks(broad.id, 'career', [], db)
    expect(await repos.strategicGoalLinks.list()).toHaveLength(0)
    expect(await repos.strategicGoalLinks.listDeleted()).toHaveLength(1)

    await setGoalLinks(broad.id, 'career', [career.id], db)
    const live = await repos.strategicGoalLinks.list()
    expect(live).toHaveLength(1)
    expect(live[0]!.id).toBe(first.id)
  })

  it('keeps the links of one strategic goal apart from another', async () => {
    const career = await careerGoal()
    const a = await goal({ title: 'A' })
    const b = await goal({ title: 'B' })
    await setGoalLinks(a.id, 'career', [career.id], db)
    await setGoalLinks(b.id, 'career', [], db)
    const links = await repos.strategicGoalLinks.list()
    expect(links).toHaveLength(1)
    expect(links[0]!.strategicGoalId).toBe(a.id)
  })
})

describe('soft delete rules for strategic goals', () => {
  it('trashes the links with the strategic goal and restores them together', async () => {
    const broad = await goal()
    const career = await careerGoal()
    const financial = await financialGoal()
    await setGoalLinks(broad.id, 'career', [career.id], db)
    await setGoalLinks(broad.id, 'financial', [financial.id], db)

    await repos.strategicGoals.softDelete(broad.id)
    expect(await repos.strategicGoalLinks.list()).toHaveLength(0)
    expect(await repos.strategicGoalLinks.listDeleted()).toHaveLength(2)

    await repos.strategicGoals.restore(broad.id)
    expect(await repos.strategicGoalLinks.list()).toHaveLength(2)
  })

  it('refuses to trash a career goal that is still linked, and allows it after unlinking', async () => {
    const broad = await goal()
    const career = await careerGoal()
    await setGoalLinks(broad.id, 'career', [career.id], db)

    await expect(repos.careerGoals.softDelete(career.id)).rejects.toBeInstanceOf(DeleteBlockedError)
    expect((await repos.careerGoals.get(career.id))?.deletedAt).toBeNull()

    await setGoalLinks(broad.id, 'career', [], db)
    await repos.careerGoals.softDelete(career.id)
    expect(await repos.careerGoals.list()).toHaveLength(0)
  })

  it('refuses to trash a financial goal that is still linked', async () => {
    const broad = await goal()
    const financial = await financialGoal()
    await setGoalLinks(broad.id, 'financial', [financial.id], db)
    await expect(repos.financialGoals.softDelete(financial.id)).rejects.toThrow(/strategic goal/)
  })

  it('refuses to trash a goal that still has a sub-goal', async () => {
    const parent = await goal({ title: 'Parent' })
    const child = await goal({ title: 'Child', parentId: parent.id })

    await expect(repos.strategicGoals.softDelete(parent.id)).rejects.toThrow(/still has 1 linked record/)
    expect((await repos.strategicGoals.get(parent.id))?.deletedAt).toBeNull()

    await repos.strategicGoals.update(child.id, { parentId: null })
    await repos.strategicGoals.softDelete(parent.id)
    expect(await repos.strategicGoals.list()).toHaveLength(1)
  })
})

describe('goal hierarchy', () => {
  it('finds descendants and stops a goal from sitting under its own sub-goal', () => {
    const tree = [
      { id: 'a', parentId: null },
      { id: 'b', parentId: 'a' },
      { id: 'c', parentId: 'b' },
      { id: 'd', parentId: null },
    ]
    expect([...descendantsOf(tree, 'a')].sort()).toEqual(['b', 'c'])
    expect(descendantsOf(tree, 'd').size).toBe(0)
    expect(wouldCycle(tree, 'a', 'a')).toBe(true)
    expect(wouldCycle(tree, 'a', 'c')).toBe(true)
    expect(wouldCycle(tree, 'a', 'd')).toBe(false)
    expect(wouldCycle(tree, 'b', 'd')).toBe(false)
  })
})

describe('missions link to a life goal', () => {
  const mission = (over: Record<string, unknown> = {}) =>
    repos.missions.create({
      title: 'Practice subnetting',
      description: '',
      categoryId: null,
      skillId: null,
      templateId: null,
      strategicGoalId: null,
      scheduledDate: '2026-12-16',
      status: 'planned',
      priority: 'medium',
      estimateMin: 30,
      actualMin: 0,
      completionNotes: '',
      completedAt: null,
      ...over,
    })

  it('stores the life goal on a mission and keeps it when the mission is rescheduled', async () => {
    const broad = await goal()
    const m = await mission({ strategicGoalId: broad.id })
    expect((await repos.missions.get(m.id))?.strategicGoalId).toBe(broad.id)

    await rescheduleMission(m, '2026-12-18', db)
    const planned = (await repos.missions.list()).find((x) => x.scheduledDate === '2026-12-18')
    expect(planned?.strategicGoalId).toBe(broad.id)
  })

  it('refuses to trash a life goal that a live mission points at', async () => {
    const broad = await goal()
    const m = await mission({ strategicGoalId: broad.id })

    await expect(repos.strategicGoals.softDelete(broad.id)).rejects.toThrow(/still has 1 linked record/)
    expect((await repos.strategicGoals.get(broad.id))?.deletedAt).toBeNull()

    await repos.missions.softDelete(m.id)
    await repos.strategicGoals.softDelete(broad.id)
    expect(await repos.strategicGoals.list()).toHaveLength(0)
  })
})

describe('milestones, projects, project tasks and skills link to a life goal', () => {
  it('stores the life goal on each record and blocks trashing the goal until they are gone', async () => {
    const broad = await goal()
    const ms = await repos.milestones.create({
      quarterId: 'q-1',
      title: 'Pass a CCNA practice exam',
      status: 'todo',
      dueDate: null,
      strategicGoalId: broad.id,
    })
    const project = await repos.projects.create({
      title: 'Home lab for CCNA',
      description: '',
      status: 'planned',
      startDate: null,
      deadline: null,
      repoUrl: '',
      notes: '',
      strategicGoalId: broad.id,
    })
    const task = await repos.projectTasks.create({
      projectId: project.id,
      title: 'Configure inter-VLAN routing',
      status: 'todo',
      strategicGoalId: broad.id,
    })
    const skill = await repos.skills.create({
      name: 'OSPF',
      categoryId: null,
      currentLevel: 1,
      targetLevel: 4,
      status: 'not_started',
      strategicGoalId: broad.id,
    })

    expect((await repos.milestones.get(ms.id))?.strategicGoalId).toBe(broad.id)
    expect((await repos.projects.get(project.id))?.strategicGoalId).toBe(broad.id)
    expect((await repos.projectTasks.get(task.id))?.strategicGoalId).toBe(broad.id)
    expect((await repos.skills.get(skill.id))?.strategicGoalId).toBe(broad.id)

    await expect(repos.strategicGoals.softDelete(broad.id)).rejects.toThrow(/still has 4 linked records/)
    expect((await repos.strategicGoals.get(broad.id))?.deletedAt).toBeNull()

    await repos.milestones.softDelete(ms.id)
    await repos.projects.softDelete(project.id)
    await repos.projectTasks.softDelete(task.id)
    expect((await repos.strategicGoals.get(broad.id))?.deletedAt).toBeNull()

    await repos.skills.softDelete(skill.id)
    await repos.strategicGoals.softDelete(broad.id)
    expect(await repos.strategicGoals.list()).toHaveLength(0)
  })
})

describe('search', () => {
  it('finds a live strategic goal and leaves a trashed one out', async () => {
    const broad = await goal({ title: 'Move into cloud security' })
    let hits = await searchAll(db, 'cloud security', '2026-12-16')
    expect(hits.map((h) => [h.kind, h.label, h.to])).toContainEqual([
      'Life goal',
      broad.title,
      `/career/goals/${broad.id}`,
    ])

    await repos.strategicGoals.softDelete(broad.id)
    hits = await searchAll(db, 'cloud security', '2026-12-16')
    expect(hits).toHaveLength(0)
  })
})
