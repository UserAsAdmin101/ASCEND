import { useState } from 'react'
import { inputClass } from '../../components/ui/Button'
import { Field, FormDialog } from '../../components/ui/FormDialog'
import type { Mission } from '../../database/schema'
import { finishMission, rescheduleMission } from '../../services/missionActions'
import { addDays, format, parseISO } from 'date-fns'
import { isBusinessDate } from '../../lib/dates'

export function FinishDialog({
  mission,
  suggestedMinutes,
  startedAt,
  onClose,
}: {
  mission: Mission | null
  suggestedMinutes: number
  startedAt?: string
  onClose: () => void
}) {
  const [minutes, setMinutes] = useState('')
  const [notes, setNotes] = useState('')
  const [loaded, setLoaded] = useState<string>()
  if (loaded !== mission?.id) {
    setLoaded(mission?.id)
    if (mission) {
      setMinutes(String(suggestedMinutes))
      setNotes('')
    }
  }
  return (
    <FormDialog
      open={mission !== null}
      title={mission ? `Finish: ${mission.title}` : 'Finish mission'}
      submitLabel="Complete mission"
      onClose={onClose}
      onSubmit={async () => {
        if (!mission) return
        const n = minutes.trim() === '' ? 0 : Number(minutes)
        if (!Number.isFinite(n) || n < 0 || n > 1440) return 'Time spent must be between 0 and 1440 minutes.'
        await finishMission(mission, { minutes: n, notes: notes.trim(), startedAt })
      }}
    >
      <Field label="Time spent (minutes)">
        <input
          inputMode="numeric"
          className={inputClass}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))}
        />
      </Field>
      <p className="-mt-2 text-xs text-muted">Recorded as a study session. Use 0 to complete without logging time.</p>
      <Field label="Completion notes (optional)">
        <textarea
          className={`${inputClass} h-24 py-2`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What did you do or learn?"
        />
      </Field>
    </FormDialog>
  )
}

export function RescheduleDialog({
  mission,
  today,
  onClose,
}: {
  mission: Mission | null
  today: string
  onClose: () => void
}) {
  const [date, setDate] = useState('')
  const [loaded, setLoaded] = useState<string>()
  if (loaded !== mission?.id) {
    setLoaded(mission?.id)
    if (mission) setDate(format(addDays(parseISO(today), 1), 'yyyy-MM-dd'))
  }
  return (
    <FormDialog
      open={mission !== null}
      title={mission ? `Reschedule: ${mission.title}` : 'Reschedule'}
      submitLabel="Reschedule"
      onClose={onClose}
      onSubmit={async () => {
        if (!mission) return
        if (!isBusinessDate(date) || date < today) return 'Choose today or a future date.'
        if (date === mission.scheduledDate) return 'Choose a different date.'
        await rescheduleMission(mission, date)
      }}
    >
      <Field label="New date">
        <input type="date" min={today} className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <p className="-mt-2 text-xs text-muted">
        The original stays in History as rescheduled, and a new mission is planned for this date.
      </p>
    </FormDialog>
  )
}
