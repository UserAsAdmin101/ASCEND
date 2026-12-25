import type { AscendDB } from '../database/db'
import { getSetting, setSetting } from '../database/settings'
import { finishLesson } from './learning'

export const discoveryId = 'book-lab/sell-or-be-sold/value'
export type Language = 'en' | 'hi'
export type Take = { round: 1 | 2; language: Language; seconds: number }
export type Session = {
  id: string
  opening: 'ask' | 'pitch' | 'promise'
  response: 'probe' | 'assume' | 'decline'
  objection: 'compare' | 'push' | 'close'
  takes: Take[]
  reviewed: number[]
  goal: string
  date: string
  language: Language
}
export type Step = 'brief' | 'opening' | 'prepare' | 'first' | 'listen' | 'objection' | 'second' | 'review' | 'summary'
export type DiscoveryState = { revision: number; step: Step; session: Session; history: Session[] }
const key = 'speakingPractice:' + discoveryId
export function readDiscovery(database: AscendDB) {
  return getSetting<DiscoveryState>(database, key, {
    revision: 0,
    step: 'brief',
    history: [],
    session: {
      id: '',
      opening: 'ask',
      response: 'probe',
      objection: 'compare',
      takes: [],
      reviewed: [],
      goal: '',
      date: '',
      language: 'en',
    },
  })
}

// A stale click or second tab must never replace a newer attempt.
export async function saveDiscovery(database: AscendDB, state: DiscoveryState, today: string) {
  return database.transaction('rw', database.settings, database.lessonProgress, database.reviewCards, async () => {
    const previous = await readDiscovery(database)
    if (previous.revision !== state.revision) return false
    const session = state.session
    let history = previous.history
    if (state.step === 'summary' && previous.step !== 'summary') {
      if (
        !session.id ||
        !session.goal.trim() ||
        !session.takes.some((t) => t.round === 1) ||
        !session.takes.some((t) => t.round === 2)
      )
        throw new Error('Incomplete practice')
      if (history.some((entry) => entry.id === session.id)) return false
      history = [{ ...session, date: today }, ...history]
      const progress = await database.lessonProgress.get(discoveryId)
      if (progress?.status !== 'done' || progress.deletedAt !== null)
        await finishLesson(database, { id: discoveryId, checks: [] }, {}, today)
    }
    await setSetting(database, key, { ...state, revision: state.revision + 1, history })
    return true
  })
}
