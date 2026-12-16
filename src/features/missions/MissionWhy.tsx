import { Link2 } from 'lucide-react'
import type { StrategicGoal } from '../../database/schema'

/** Shows the life goal a mission works toward, so the mission says why it exists. */
export function MissionWhy({ goalId, goals }: { goalId?: string | null; goals?: StrategicGoal[] }) {
  // Wait for the goals list: before it loads, a linked goal is not known to be in Trash.
  if (!goalId || !goals) return null
  const goal = goals.find((g) => g.id === goalId)
  return (
    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
      <Link2 size={11} aria-hidden />
      Why: {goal ? goal.title : 'Life goal in Trash'}
    </span>
  )
}
