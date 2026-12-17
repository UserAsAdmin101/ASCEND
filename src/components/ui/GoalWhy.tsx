import { Link } from 'react-router'
import { Link2 } from 'lucide-react'
import type { StrategicGoal } from '../../database/schema'

/** Shows the life goal a record works toward, so the record says why it exists. */
export function GoalWhy({ goalId, goals }: { goalId?: string | null; goals?: StrategicGoal[] }) {
  // Wait for the goals list: before it loads, a linked goal is not known to be in Trash.
  if (!goalId || !goals) return null
  const goal = goals.find((g) => g.id === goalId)
  return (
    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
      <Link2 size={11} aria-hidden />
      Why:{' '}
      {goal ? (
        <Link to={`/career/goals/${goal.id}`} className="underline underline-offset-2 hover:text-accent-text">
          {goal.title}
        </Link>
      ) : (
        'Life goal in Trash'
      )}
    </span>
  )
}
