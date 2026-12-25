import { useState, useRef, useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../database/db'
import { getSetting, setSetting } from '../../database/settings'
import { finishLesson } from '../../services/learning'
import type { SpeakingDrill } from '../../content'
import type { Language, Take } from '../../services/discovery'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { TimedTurn, Goal } from './PracticeTools'

type Run = { date: string; goal: string; reviewed: number[]; takes: Take[]; choice: number }
type State = { lang: Language; step: number; choice: number; takes: Take[]; history: Run[]; rev: number }
const initial: State = { lang: 'en', step: 0, choice: 0, takes: [], history: [], rev: 0 }
export function Carnegie({
  drill,
  row,
  id,
  today,
}: {
  drill: SpeakingDrill
  row: string[][]
  id: string
  today: string
}) {
  const key = 'speakingPractice:' + id
  const state = useLiveQuery(() => getSetting(db, key, initial), [key])
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const step = state?.step
  useEffect(() => {
    if (step !== undefined && step > 0) top.current?.scrollIntoView({ block: 'start' })
  }, [step])
  if (!state) return <p>Loading…</p>
  const { lang, choice, takes, history } = state
  const hi = lang === 'hi'
  const t = (a: string, b: string) => (hi ? b : a)
  const at = (n: number) => row[n]![hi ? 1 : 0]!
  const script = drill[lang],
    book = drill.book!
  const last = history[0]
  async function update(patch: Partial<State>, run?: Run) {
    if (!state || busy) return
    setBusy(true)
    setFailed(false)
    try {
      await db.transaction('rw', db.settings, db.lessonProgress, db.reviewCards, async () => {
        const current = await getSetting(db, key, initial)
        if (current.rev !== state.rev) throw Error()
        if (run) {
          if (!run.goal.trim() || !run.takes.some((x) => x.round === 1) || !run.takes.some((x) => x.round === 2))
            throw Error()
          if ((await db.lessonProgress.get(id))?.status !== 'done')
            await finishLesson(db, { id, checks: [] }, {}, today)
        }
        await setSetting(db, key, {
          ...state,
          ...patch,
          history: run ? [run, ...history] : history,
          rev: state.rev + 1,
        })
      })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const go = (label: string, n: number, patch: Partial<State> = {}) => (
    <Button variant="primary" className="w-full min-h-12" onClick={() => void update({ step: n, ...patch })}>
      {label}
    </Button>
  )
  const speak = (round: 1 | 2) => (
    <TimedTurn
      key={round}
      lang={lang}
      onRunning={setRunning}
      onDone={(seconds) =>
        void update({ step: round === 1 ? 2 : 4, takes: [...takes, { round, language: lang, seconds }] })
      }
    />
  )
  const order = [
    'pause',
    'pattern',
    'dissent',
    'horizon',
    'limits',
    'compare-costs',
    'budget',
    'scope',
    'pilot',
    'pressure',
    'private-choice',
    'mystery',
    'scarcity',
    'spotlight',
    'listen',
    'repair-credit',
    'curiosity',
    'invite',
    'progress',
  ].includes(id.split('/')[2]!)
    ? [1, 4]
    : [4, 1]
  return (
    <Card>
      <div ref={top} className="scroll-mt-20" lang={lang}>
        <fieldset disabled={busy} className="space-y-4 min-w-0 text-sm leading-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="label">
              {step === 5 ? t('Saved locally', 'सहेजा गया') : state.step + 1 + ' / 5 · ' + t('Practice', 'अभ्यास')}
            </span>
            <div>
              {(['en', 'hi'] as const).map((l) => (
                <Button
                  key={l}
                  disabled={running}
                  variant={lang === l ? 'primary' : 'secondary'}
                  onClick={() => void update({ lang: l })}
                >
                  {l === 'en' ? 'English' : 'हिन्दी'}
                </Button>
              ))}
            </div>
          </div>
          {last && step !== 5 && (
            <p className="break-words">
              {t('Last target', 'पिछला लक्ष्य')} · {last.goal}
            </p>
          )}
          {step === 0 && (
            <>
              <aside className="border-l-2 border-accent pl-3">
                <h3 className="font-semibold">{t('Book idea', 'किताब का विचार')}</h3>
                <p>{book.idea[lang]}</p>
                <a href={book.url} target="_blank" rel="noopener noreferrer" className="underline">
                  {book.author} · {book.title}{' '}
                  {row[0]![1] && (
                    <>
                      · {t('Part / chapter', 'भाग / अध्याय')} {row[0]![1]}
                    </>
                  )}
                </a>
              </aside>
              <h3 className="font-semibold">{t('ASCEND original practice', 'ASCEND का मौलिक अभ्यास')}</h3>
              <p>{script.prompt}</p>
              <p>{t('Choose an opening. Predict what you might hear back.', 'शुरुआत चुनें। सोचें कि जवाब क्या आएगा।')}</p>
              {order.map((n) => (
                <button
                  className="block w-full border border-line p-3 text-left hover:border-fg"
                  key={n}
                  onClick={() => void update({ choice: n, step: 1 })}
                >
                  {at(n)}
                </button>
              ))}
            </>
          )}
          {step === 1 && (
            <>
              <p>
                {t('You chose', 'आपने चुना')} · {at(choice)}
              </p>
              <h3 className="font-semibold">{t('Their reply', 'उनका जवाब')}</h3>
              <p className="border-l-2 border-accent pl-3 text-lg">“{at(choice + 1)}”</p>
              <p>{at(choice + 2)}</p>
              <p className="text-muted">{script.outline}</p>
              <p>
                {t(
                  'Respond to what you just heard. Pause after the key fact. Try this phrase in your own sentence.',
                  'अभी सुनी बात का जवाब दें। खास तथ्य के बाद रुकें। इस वाक्यांश को अपने शब्दों में बोलें।',
                )}
              </p>
              <strong>{script.phrase}</strong>
              <p>
                {t(
                  'Scripted replies · Timer only. No recording or scoring.',
                  'तय संवाद · सिर्फ़ समय। रिकॉर्डिंग या अंक नहीं।',
                )}
              </p>
              {speak(1)}
            </>
          )}
          {step === 2 && (
            <>
              <h3 className="font-semibold">{t('Compare two openings', 'दो शुरुआत की तुलना करें')}</h3>
              <p>
                {t('Alternative', 'दूसरा तरीका')} · {at(5 - choice)}
              </p>
              <p>“{at(6 - choice)}”</p>
              <p>{at(7 - choice)}</p>
              <h3 className="font-semibold">{t('Model for the original situation', 'मूल स्थिति का नमूना जवाब')}</h3>
              <p>{script.model}</p>
              <p>
                {t(
                  'Which sentence would you shorten? Say it once without reading.',
                  'कौन सा वाक्य छोटा करेंगे? बिना पढ़े एक बार बोलें।',
                )}
              </p>
              {go(t('Try a new situation', 'नई स्थिति आज़माएँ'), 3)}
              <Button onClick={() => void update({ step: 0 })}>{t('Change opening', 'शुरुआत बदलें')}</Button>
            </>
          )}
          {step === 3 && (
            <>
              <h3 className="text-lg font-semibold">{t('The situation changes', 'अब स्थिति बदल गई')}</h3>
              <p className="border-l-2 border-accent pl-3">{at(7)}</p>
              <p>
                {t(
                  'Lead with the new constraint. Leave space for an answer. Switch languages for an extra challenge.',
                  'नई शर्त से बात शुरू करें। जवाब के लिए रुकें। चाहें तो भाषा बदलें।',
                )}
              </p>
              {speak(2)}
            </>
          )}
          {step === 4 && (
            <>
              <h3 className="font-semibold">{t('Review both turns', 'दोनों कोशिशें जाँचें')}</h3>
              <p>{takes.map((x) => x.language.toUpperCase() + ' ' + x.seconds + 's').join(' · ')}</p>
              <Button onClick={() => void update({ step: 3 })}>{t('Retry second turn', 'दूसरी कोशिश दोहराएँ')}</Button>
              <p>{t('Check only what you actually said.', 'सिर्फ़ वही चुनें जो आपने कहा।')}</p>
              <Goal
                lang={lang}
                checks={[...script.checks, t('I adapted to the new constraint.', 'मैंने नई शर्त के अनुसार जवाब बदला।')]}
                targets={[at(8), t('Pause after my first question.', 'पहले सवाल के बाद रुकूँ।')]}
                save={(goal, reviewed) => void update({ step: 5 }, { date: today, goal, reviewed, takes, choice })}
              />
            </>
          )}
          {step === 5 && last && (
            <>
              <h3 className="text-lg font-semibold">{t('Take it into your day', 'आज इसे आज़माएँ')}</h3>
              <p>{at(8)}</p>
              <p className="break-words border-l-2 border-accent pl-3">
                {t('Next target', 'अगला लक्ष्य')} · {last.goal}
              </p>
              {go(t('Practice again', 'फिर अभ्यास करें'), 0, { takes: [], choice: 0 })}
            </>
          )}
          {history.length > 0 && (
            <details>
              <summary className="cursor-pointer underline">
                {t('Practice history', 'अभ्यास का इतिहास')} ({history.length})
              </summary>
              {history.map((h, i) => (
                <div key={i} className="border-t border-line py-3 break-words">
                  <p>
                    {h.date} · {h.takes.map((x) => x.language.toUpperCase() + ' ' + x.seconds + 's').join(' / ')}
                  </p>
                  <p>{at(h.choice)}</p>
                  <p>{h.goal}</p>
                  {h.reviewed.map((n) => (
                    <p key={n}>✓ {script.checks[n] ?? t('Adapted', 'बदला')}</p>
                  ))}
                </div>
              ))}
            </details>
          )}
          {failed && (
            <p role="alert">{t('Could not save. Check your current step and retry.', 'सहेजा नहीं गया। फिर कोशिश करें।')}</p>
          )}
        </fieldset>
      </div>
    </Card>
  )
}
