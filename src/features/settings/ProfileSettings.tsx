import { useState } from 'react'
import { Link } from 'react-router'
import { Button, buttonClass, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'
import { PersonalContext } from './PersonalContext'
import { PlanningPreferences } from './PlanningPreferences'

const ZONES: string[] =
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Asia/Kolkata']

export function ProfileSettings() {
  const [name, setName] = useSetting('displayName', '')
  const [tz, setTz] = useSetting('timezone', 'Asia/Kolkata')
  const [weekStart, setWeekStart] = useSetting<0 | 1>('weekStart', 1)
  const [edited, setDraft] = useState<string>()
  const draft = edited ?? name
  const [saved, setSaved] = useState(false)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Profile and preferences" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label mb-1.5 block">Name</span>
            <div className="flex gap-2">
              <input
                className={inputClass}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value)
                  setSaved(false)
                }}
                maxLength={60}
              />
              <Button
                variant="primary"
                onClick={async () => {
                  await setName(draft.trim())
                  setDraft(undefined)
                  setSaved(true)
                }}
              >
                Save name
              </Button>
            </div>
            {saved ? (
              <span role="status" className="mt-1 block text-xs text-accent-text">
                Name saved
              </span>
            ) : null}
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Timezone</span>
            <input
              className={inputClass}
              list="zones"
              value={tz}
              onChange={(e) => {
                if (ZONES.includes(e.target.value)) void setTz(e.target.value)
              }}
              key={tz}
            />
            <datalist id="zones">
              {ZONES.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Week starts on</span>
            <select
              className={inputClass}
              value={weekStart}
              onChange={(e) => void setWeekStart(Number(e.target.value) as 0 | 1)}
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </label>
          <div>
            <span className="label mb-1.5 block">Currency</span>
            <p className="flex h-9 items-center">Indian rupee (₹)</p>
          </div>
        </div>
      </Card>
      <PlanningPreferences />
      <PersonalContext />
      <Card>
        <CardHeader title="Guided setup" />
        <p className="mb-3 text-muted">
          Set your name, timezone, active life domains, first goals, usual free time and preferred mission durations.
          Every step is optional.
        </p>
        <Link to="/setup" className={buttonClass()}>
          Open setup
        </Link>
      </Card>
    </div>
  )
}
