import { describe, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { addContextItem } from '../../src/services/contextProfile'
import { setProjectMilestones, setProjectSkills } from '../../src/services/projectActions'
import { setMilestoneSkills } from '../../src/services/skillActions'
import { setGoalLinks } from '../../src/services/strategicGoalActions'
import { backupFrom, fixtureAt, rowKey } from '../helpers/fixtures'

/**
 * V080-012: the 0.8.0 release gate. Empty data, pre-0.8.0 backups and a full
 * set of new records and relations must all survive a backup and restore, and
 * the new soft-delete rules must hold when children are already in Trash.
 */

const rowsOf = async (db: AscendDB, table: string): Promise<Record<string, unknown>[]> =>
  (await db.table(table).toArray()) as Record<string, unknown>[]

const byKey = (rows: Record<string, unknown>[]) => new Map(rows.map((row) => [rowKey(row), row]))

describe('0.8.0 release gate', () => {
  it('backs up and restores an empty database', async () => {
    const db = new AscendDB('gate-empty')
    await db.open()
    try {
      const backup = JSON.parse(JSON.stringify(await createBackup(db))) as unknown
      const valid = await validateBackup(backup, db)
      expect(valid.ok, valid.ok ? '' : valid.errors.join('; ')).toBe(true)
      if (!valid.ok) return

      await restoreBackup(db, valid.backup)
      const repos = createRepos(db)
      expect(await repos.strategicGoals.list()).toHaveLength(0)
      expect(await repos.strategicGoalLinks.list()).toHaveLength(0)
      expect(await repos.contextItems.list()).toHaveLength(0)
      expect(await repos.missions.list()).toHaveLength(0)
    } finally {
      db.close()
    }
  })

  it('restores every new record and relation, including soft-deleted rows', async () => {
    const db = new AscendDB('gate-full-backup')
    await db.open()
    try {
      const repos = createRepos(db)
      const broad = await repos.strategicGoals.create({
        title: 'Become a network engineer',
        description: 'Move into network operations',
        domain: 'career',
        priority: 'high',
        targetDate: '2027-03-31',
        status: 'active',
        successCriteria: 'CCNA certified',
        parentId: null,
      })
      const career = await repos.careerGoals.create({
        title: 'Network engineer role',
        targetDate: null,
        status: 'active',
        notes: '',
      })
      const financial = await repos.financialGoals.create({
        title: 'Emergency fund',
        targetAmount: 30000000,
        targetDate: null,
        priority: 'high',
        source: 'contributions',
        accountId: null,
        notes: '',
      })
      await setGoalLinks(broad.id, 'career', [career.id], db)
      await setGoalLinks(broad.id, 'financial', [financial.id], db)

      const mission = await repos.missions.create({
        title: 'Subnetting drill',
        description: '',
        categoryId: null,
        skillId: null,
        templateId: null,
        strategicGoalId: broad.id,
        scheduledDate: '2026-12-18',
        status: 'planned',
        priority: 'high',
        estimateMin: 30,
        actualMin: 0,
        completionNotes: '',
        completedAt: null,
      })
      const trashedMission = await repos.missions.create({
        title: 'Old drill',
        description: '',
        categoryId: null,
        skillId: null,
        templateId: null,
        strategicGoalId: broad.id,
        scheduledDate: '2026-12-17',
        status: 'planned',
        priority: 'medium',
        estimateMin: 20,
        actualMin: 0,
        completionNotes: '',
        completedAt: null,
      })
      await repos.missions.softDelete(trashedMission.id)

      const milestone = await repos.milestones.create({
        quarterId: 'q-1',
        title: 'OSPF lab',
        status: 'todo',
        dueDate: '2026-12-20',
        strategicGoalId: broad.id,
      })
      const skill = await repos.skills.create({
        name: 'OSPF',
        categoryId: null,
        currentLevel: 3,
        targetLevel: 5,
        status: 'in_progress',
        strategicGoalId: broad.id,
      })
      await repos.skillAssessments.create({
        skillId: skill.id,
        score: 80,
        evidence: 'Configured OSPF between three routers',
        date: '2026-12-16',
      })
      const project = await repos.projects.create({
        title: 'Home lab for CCNA',
        description: '',
        status: 'in_progress',
        startDate: '2026-11-10',
        deadline: '2026-12-31',
        repoUrl: '',
        notes: '',
        strategicGoalId: broad.id,
      })
      await setProjectMilestones(project.id, [milestone.id], db)
      await setProjectSkills(project.id, [skill.id], db)
      await setMilestoneSkills(milestone.id, [skill.id], db)
      await repos.projectTasks.create({
        projectId: project.id,
        title: 'Configure inter-VLAN routing',
        status: 'done',
        strategicGoalId: broad.id,
        completedAt: '2026-12-15T10:00:00.000Z',
      })
      await addContextItem({ kind: 'ambition', title: 'CCNA certified' }, 'user', db)
      const inferred = await addContextItem({ kind: 'strength', title: 'Lab practice' }, 'inferred', db)
      await repos.contextItems.softDelete(inferred!.id)

      const backup = JSON.parse(JSON.stringify(await createBackup(db))) as {
        tables: Record<string, Record<string, unknown>[]>
      }
      const valid = await validateBackup(backup, db)
      expect(valid.ok, valid.ok ? '' : valid.errors.join('; ')).toBe(true)
      if (!valid.ok) return

      // restoreBackup clears every table first, so the rows below all come from the backup.
      await restoreBackup(db, valid.backup)

      for (const table of [
        'strategicGoals',
        'strategicGoalLinks',
        'contextItems',
        'projects',
        'projectTasks',
        'projectMilestones',
        'projectSkills',
        'milestoneSkills',
        'milestones',
        'skills',
        'skillAssessments',
        'missions',
      ]) {
        const expected = byKey(backup.tables[table] ?? [])
        const actual = byKey(await rowsOf(db, table))
        expect([...actual.keys()].sort(), `${table} keys`).toEqual([...expected.keys()].sort())
        for (const [key, row] of expected) expect(actual.get(key), `${table} ${key}`).toMatchObject(row)
      }

      expect((await repos.missions.get(mission.id))?.strategicGoalId).toBe(broad.id)
      expect((await repos.missions.get(trashedMission.id))?.deletedAt).not.toBeNull()
      expect((await repos.contextItems.listDeleted()).map((r) => r.title)).toEqual(['Lab practice'])
      const links = await repos.projectMilestones.list()
      expect(links.map((l) => [l.projectId, l.milestoneId])).toEqual([[project.id, milestone.id]])
    } finally {
      db.close()
    }
  })

  it('restores a pre-0.8.0 backup without losing existing data', async () => {
    const fixture = fixtureAt(5)
    const backup = JSON.parse(JSON.stringify(await backupFrom(fixture))) as {
      tables: Record<string, Record<string, unknown>[]>
    }
    const db = new AscendDB('gate-old-backup')
    await db.open()
    try {
      const valid = await validateBackup(backup, db)
      expect(valid.ok, valid.ok ? '' : valid.errors.join('; ')).toBe(true)
      if (!valid.ok) return

      await restoreBackup(db, valid.backup)

      for (const [table, rows] of Object.entries(fixture.tables)) {
        const actual = byKey(await rowsOf(db, table))
        if (table !== 'settings') {
          expect([...actual.keys()].sort(), `${table} keys`).toEqual(rows.map(rowKey).sort())
        }
        for (const row of rows) expect(actual.get(rowKey(row)), `${table} ${rowKey(row)}`).toMatchObject(row)
      }
      // Tables added in 0.8.0 start empty, and the old data still works in the new schema.
      const repos = createRepos(db)
      expect(await repos.strategicGoals.list()).toHaveLength(0)
      expect(await repos.strategicGoalLinks.list()).toHaveLength(0)
      expect(await repos.contextItems.list()).toHaveLength(0)
      expect((await repos.missions.list()).length).toBeGreaterThan(0)
    } finally {
      db.close()
    }
  })

  it('lets a goal move to Trash when its children are already in Trash, then restores them together', async () => {
    const db = new AscendDB('gate-trashed-children')
    await db.open()
    try {
      const repos = createRepos(db)
      const broad = await repos.strategicGoals.create({
        title: 'Become a network engineer',
        description: '',
        domain: 'career',
        priority: 'high',
        targetDate: null,
        status: 'active',
        successCriteria: '',
        parentId: null,
      })
      const milestone = await repos.milestones.create({
        quarterId: 'q-1',
        title: 'Unlinked milestone',
        status: 'todo',
        dueDate: null,
        strategicGoalId: null,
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
      await setProjectMilestones(project.id, [milestone.id], db)

      await repos.projects.softDelete(project.id)
      expect((await repos.projectTasks.get(task.id))?.deletedAt).not.toBeNull()
      expect(await repos.projectMilestones.list()).toHaveLength(0)

      await repos.strategicGoals.softDelete(broad.id)
      expect((await repos.strategicGoals.get(broad.id))?.deletedAt).not.toBeNull()

      await repos.strategicGoals.restore(broad.id)
      await repos.projects.restore(project.id)
      expect((await repos.strategicGoals.get(broad.id))?.deletedAt).toBeNull()
      expect((await repos.projectTasks.get(task.id))?.deletedAt).toBeNull()
      expect(await repos.projectMilestones.list()).toHaveLength(1)
    } finally {
      db.close()
    }
  })
})
