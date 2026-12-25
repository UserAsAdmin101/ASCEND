import { expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { finishLesson } from '../../src/services/learning'
import { discoveryId, readDiscovery, saveDiscovery, type DiscoveryState } from '../../src/services/discovery'
import { conversation } from '../../src/features/knowledge/conversation'

it('retains earlier completion, rejects stale saves and restores the bilingual practice log', async () => {
  const db = new AscendDB('discovery-prior')
  try {
    const today = '2026-12-07'
    const existing = await finishLesson(db, { id: discoveryId, checks: [] }, {}, today, '2026-12-01T09:00:00.000Z')
    const original = await readDiscovery(db)
    const session = { ...original.session, id: 'one', goal: 'Ask first', reviewed: [1, 2], language: 'hi' as const }
    const completed: DiscoveryState = {
      ...original,
      step: 'summary',
      session: {
        ...session,
        takes: [
          { round: 1, seconds: 22, language: 'hi' },
          { round: 2, seconds: 35, language: 'en' },
        ],
      },
    }
    await expect(saveDiscovery(db, { ...completed, session }, today)).rejects.toThrow('Incomplete practice')
    expect(await saveDiscovery(db, completed, today)).toBe(true)
    expect(await saveDiscovery(db, completed, today)).toBe(false)
    db.close()
    await db.open()
    const state = await readDiscovery(db)
    expect(state.history).toEqual([{ ...completed.session, date: today }])
    expect(await db.lessonProgress.get(discoveryId)).toEqual(existing.progress)
    expect(await db.reviewCards.count()).toBe(0)
    for (const language of ['en', 'hi'] as const) {
      const stories = ['ask', 'pitch', 'promise'] as const
      expect(new Set(stories.map((opening) => conversation(language, { ...session, opening }).reply)).size).toBe(3)
    }
  } finally {
    await db.delete()
  }
})
