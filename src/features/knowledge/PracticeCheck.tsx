import { useState } from 'react'
import { Link } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { noteName, SA_OPTIONS } from '../../services/pitch'

type Attempt = { day: string; score: number; key: string }
export function PracticeCheck({ subject }: { subject: string }) {
  const guitar = subject === 'guitar'
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const [sa] = useSetting<number | null>('practiceSa', null)
  const [history, save] = useSetting<Attempt[]>('practiceCheck:' + subject, [])
  const [score, setScore] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const day = todayIn(tz)
  const key = guitar ? '60 BPM' : sa !== null && SA_OPTIONS.includes(sa) ? noteName(sa) : 'Unspecified Sa'
  const attempts = history.filter((item) => item.key === key)
  const latest = attempts.at(-1)
  const previous = attempts.at(-2)
  const done = latest?.day === day
  async function record() {
    if (score === '' || busy) return
    setBusy(true)
    try {
      await save(
        [...history.filter((item) => item.day !== day || item.key !== key), { day, score: Number(score), key }].slice(
          -90,
        ),
      )
      setScore('')
      setMessage('Saved. Repeat on another day under the same conditions.')
    } catch {
      setMessage('Could not save. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card aria-label="Practice check">
      <h3 className="font-semibold">
        {guitar ? 'Clean chord changes' : 'Return to Sa'} · {key}
      </h3>
      <p className="mt-2 text-sm">
        {guitar
          ? 'Tune first. At 60 BPM, play four beats of G and four of C. Switch five times. Count a change only if the next chord rings clearly on beat one.'
          : 'Listen to your Sa, sing Sa–Re–Sa slowly and hold the last Sa. Repeat five times with rests. Count a return when it feels easy and the coach shows In tune on the last Sa.'}
      </p>
      {!guitar && (
        <Link className="mt-2 inline-block text-sm underline" to="/knowledge/learn/pitch">
          Check my Sa
        </Link>
      )}
      <div className="my-3 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          Successful attempts out of five
          <select
            className={inputClass}
            value={score}
            onChange={(e) => {
              setScore(e.target.value)
              setMessage('')
            }}
          >
            <option value="">Choose a score</option>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} / 5
              </option>
            ))}
          </select>
        </label>
        <Button disabled={busy || score === ''} onClick={() => void record()}>
          {done ? 'Update today' : 'Save check'}
        </Button>
      </div>
      <p role="status" className="text-sm">
        {message}
      </p>
      {latest && (
        <>
          <p className="mt-2 text-sm font-medium">
            {latest.day} · {latest.score}/5 {previous && ' · Previous ' + previous.score + '/5 on ' + previous.day}
          </p>
          <p className="mt-1 text-sm text-muted">
            {latest.score >= 4 && (previous?.score ?? 0) >= 4
              ? guitar
                ? 'Next, try a four-bar verse without stopping.'
                : 'Next, add Ga and return through Re to Sa.'
              : latest.score >= 3
                ? 'Repeat this check on another day. Aim for four easy attempts twice.'
                : guitar
                  ? 'Slow down and place each finger silently before strumming. Test again at 60 BPM later.'
                  : 'Return to soft single Sa echoes before adding Re.'}
          </p>
        </>
      )}
    </Card>
  )
}
