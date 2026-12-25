import { useRef, useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { workoutLabels } from '../../lib/workoutTags'
import { movement, movements, saveEntry, summary, type Entry } from './quick'

export function QuickLog({
  rows,
  date,
  today,
  choose,
  tz,
}: {
  rows: Entry[]
  date: string
  today: string
  choose: (day: string) => void
  tz: string
}) {
  const [exercise, select] = useState(rows[0]?.exercise ?? 'p4')
  const [amount, setAmount] = useState(String(rows[0]?.amount ?? 20))
  const [edit, setEdit] = useState<Entry>()
  const [editDay, setDay] = useState(date)
  const [message, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  const current = movement(exercise)
  function reset() {
    setEdit(undefined)
    notify('')
  }
  async function save() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await saveEntry(
        {
          id: edit?.id ?? crypto.randomUUID(),
          day: edit ? editDay : date,
          exercise,
          amount: Number(amount),
          at: edit?.at ?? Date.now(),
          revision: edit ? edit.revision + 1 : 0,
        },
        edit,
      )
      if (edit && editDay !== date) choose(editDay)
      setEdit(undefined)
      notify((edit ? 'Updated' : 'Added') + ' · ' + current.name + ' · ' + amount + ' ' + current.unit)
    } catch {
      notify('Could not save. Check the entry and reopen it if it changed.')
    } finally {
      window.setTimeout(() => {
        lock.current = false
        setBusy(false)
      }, 350)
    }
  }
  return (
    <Card>
      <CardHeader
        title={edit ? 'Correct entry' : 'Quick log'}
        action={
          <button
            className="text-sm underline"
            onClick={() => {
              reset()
              choose('')
            }}
          >
            {date === today ? 'Today' : 'Back to today'}
          </button>
        }
      />
      <form
        aria-label="Quick entry"
        className="grid gap-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {edit && (
          <label className="grid gap-1">
            Entry date
            <input
              className={inputClass}
              type="date"
              max={today}
              value={editDay}
              onChange={(e) => setDay(e.target.value)}
              required
            />
          </label>
        )}
        <label className="grid gap-1">
          Exercise
          <select
            className={inputClass + ' min-h-11'}
            value={exercise}
            onChange={(e) => {
              select(e.target.value)
              notify('')
              setAmount('')
            }}
          >
            {movements.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {workoutLabels[m.tag]}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
          <label className="grid gap-1 min-w-0">
            {current.unit === 'sec' ? 'Seconds' : 'Reps'}
            <input
              ref={field}
              className={inputClass + ' min-h-11 ' + ' min-w-0 w-full'}
              type="number"
              required
              inputMode="numeric"
              min={1}
              max={9999}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                notify('')
              }}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <Button variant="primary" className="min-h-11" type="submit" disabled={busy}>
            {edit ? 'Save correction' : 'Add ' + (amount || '') + ' ' + current.unit}
          </Button>
        </div>
        {edit && (
          <Button type="button" variant="ghost" onClick={reset}>
            Cancel edit
          </Button>
        )}
        <p className="text-xs text-muted">{edit ? editDay : date} · Quick logs only. No mission or XP.</p>
      </form>
      <div aria-live="polite" className="mt-3 border-t border-line pt-3 text-sm">
        <p className="text-muted">{message}</p>
        {rows.length > 0 && (
          <>
            <p className="font-semibold text-accent-text">{summary(rows)}</p>
            <p>{summary(rows, true)}</p>
          </>
        )}
      </div>
      {rows.length > 0 && (
        <details>
          <summary className="py-3 cursor-pointer text-sm">
            {rows.length} {rows.length === 1 ? 'entry' : 'entries'} · Edit history
          </summary>
          {rows.map((row, i) => (
            <div className="flex items-center justify-between gap-2 border-t border-line text-sm" key={row.id}>
              <span>
                {new Date(row.at).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' })} ·{' '}
                {movement(row.exercise).name} · {row.amount} {movement(row.exercise).unit}
              </span>
              <button
                className="min-h-11 underline"
                aria-label={'Edit entry ' + (i + 1)}
                disabled={busy}
                onClick={() => {
                  setDay(date)
                  setEdit(row)
                  select(row.exercise)
                  setAmount(String(row.amount))
                  notify('')
                  field.current?.focus()
                }}
              >
                Edit
              </button>
            </div>
          ))}
        </details>
      )}
    </Card>
  )
}
