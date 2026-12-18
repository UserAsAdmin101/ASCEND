import { expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { logCompletedActivity } from '../../src/services/missionActions'

it('writes one completed mission in the local day, keeping category, duration and optional goal', async () => {
  const db = new AscendDB('completed-activity-valid')
  try {
    await db.open()
    const repos = createRepos(db)
    const category = await repos.categories.create({ name: 'Fitness', type: 'mission' })
    const goal = await repos.strategicGoals.create({
      title: 'Improve strength',
      description: '',
      domain: 'health',
      priority: 'medium',
      targetDate: null,
      status: 'active',
      successCriteria: '',
      parentId: null,
    })
    const now = new Date('2026-12-18T20:00:00.000Z')
    const mission = await logCompletedActivity(
      {
        title: ' Exercise ',
        minutes: 30,
        categoryId: category.id,
        strategicGoalId: goal.id,
        timezone: 'Asia/Kolkata',
      },
      db,
      now,
    )
    expect(mission).toMatchObject({
      title: 'Exercise',
      status: 'completed',
      scheduledDate: '2026-12-19',
      completedAt: now.toISOString(),
      actualMin: 30,
      estimateMin: null,
      categoryId: category.id,
      strategicGoalId: goal.id,
    })
    expect(await repos.missions.list()).toEqual([mission])
    expect(await repos.studySessions.list()).toEqual([])
  } finally {
    await db.delete()
  }
})

it('rejects invalid duration and mismatched category without leaving a half-saved mission', async () => {
  const db = new AscendDB('completed-activity-invalid')
  try {
    await db.open()
    const repos = createRepos(db)
    const category = await repos.categories.create({ name: 'Food', type: 'expense' })
    const input = { title: 'Did something', minutes: 5, timezone: 'Asia/Kolkata' }
    await expect(logCompletedActivity({ ...input, minutes: -1 }, db)).rejects.toThrow('whole number')
    await expect(logCompletedActivity({ ...input, categoryId: category.id }, db)).rejects.toThrow('category')
    expect(await repos.missions.list()).toEqual([])
  } finally {
    await db.delete()
  }
})
