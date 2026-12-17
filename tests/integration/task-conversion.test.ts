import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { convertTaskToMission } from '../../src/services/taskActions'

let n = 0
let db: AscendDB
let repos: Repos

beforeEach(async () => {
  db = new AscendDB(`task-conversion-${++n}`)
  await db.open()
  repos = createRepos(db)
})

const project = (over: Record<string, unknown> = {}) =>
  repos.projects.create({
    title: 'Home lab for CCNA',
    description: '',
    status: 'in_progress',
    startDate: null,
    deadline: null,
    repoUrl: '',
    notes: '',
    strategicGoalId: 'sg-project',
    ...over,
  })

const task = (projectId: string, over: Record<string, unknown> = {}) =>
  repos.projectTasks.create({
    projectId,
    title: 'Configure inter-VLAN routing',
    status: 'todo',
    strategicGoalId: null,
    ...over,
  })

describe('task-to-mission conversion', () => {
  it('creates a planned mission from a task and keeps the task', async () => {
    const p = await project()
    const t = await task(p.id, { strategicGoalId: 'sg-task' })

    const mission = await convertTaskToMission(t.id, { scheduledDate: '2026-12-17' }, db)

    expect(mission).toMatchObject({
      title: 'Configure inter-VLAN routing',
      description: 'From project: Home lab for CCNA',
      status: 'planned',
      priority: 'medium',
      scheduledDate: '2026-12-17',
      strategicGoalId: 'sg-task',
      actualMin: 0,
      completedAt: null,
    })
    expect(await repos.missions.list()).toHaveLength(1)
    expect((await repos.projectTasks.get(t.id))?.status).toBe('todo')
  })

  it('falls back to the project life goal when the task has none', async () => {
    const p = await project({ strategicGoalId: 'sg-project' })
    const t = await task(p.id, { strategicGoalId: null })

    const mission = await convertTaskToMission(t.id, { scheduledDate: '2026-12-18' }, db)
    expect(mission?.strategicGoalId).toBe('sg-project')
  })

  it('needs a live task and a valid date', async () => {
    const p = await project()
    const t = await task(p.id)
    await repos.projectTasks.softDelete(t.id)

    expect(await convertTaskToMission(t.id, { scheduledDate: '2026-12-17' }, db)).toBeNull()
    expect(await convertTaskToMission('missing', { scheduledDate: '2026-12-17' }, db)).toBeNull()

    const live = await task(p.id)
    await expect(convertTaskToMission(live.id, { scheduledDate: 'tomorrow' }, db)).rejects.toThrow(/valid date/)
    expect(await repos.missions.list()).toHaveLength(0)
  })
})

describe('soft delete rules for project tasks', () => {
  it('trashes tasks with their project and restores them together', async () => {
    const p = await project()
    const t = await task(p.id)

    await repos.projects.softDelete(p.id)
    expect(await repos.projectTasks.list()).toHaveLength(0)
    expect(await repos.projectTasks.listDeleted()).toHaveLength(1)

    await repos.projects.restore(p.id)
    expect(await repos.projectTasks.list()).toHaveLength(1)
    expect((await repos.projectTasks.get(t.id))?.deletedAt).toBeNull()
  })
})
