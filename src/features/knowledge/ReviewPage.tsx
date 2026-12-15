import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button, buttonClass, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { db } from '../../database/db'
import type { ReviewResult } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { todayIn } from '../../lib/dates'
import { REVIEW_SESSION_LIMIT, isCorrect } from '../../services/calculations/learning'
import { rateCard, resolveDueCards, type DueItem } from '../../services/learning'

export function ReviewPage() {
  const [tz] = useSetting('timezone', 'Asia/Kolkata')
  const today = todayIn(tz)
  const [queue, setQueue] = useState<DueItem[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [stats, setStats] = useState({ reviewed: 0, right: 0 })

  useEffect(() => {
    let live = true
    void resolveDueCards(db, today).then((items) => {
      if (live) setQueue(items.slice(0, REVIEW_SESSION_LIMIT))
    })
    return () => {
      live = false
    }
  }, [today])

  const current = queue?.[index]

  function submit(value: string) {
    if (!current || result !== null) return
    const correct = isCorrect(current.check, value)
    setAnswer(value)
    setResult(correct)
  }

  async function rate(rating: ReviewResult) {
    if (!current) return
    await rateCard(db, current.card, rating, today)
    setStats((s) => ({ reviewed: s.reviewed + 1, right: s.right + (result === true ? 1 : 0) }))
    setAnswer('')
    setResult(null)
    setIndex((i) => i + 1)
  }

  useEffect(() => {
    if (result !== true || !current) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      const rating: ReviewResult | null =
        e.key === '1' ? 'again' : e.key === '2' ? 'hard' : e.key === '3' ? 'good' : null
      if (!rating) return
      e.preventDefault()
      void rate(rating)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current?.card.id, result]) // eslint-disable-line react-hooks/exhaustive-deps

  if (queue === null)
    return (
      <p className="label" role="status">
        Loading…
      </p>
    )

  if (queue.length === 0)
    return (
      <div className="border-t border-line pt-5">
        <Card>
          <EmptyState
            title="No reviews due today"
            action={
              <Link to="/knowledge/learn" className={buttonClass('secondary')}>
                Browse lessons
              </Link>
            }
          >
            Finish a lesson to add review cards. Each card comes back on its due day.
          </EmptyState>
        </Card>
      </div>
    )

  if (!current)
    return (
      <div className="border-t border-line pt-5">
        <Card>
          <h2 className="label mb-2">Session done</h2>
          <p className="text-[13px]">
            {stats.reviewed} card{stats.reviewed === 1 ? '' : 's'} reviewed · {stats.right} right
          </p>
          <div className="mt-4">
            <Link to="/knowledge/learn" className={buttonClass('secondary')}>
              Back to lessons
            </Link>
          </div>
        </Card>
      </div>
    )

  const { check } = current
  return (
    <div className="border-t border-line pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="mono text-[10px] uppercase tracking-[0.08em] text-muted">
          Review {index + 1} of {queue.length} · {current.subjectTitle}
        </p>
        <Link
          to={`/knowledge/learn/${current.subjectId}`}
          className="text-sm underline underline-offset-2 hover:text-accent-text"
        >
          {current.lesson.title}
        </Link>
      </div>
      <Card>
        {check.kind === 'choice' ? (
          <fieldset disabled={result !== null}>
            <legend className="mb-3 font-medium">{check.prompt}</legend>
            <div className="space-y-1.5">
              {(check.options ?? []).map((option) => (
                <label key={option} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name={`review-${current.card.id}`}
                    value={option}
                    checked={answer === option}
                    disabled={result !== null}
                    onChange={() => submit(option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              submit(answer)
            }}
          >
            <label className="block">
              <span className="mb-2 block font-medium">{check.prompt}</span>
              <input
                className={inputClass}
                value={answer}
                disabled={result !== null}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </label>
            {result === null ? (
              <Button type="submit" className="mt-3">
                Check
              </Button>
            ) : null}
          </form>
        )}

        {result !== null ? (
          <div className="mt-4 border-t border-line pt-4">
            <p role="status" className={`text-sm ${result ? 'text-accent-text' : 'text-danger'}`}>
              {result ? 'Right.' : 'Not yet.'} {check.explain}
            </p>
            {result ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => void rate('again')}>Again · 1</Button>
                <Button onClick={() => void rate('hard')}>Hard · 2</Button>
                <Button variant="primary" onClick={() => void rate('good')}>
                  Good · 3
                </Button>
              </div>
            ) : (
              <div className="mt-3">
                <Button variant="primary" onClick={() => void rate('again')}>
                  Next
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </Card>
    </div>
  )
}
