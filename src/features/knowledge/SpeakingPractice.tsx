import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import type { SpeakingDrill } from '../../content'

export function SpeakingPractice({ drill, onFinish }: { drill: SpeakingDrill; onFinish: () => Promise<void> }) {
  const [language, setLanguage] = useState<'en' | 'hi'>('en')
  const [phase, setPhase] = useState<'ready' | 'running' | 'paused' | 'review' | 'saved'>('ready')
  const [start, setStart] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [checked, setChecked] = useState<number[]>([])
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const hi = language === 'hi'
  const script = drill[language]
  const running = phase === 'running'
  const reviewing = phase === 'review' || phase === 'saved'
  const seconds = Math.floor(elapsed / 1000)
  useEffect(() => {
    if (!running) return
    const update = () => setElapsed(performance.now() - start)
    const pause = () => {
      if (document.hidden) {
        update()
        setPhase('paused')
      }
    }
    const id = window.setInterval(update, 200)
    document.addEventListener('visibilitychange', pause)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [running, start])
  function begin() {
    setStart(performance.now() - (phase === 'paused' ? elapsed : 0))
    if (phase !== 'paused') {
      setChecked([])
      setElapsed(0)
      setFailed(false)
    }
    setPhase('running')
  }
  async function save() {
    setPending(true)
    try {
      await onFinish()
      setPhase('saved')
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <Card>
      <div lang={language} className="space-y-4 text-sm leading-6">
        <div className="flex flex-wrap gap-2">
          {(['en', 'hi'] as const).map((code) => (
            <Button
              key={code}
              lang={code}
              aria-pressed={language === code}
              disabled={running || phase === 'paused' || pending}
              variant={language === code ? 'primary' : 'secondary'}
              onClick={() => {
                setLanguage(code)
                setPhase('ready')
                setElapsed(0)
                setChecked([])
              }}
            >
              {code === 'hi' ? 'हिन्दी' : 'English'}
            </Button>
          ))}
        </div>
        {drill.book && (
          <>
            <aside className="border-l-2 border-accent bg-bg p-3">
              <h3 className="font-semibold">{hi ? 'किताब का विचार' : 'Book idea'}</h3>
              <p>{drill.book.idea[language]}</p>
              <a
                href={drill.book.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block text-sm text-accent-text underline"
                lang="en"
              >
                {drill.book.author} · <cite>{drill.book.title}</cite> · {hi ? 'स्रोत' : 'Source'}
              </a>
            </aside>
            <h3 className="border-t border-line pt-3 font-semibold">
              {hi ? 'ASCEND का मौलिक अभ्यास' : 'ASCEND original practice'}
            </h3>
          </>
        )}
        <p>{script.prompt}</p>
        <p className="font-medium text-accent-text">{script.outline}</p>
        {phase === 'ready' && (
          <>
            <p>{script.phrase}</p>
            <details>
              <summary className="cursor-pointer underline">{hi ? 'नमूना जवाब' : 'Model response'}</summary>
              <p className="mt-2">{script.model}</p>
            </details>
          </>
        )}
        <div className="border-t border-line pt-3">
          <p className="mono text-xl tabular-nums" role="timer">
            {seconds} / {drill.seconds} {hi ? 'सेकंड' : 'seconds'}
          </p>
          <p className="text-muted">
            {hi
              ? 'समय सिर्फ़ अभ्यास के लिए है। कोई रिकॉर्डिंग या अंक नहीं।'
              : 'Aim for the target, then finish your thought. No recording or speech scoring.'}
          </p>
        </div>
        {phase === 'ready' && (
          <Button variant="primary" onClick={begin}>
            {hi ? 'बोलना शुरू करें' : 'Start speaking'}
          </Button>
        )}
        {phase === 'paused' && <Button onClick={begin}>{hi ? 'जारी रखें' : 'Resume speaking'}</Button>}
        {running && (
          <Button
            variant="primary"
            disabled={seconds < 1}
            onClick={() => {
              setElapsed(performance.now() - start)
              setPhase('review')
            }}
          >
            {hi ? 'बोलना समाप्त करें' : 'Finish speaking'}
          </Button>
        )}
        {reviewing && (
          <>
            <fieldset disabled={pending || phase === 'saved'}>
              <legend className="font-medium">
                {hi ? 'खुद जाँचें · जो किया उसे चुनें' : 'Self-review · Check what you did'}
              </legend>
              {script.checks.map((check, i) => (
                <label className="flex items-start gap-3 py-2" key={check}>
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={checked.includes(i)}
                    onChange={(e) => setChecked(e.target.checked ? [...checked, i] : checked.filter((n) => n !== i))}
                  />
                  {check}
                </label>
              ))}
            </fieldset>
            <p>
              <strong>{hi ? 'दोबारा बोलें · ' : 'Try again · '}</strong>
              {script.retry}
            </p>
            <p className="text-muted">
              {hi
                ? 'सिर्फ़ पाठ पूरा होने की जानकारी इस डिवाइस पर सहेजी जाती है।'
                : 'Only lesson completion is saved on this device.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={pending} onClick={begin}>
                {hi ? 'फिर कोशिश करें' : 'Retry'}
              </Button>
              {phase === 'review' ? (
                <Button variant="primary" disabled={pending} onClick={() => void save()}>
                  {hi ? 'पाठ पूरा करें' : 'Finish lesson'}
                </Button>
              ) : (
                <span role="status">{hi ? 'पाठ पूरा हुआ' : 'Lesson completed'}</span>
              )}
            </div>
            {failed && phase === 'review' && (
              <p role="alert">{hi ? 'सहेजा नहीं गया। फिर कोशिश करें।' : 'Could not save. Please try again.'}</p>
            )}
          </>
        )}
      </div>
    </Card>
  )
}
