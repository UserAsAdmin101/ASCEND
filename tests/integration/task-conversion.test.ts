import { beforeEach, describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos, type Repos } from '../../src/database/repositories'
import { convertTaskToMission } from '../../src/services/taskActions'
import { finishMission, rescheduleMission } from '../../src/services/missionActions'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'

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
      projectTaskId: t.id,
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

  it('deduplicates concurrent scheduling and keeps the link after moving and restoring', async () => {
    const p = await project()
    const t = await task(p.id)
    const scheduledDate = '2026-12-17'
    const [a, b] = await Promise.all([
      convertTaskToMission(t.id, { scheduledDate }, db),
      convertTaskToMission(t.id, { scheduledDate }, db),
    ])
    expect(a).not.toBeNull()
    expect(b?.id).toBe(a?.id)
    await Promise.all([rescheduleMission(a!, '2026-12-18', db), rescheduleMission(a!, '2026-12-19', db)])
    const rows = await repos.missions.list()
    const active = rows.filter((m) => m.status === 'planned')
    expect(active).toHaveLength(1)
    const current = active[0]!
    expect(current.projectTaskId).toBe(t.id)
    await repos.missions.softDelete(current.id)
    expect((await convertTaskToMission(t.id, { scheduledDate }, db))?.id).toBe(current.id)
    await repos.missions.restore(current.id)
    const snapshot = await createBackup(db)
    const restored = new AscendDB(`task-restored-${++n}`)
    try {
      const validated = await validateBackup(snapshot, restored)
      if (!validated.ok) throw new Error(validated.errors.join('; '))
      await restoreBackup(restored, validated.backup)
      expect((await convertTaskToMission(t.id, { scheduledDate }, restored))?.id).toBe(current.id)
    } finally {
      restored.close()
    }
  })

  it('keeps task completion separate and prevents reopening into another open session', async () => {
    const p = await project()
    const t = await task(p.id)
    const original = await convertTaskToMission(t.id, { scheduledDate: '2026-12-17' }, db)
    await finishMission(original!, { minutes: 10, notes: 'First part' }, db)
    expect((await repos.projectTasks.get(t.id))?.status).toBe('todo')
    const next = await convertTaskToMission(t.id, { scheduledDate: '2026-12-18' }, db)
    expect(next?.id).not.toBe(original?.id)
    expect(await repos.missions.setStatus(original!.id, 'planned')).toBe(false)
    expect((await repos.missions.get(original!.id))?.status).toBe('completed')
  })

  it('needs a live task and a valid date', async () => {
    const p = await project()
    const t = await task(p.id)
    await repos.projectTasks.softDelete(t.id)

    expect(await convertTaskToMission(t.id, { scheduledDate: '2026-12-17' }, db)).toBeNull()
    expect(await convertTaskToMission('missing', { scheduledDate: '2026-12-17' }, db)).toBeNull()

    const live = await task(p.id)
    await expect(convertTaskToMission(live.id, { scheduledDate: 'tomorrow' }, db)).rejects.toThrow(/valid date/)
    await expect(convertTaskToMission(live.id, { scheduledDate: '2026-02-30' }, db)).rejects.toThrow(/valid date/)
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
