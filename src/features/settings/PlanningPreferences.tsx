import { useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import type { LifeDomain } from '../../database/schema'
import { useSetting } from '../../hooks/useSetting'
import { DOMAIN_LABEL, LIFE_DOMAINS } from '../../services/onboarding'
import {
  MISSION_SIZES,
  NO_AREAS,
  NO_RANGE,
  PLANNING_STYLES,
  cleanTimeRange,
  savePlanningPreferences,
  type MissionSize,
  type PlanningStyle,
  type TimeRange,
} from '../../services/planning'

function RangeEditor({
  title,
  hint,
  saved,
  onSave,
  onClear,
}: {
  title: string
  hint: string
  saved: TimeRange | null
  onSave: (range: TimeRange) => Promise<void>
  onClear: () => Promise<void>
}) {
  const [start, setStart] = useState(saved?.start ?? '')
  const [end, setEnd] = useState(saved?.end ?? '')
  const [error, setError] = useState('')
  const [savedNote, setSavedNote] = useState(false)

  const rangeKey = JSON.stringify([saved?.start, saved?.end])
  const [previous, setPrevious] = useState(rangeKey)
  if (previous !== rangeKey) {
    setPrevious(rangeKey)
    setStart(saved?.start ?? '')
    setEnd(saved?.end ?? '')
  }

  async function save() {
    const range = cleanTimeRange({ start, end })
    if (!range) {
      setError('Enter a start and an end time that are different.')
      return
    }
    setError('')
    await onSave(range)
    setSavedNote(true)
  }

  return (
    <div>
      <span className="label mb-1.5 block">{title}</span>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="time"
          className={inputClass}
          aria-label={`${title} start`}
          value={start}
          onChange={(e) => {
            setStart(e.target.value)
            setSavedNote(false)
          }}
        />
        <span className="text-muted">to</span>
        <input
          type="time"
          className={inputClass}
          aria-label={`${title} end`}
          value={end}
          onChange={(e) => {
            setEnd(e.target.value)
            setSavedNote(false)
          }}
        />
        <Button variant="primary" onClick={() => void save()}>
          Save
        </Button>
        {saved ? (
          <Button variant="ghost" onClick={() => void onClear()}>
            Clear
          </Button>
        ) : null}
        {savedNote ? (
          <span role="status" className="text-xs text-accent-text">
            Saved
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function PlanningPreferences() {
  const [style] = useSetting<PlanningStyle>('planningStyle', 'balanced')
  const [missionSize] = useSetting<MissionSize>('missionSize', 'medium')
  const [workingHours] = useSetting<TimeRange | null>('workingHours', NO_RANGE)
  const [quietHours] = useSetting<TimeRange | null>('quietHours', NO_RANGE)
  const [priorityAreas] = useSetting<LifeDomain[]>('priorityAreas', NO_AREAS)
  const styleInfo = PLANNING_STYLES.find((s) => s.id === style) ?? PLANNING_STYLES[0]!

  function toggleArea(domain: LifeDomain) {
    const next = LIFE_DOMAINS.filter((d) => (d === domain ? !priorityAreas.includes(d) : priorityAreas.includes(d)))
    void savePlanningPreferences({ priorityAreas: next })
  }

  return (
    <Card>
      <CardHeader title="Planning preferences" />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label mb-1.5 block">Planning style</span>
          <select
            className={inputClass}
            value={style}
            onChange={(e) => void savePlanningPreferences({ style: e.target.value as PlanningStyle })}
          >
            {PLANNING_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">{styleInfo.hint}</span>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Mission size</span>
          <select
            className={inputClass}
            value={missionSize}
            onChange={(e) => void savePlanningPreferences({ missionSize: e.target.value as MissionSize })}
          >
            {MISSION_SIZES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">
            Default estimate for a new mission, and for Today when no duration is chosen.
          </span>
        </label>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <RangeEditor
          title="Working/study hours"
          hint="Inside these hours, Today starts with the time left in the window."
          saved={workingHours}
          onSave={(range) => savePlanningPreferences({ workingHours: range })}
          onClear={() => savePlanningPreferences({ workingHours: null })}
        />
        <RangeEditor
          title="Quiet hours"
          hint="During quiet hours, suggestions favour short tasks. Times can wrap past midnight."
          saved={quietHours}
          onSave={(range) => savePlanningPreferences({ quietHours: range })}
          onClear={() => savePlanningPreferences({ quietHours: null })}
        />
      </div>
      <fieldset className="mt-4">
        <legend className="label mb-1.5">Priority areas</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {LIFE_DOMAINS.map((d) => (
            <label key={d} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={priorityAreas.includes(d)} onChange={() => toggleArea(d)} />
              <span>{DOMAIN_LABEL[d]}</span>
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">Missions linked to a life goal in these areas are suggested first.</p>
      </fieldset>
      <p className="mt-4 text-xs text-muted">
        These are your explicit choices. ASCEND saves them only when you set them here or use the energy check-in in
        Today. It never changes them from your behaviour.
      </p>
    </Card>
  )
}
