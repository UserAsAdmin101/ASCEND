import { useEffect, useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import type { Language } from '../../services/discovery'
export function TimedTurn({
  lang,
  onRunning,
  onDone,
}: {
  lang: Language
  onRunning: (value: boolean) => void
  onDone: (seconds: number) => void
}) {
  const [start, setStart] = useState<number | null>(null)
  const [ms, setMs] = useState(0)
  const hi = lang === 'hi'
  useEffect(() => {
    if (start === null) return
    const update = () => setMs(performance.now() - start)
    const pause = () => {
      if (document.hidden) {
        update()
        setStart(null)
        onRunning(false)
      }
    }
    const timer = window.setInterval(update, 200)
    document.addEventListener('visibilitychange', pause)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [start, onRunning])
  return (
    <div className="space-y-3">
      <p role="timer" className="mono text-2xl tabular-nums">
        {Math.floor(ms / 1000)} / 45 {hi ? 'सेकंड' : 'seconds'}
      </p>
      <p className="text-muted">
        {hi ? 'सिर्फ़ समय मापा जाएगा। बात पूरी करके रुकें।' : 'Time only. Finish your thought at your own pace.'}
      </p>
      {start === null ? (
        <Button
          className="min-h-12 w-full"
          variant="primary"
          onClick={() => {
            onRunning(true)
            setStart(performance.now() - ms)
          }}
        >
          {ms > 0 ? (hi ? 'जारी रखें' : 'Resume speaking') : hi ? 'बोलना शुरू करें' : 'Start speaking'}
        </Button>
      ) : (
        <Button
          className="min-h-12 w-full"
          variant="primary"
          disabled={ms < 1000}
          onClick={() => {
            const duration = performance.now() - start
            setMs(duration)
            setStart(null)
            onRunning(false)
            onDone(Math.floor(duration / 1000))
          }}
        >
          {hi ? 'बोलना समाप्त करें' : 'Finish speaking'}
        </Button>
      )}
    </div>
  )
}
export function Goal({
  label,
  lang,
  targets,
  checks,
  save,
}: {
  lang: Language
  label?: string
  targets: string[]
  checks: string[]
  save: (value: string, reviewed: number[]) => void
}) {
  const [reviewed, setReviewed] = useState<number[]>([])
  const [choice, setChoice] = useState<number | null>(null)
  const [custom, setCustom] = useState('')
  const value = choice === null ? custom.trim() : targets[choice]!
  const hi = lang === 'hi'
  return (
    <div className="space-y-4">
      {' '}
      {checks.map((label, i) => (
        <label className="flex items-start gap-3" key={i}>
          <input
            className="mt-1 size-4 shrink-0"
            type="checkbox"
            checked={reviewed.includes(i)}
            onChange={(event) => setReviewed(event.target.checked ? [...reviewed, i] : reviewed.filter((x) => x !== i))}
          />
          {label}
        </label>
      ))}
      <fieldset className="space-y-3 border-t border-line pt-3">
        <legend className="font-semibold">{hi ? 'अगली बार क्या सुधारेंगे?' : 'Choose one improvement'}</legend>
        {targets.map((target, i) => (
          <label className="flex items-start gap-3" key={i}>
            <input
              type="radio"
              className="mt-1"
              name="goal"
              checked={choice === i}
              onChange={() => {
                setChoice(i)
                setCustom('')
              }}
            />
            {target}
          </label>
        ))}
        <label className="block">
          {hi ? 'या अपना लक्ष्य लिखें' : 'Or write your own target'}
          <input
            className={inputClass}
            maxLength={160}
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
              setChoice(null)
            }}
          />
        </label>
        <Button className="min-h-12 w-full" disabled={!value} variant="primary" onClick={() => save(value, reviewed)}>
          {label ?? (hi ? 'लक्ष्य सहेजें और पाठ पूरा करें' : 'Save target & finish')}
        </Button>
      </fieldset>
    </div>
  )
}
