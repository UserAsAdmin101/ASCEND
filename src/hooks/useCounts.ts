import { useLiveQuery } from 'dexie-react-hooks'
import { repos } from '../database/repositories'
import { todayIn } from '../lib/dates'
import { useSetting } from './useSetting'

/** Small live counts for the sidebar and page headers. */
export function useCounts() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  return useLiveQuery(async () => {
    const [todays, resources, skills, goals, projects] = await Promise.all([
      repos.missions.forDate(today),
      repos.resources.list(),
      repos.skills.list(),
      repos.careerGoals.list(),
      repos.projects.list(),
    ])
    return {
      openToday: todays.filter((m) => m.status === 'planned' || m.status === 'in_progress').length,
      resources: resources.length,
      skills: skills.length,
      goals: goals.filter((g) => g.status === 'active').length,
      projects: projects.length,
    }
  }, [today])
}
