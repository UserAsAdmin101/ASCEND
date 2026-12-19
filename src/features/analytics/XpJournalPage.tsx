import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import { newId } from '../../lib/ids'
import { XP_ADJUSTMENT_LIMIT, recordXpAdjustment, xpJournal, type XpJournalFilter } from '../../services/xpJournal'

const LABELS = { all: 'All entries', earned: 'Earned XP', adjustments: 'Corrections' } as const
const PAGE_SIZE = 30

export function XpJournalPage() {
  const [timeZone] = useSetting('timezone', 'Asia/Kolkata')
  const [filter, setFilter] = useState<XpJournalFilter>('all')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [request, setRequest] = useState('')
  const [points, setPoints] = useState('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const data = useLiveQuery(() => xpJournal(filter, limit), [filter, limit])
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone })
  async function submit() {
    if (!/^[+-]?\d+$/.test(points.trim())) return 'Enter a whole number of XP, such as +10 or -10.'
    try {
      const result = await recordXpAdjustment(Number(points.trim()), reason, request, db)
      if (!result.ok) return result.error
      setMessage(
        result.duplicate
          ? 'That correction was already recorded.'
          : 'Correction saved. Previous entries are unchanged.',
      )
    } catch {
      return 'Could not save the correction. Try again.'
    }
  }
  return (
    <Card>
      <CardHeader
        title="XP journal"
        action={
          <Button
            onClick={() => {
              setPoints('')
              setReason('')
              setRequest(newId())
              setMessage('')
            }}
          >
            Add correction
          </Button>
        }
      />
      <p className="text-sm text-muted">
        See where your XP came from. Corrections add a new entry; they never overwrite what happened.
      </p>
      <div className="my-4 flex flex-wrap items-center gap-3">
        {data ? <p className="num font-semibold">{Math.max(0, data.total)} XP total</p> : null}
        <label className="text-sm">
          Show
          <select
            aria-label="XP entry filter"
            className={inputClass}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as XpJournalFilter)
              setLimit(PAGE_SIZE)
            }}
          >
            {Object.entries(LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {message ? (
        <p role="status" className="mb-3 text-sm text-muted">
          {message}
        </p>
      ) : null}
      {data?.rows.length ? (
        <ul aria-label="XP entries" className="divide-y divide-line">
          {data.rows.map(({ event, title, source }) => (
            <li className="flex flex-wrap items-start justify-between gap-2 py-3" key={event.id}>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{title}</p>
                {source ? (
                  <p className="break-words text-sm text-muted">
                    {source.href ? (
                      <Link className="text-accent-text underline" to={source.href}>
                        {source.title}
                      </Link>
                    ) : (
                      source.title
                    )}
                  </p>
                ) : null}
                {event.note ? <p className="mt-1 break-words text-sm">{event.note}</p> : null}
                <time dateTime={event.occurredAt} className="text-xs text-muted">
                  {date.format(new Date(event.occurredAt))}
                </time>
              </div>
              <p className="num whitespace-nowrap font-semibold">
                {event.amount > 0 ? '+' : ''}
                {event.amount} XP
              </p>
            </li>
          ))}
        </ul>
      ) : data ? (
        <p className="text-sm text-muted">
          {filter === 'all' ? 'No XP yet. Finish a mission to start earning it.' : 'No entries in this view yet.'}
        </p>
      ) : null}
      {data?.hasMore ? (
        <Button className="mt-3" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
          Show older entries
        </Button>
      ) : null}
      <FormDialog
        open={Boolean(request)}
        title="Add XP correction"
        submitLabel="Save correction"
        onClose={() => setRequest('')}
        onSubmit={submit}
      >
        <Field label="XP change">
          <input
            className={inputClass}
            required
            value={points}
            onChange={(event) => setPoints(event.target.value)}
            placeholder="Example: -10"
          />
        </Field>
        <p className="text-xs text-muted">
          Use a positive number to add or a negative number to subtract, up to {XP_ADJUSTMENT_LIMIT} XP per correction.
        </p>
        <Field label="Reason">
          <textarea
            className={inputClass}
            rows={3}
            required
            maxLength={280}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
      </FormDialog>
    </Card>
  )
}
