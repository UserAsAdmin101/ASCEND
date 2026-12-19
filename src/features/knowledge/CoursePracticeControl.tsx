import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { useLocalDay } from '../../hooks/useLocalDay'
import { useSetting } from '../../hooks/useSetting'
import {
  COURSE_PRACTICE_KEY,
  NO_COURSE_PRACTICE,
  ensureCoursePracticeMissions,
  setCoursePractice,
} from '../../services/coursePractice'

export function CoursePracticeControl({ practiceKey }: { practiceKey: string }) {
  const [enabled] = useSetting(COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE)
  const [timezone] = useSetting('timezone', 'Asia/Kolkata')
  const today = useLocalDay(timezone)
  const active = enabled.includes(practiceKey)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  async function toggle() {
    setPending(true)
    setMessage('')
    try {
      await setCoursePractice(practiceKey, !active)
      if (!active) await ensureCoursePracticeMissions(today)
      setMessage(
        active ? 'Future course missions paused. Any mission on Today stays there.' : 'Daily practice started.',
      )
    } catch {
      setMessage('Could not update daily practice. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mb-3 rounded-md border border-line p-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={pending} onClick={() => void toggle()}>
          {active ? 'Pause daily practice' : 'Start daily practice'}
        </Button>
        {active ? (
          <Link className="text-sm text-accent-text underline" to="/missions/today">
            Open Today
          </Link>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-muted">
        While enabled, ASCEND adds one course mission per day as you use the app. Finish it for XP; lesson checks track
        what you have learned.
      </p>
      {message ? (
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
      ) : null}
    </div>
  )
}
