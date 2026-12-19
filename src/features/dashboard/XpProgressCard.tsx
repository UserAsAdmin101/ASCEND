import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { Card, CardHeader } from '../../components/ui/Card'
import { missionXpLevel, MISSION_COMPLETION_XP, XP_PER_LEVEL, xpTotal } from '../../services/xpLedger'

export function XpProgressCard() {
  const total = useLiveQuery(() => xpTotal(), [])
  if (total === undefined) return null
  const { level, progress, remaining } = missionXpLevel(total)
  return (
    <Card className="my-4">
      <CardHeader
        title="XP & level progress"
        action={
          <Link to="/analytics/xp" className="text-sm text-accent-text underline">
            View XP journal
          </Link>
        }
      />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p key={level} className="ascend-xp-rise text-xl font-semibold">
          Level {level}
        </p>
        <p className="num font-semibold text-accent-text" aria-live="polite">
          {Math.max(total, 0)} XP total
        </p>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-elevated"
        role="progressbar"
        aria-label={'Progress to level ' + (level + 1)}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={XP_PER_LEVEL}
      >
        <div
          className="ascend-xp-fill h-full origin-left rounded-full bg-accent-text"
          style={{ width: (progress / XP_PER_LEVEL) * 100 + '%' }}
        />
      </div>
      <p className="mt-1 text-sm text-muted">
        {remaining} XP to level {level + 1}
      </p>
      <p className="mt-2 text-xs text-muted">
        Earn {MISSION_COMPLETION_XP} XP for each completed mission, once. Activities logged after the fact need at least
        one minute for XP.
      </p>
    </Card>
  )
}
