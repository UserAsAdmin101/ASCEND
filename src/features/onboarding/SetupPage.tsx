import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Field } from '../../components/ui/FormDialog'
import { PageHead } from '../../components/ui/PageHead'
import { useSetting } from '../../hooks/useSetting'
import {
  DOMAIN_LABEL,
  LIFE_DOMAINS,
  MISSION_DURATIONS,
  TIME_WINDOWS,
  isValidTimezone,
  saveOnboarding,
  skipOnboarding,
  type OnboardingGoal,
  type TimeWindow,
} from '../../services/onboarding'
import type { LifeDomain, Priority } from '../../database/schema'

const ZONES: string[] =
  typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Asia/Kolkata']

// Stable fallbacks: a new array on each render would reset the local choices through the sync effects below.
const NO_WINDOWS: TimeWindow[] = []
const NO_DURATIONS: number[] = []

const STEPS = ['You', 'Domains', 'Goals', 'Time'] as const

function windowIds(saved: TimeWindow[]): string[] {
  return TIME_WINDOWS.filter((w) => saved.some((s) => s.start === w.start && s.end === w.end)).map((w) => w.id)
}

export function SetupPage() {
  const navigate = useNavigate()
  const [savedName] = useSetting('displayName', '')
  const [savedTz] = useSetting('timezone', 'Asia/Kolkata')
  const [savedDomains] = useSetting<LifeDomain[]>('enabledDomains', LIFE_DOMAINS)
  const [savedWindows] = useSetting<TimeWindow[]>('availableWindows', NO_WINDOWS)
  const [savedDurations] = useSetting<number[]>('preferredDurations', NO_DURATIONS)

  const [step, setStep] = useState(0)
  const [name, setName] = useState(savedName)
  const [tz, setTz] = useState(savedTz)
  const [domains, setDomains] = useState<LifeDomain[]>(savedDomains)
  const [goals, setGoals] = useState<OnboardingGoal[]>([{ title: '', domain: 'career', priority: 'medium' }])
  const [windows, setWindows] = useState<string[]>([])
  const [durations, setDurations] = useState<number[]>([])
  const [error, setError] = useState('')

  useEffect(() => setName(savedName), [savedName])
  useEffect(() => setTz(savedTz), [savedTz])
  useEffect(() => setDomains(savedDomains), [savedDomains])
  useEffect(() => setWindows(windowIds(savedWindows)), [savedWindows])
  useEffect(() => setDurations(savedDurations), [savedDurations])

  const toggle = <T,>(list: T[], value: T, set: (next: T[]) => void) =>
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])

  async function leave() {
    await skipOnboarding()
    navigate('/dashboard')
  }

  async function next() {
    setError('')
    if (step === 0) {
      if (tz.trim() && !isValidTimezone(tz.trim())) {
        setError('That timezone is not known. Pick one from the list, or skip this step.')
        return
      }
      await saveOnboarding({ displayName: name, timezone: tz.trim() })
    } else if (step === 1) {
      if (domains.length === 0) {
        setError('Pick at least one domain, or skip this step.')
        return
      }
      await saveOnboarding({ enabledDomains: domains })
    } else if (step === 2) {
      await saveOnboarding({ goals: goals.filter((g) => g.title.trim()) })
    } else {
      await saveOnboarding({ windows, durations, finish: true })
      navigate('/dashboard')
      return
    }
    setStep((s) => s + 1)
  }

  function skipStep() {
    setError('')
    if (step === STEPS.length - 1) {
      void saveOnboarding({ finish: true }).then(() => navigate('/dashboard'))
      return
    }
    setStep((s) => s + 1)
  }

  function setGoal(index: number, patch: Partial<OnboardingGoal>) {
    setGoals((list) => list.map((g, i) => (i === index ? { ...g, ...patch } : g)))
  }

  return (
    <div>
      <PageHead
        index="0"
        kicker="Setup"
        title="Set up ASCEND"
        meta="Optional. Skip any step and change it later in Settings → Profile."
      />
      <Card className="max-w-2xl">
        <CardHeader
          title={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
          action={
            <Button variant="ghost" onClick={() => void leave()}>
              Skip setup
            </Button>
          }
        />

        {step === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              How should ASCEND greet you, and which timezone should it use for days?
            </p>
            <Field label="Name (optional)">
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder="Asha"
              />
            </Field>
            <Field label="Timezone">
              <input className={inputClass} list="setup-zones" value={tz} onChange={(e) => setTz(e.target.value)} />
              <datalist id="setup-zones">
                {ZONES.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </Field>
          </div>
        ) : null}

        {step === 1 ? (
          <fieldset>
            <legend className="mb-1.5 text-sm text-muted">
              Tick the life domains you want to see. Goals in hidden domains stay saved but leave the Life goals list.
            </legend>
            <div className="flex flex-col gap-1.5">
              {LIFE_DOMAINS.map((d) => (
                <label key={d} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={domains.includes(d)}
                    onChange={() => toggle(domains, d, setDomains)}
                  />
                  <span>{DOMAIN_LABEL[d]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Add one or more goals you are working on now. Leave this empty to skip goals.
            </p>
            {goals.map((g, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_150px_120px_auto]">
                <input
                  className={inputClass}
                  aria-label={`Goal ${i + 1}`}
                  placeholder="Become a network engineer"
                  value={g.title}
                  onChange={(e) => setGoal(i, { title: e.target.value })}
                  maxLength={120}
                />
                <select
                  className={inputClass}
                  aria-label={`Domain for goal ${i + 1}`}
                  value={g.domain}
                  onChange={(e) => setGoal(i, { domain: e.target.value as LifeDomain })}
                >
                  {LIFE_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {DOMAIN_LABEL[d]}
                    </option>
                  ))}
                </select>
                <select
                  className={inputClass}
                  aria-label={`Priority for goal ${i + 1}`}
                  value={g.priority}
                  onChange={(e) => setGoal(i, { priority: e.target.value as Priority })}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <Button
                  variant="ghost"
                  aria-label={`Remove goal ${i + 1}`}
                  disabled={goals.length === 1 && !g.title}
                  onClick={() => setGoals((list) => list.filter((_, j) => j !== i))}
                >
                  Remove
                </Button>
              </div>
            ))}
            <Button onClick={() => setGoals((list) => [...list, { title: '', domain: 'career', priority: 'medium' }])}>
              Add another goal
            </Button>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <fieldset>
              <legend className="label mb-1.5">Usual available time windows</legend>
              <div className="flex flex-col gap-1.5">
                {TIME_WINDOWS.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={windows.includes(w.id)}
                      onChange={() => toggle(windows, w.id, setWindows)}
                    />
                    <span>
                      {w.label}{' '}
                      <span className="num text-muted">
                        {w.start}–{w.end}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="label mb-1.5">Preferred mission durations</legend>
              <div className="flex flex-wrap gap-2">
                {MISSION_DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip-toggle ${durations.includes(m) ? 'on' : ''}`}
                    aria-pressed={durations.includes(m)}
                    onClick={() => toggle(durations, m, setDurations)}
                  >
                    {m} min
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">
                The shortest chosen duration becomes the first “I have” option in Missions → Today.
              </p>
            </fieldset>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {step > 0 ? (
            <Button
              onClick={() => {
                setError('')
                setStep((s) => s - 1)
              }}
            >
              Back
            </Button>
          ) : null}
          <Button variant="ghost" onClick={skipStep}>
            Skip this step
          </Button>
          <Button variant="primary" className="ml-auto" onClick={() => void next()}>
            {step === STEPS.length - 1 ? 'Finish setup' : 'Continue'}
          </Button>
        </div>
      </Card>
      <p className="mt-3 max-w-2xl text-xs text-muted">
        ASCEND adds no sample transactions, missions or achievements. Only the answers you give are saved.
      </p>
    </div>
  )
}
