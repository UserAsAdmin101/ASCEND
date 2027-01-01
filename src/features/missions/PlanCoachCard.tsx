import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import type { PlanCoachAdvice } from '../../services/planCoach'

export function PlanCoachCard({
  advice,
  expanded,
  onToggle,
}: {
  advice: PlanCoachAdvice
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <Card aria-labelledby="plan-coach-title">
      <h2 id="plan-coach-title" className="label mb-3">
        Plan Coach
      </h2>
      <p className="text-sm font-semibold">Offline rule-based guidance</p>
      <p className="mt-1 text-xs text-muted">
        No AI model connected. Uses today's plan, time, energy and goal priorities. It never changes your plan.
      </p>
      <Button className="mt-3" onClick={onToggle} aria-expanded={expanded} aria-controls="plan-coach-advice">
        {expanded ? 'Hide guidance' : 'What should I do next?'}
      </Button>
      <div id="plan-coach-advice" hidden={!expanded} className="mt-4 border-t border-line pt-3" aria-live="polite">
        {expanded && (
          <>
            <h3 className="text-sm font-semibold">{advice.headline}</h3>
            {advice.mission && (
              <Link
                className="mt-2 block break-words text-base font-medium text-accent-text underline underline-offset-2"
                to={`/missions/mission/${advice.mission.id}`}
              >
                {advice.mission.title}
              </Link>
            )}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
              {advice.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  )
}
