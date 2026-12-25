import { TimedTurn, Goal } from './PracticeTools'
import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import type { SpeakingDrill } from '../../content'
import { db } from '../../database/db'
import { newId } from '../../lib/ids'
import { readDiscovery, saveDiscovery, type Session, type Step, type DiscoveryState } from '../../services/discovery'
import { conversation } from './conversation'

type Props = { drill: SpeakingDrill; today: string }
export function DiscoveryPractice(props: Props) {
  const state = useLiveQuery(() => readDiscovery(db), [])
  return state ? <Practice {...props} state={state} /> : <p role="status">Loading…</p>
}

function Practice({ drill, today, state }: { state: DiscoveryState } & Props) {
  const { step, session: s, history } = state
  const lang = s.language
  const {
    t,
    openings,
    openingFeedback,
    reply,
    responses,
    objection,
    choices,
    feedback,
    change,
    hardware,
    checks,
    targets,
  } = conversation(lang, s)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [running, setRunning] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const previous = useRef(step)
  useEffect(() => {
    if (previous.current !== step) {
      previous.current = step
      top.current?.focus({ preventScroll: true })
      top.current?.scrollIntoView({ block: 'start' })
    }
  }, [step])
  async function next(to: Step, patch: Partial<Session> = {}) {
    if (busy) return
    setBusy(true)
    setError(false)
    try {
      const ok = await saveDiscovery(db, { ...state, step: to, session: { ...s, ...patch } }, today)
      if (!ok) setError(true)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const buttons = (items: Record<string, string>, choose: (id: string) => void) =>
    Object.entries(items).map(([key, value], i) => (
      <button
        type="button"
        className="flex w-full items-start gap-3 border border-line p-3 text-left hover:border-fg"
        key={key}
        onClick={() => choose(key)}
      >
        <span className="mono text-accent-text">{String.fromCharCode(65 + i)}</span>
        <span>{value}</span>
      </button>
    ))
  const action = (label: string, to: Step, patch?: Partial<Session>) => (
    <Button className="min-h-12 w-full" variant="primary" onClick={() => void next(to, patch)}>
      {label}
    </Button>
  )
  const title = {
    brief: t('The print shop', 'प्रिंटिंग की दुकान'),
    opening: t('Choose your opening', 'बात कैसे शुरू करेंगे?'),
    prepare: t('Build your first question', 'पहला सवाल तैयार करें'),
    first: t('First attempt', 'पहली कोशिश'),
    listen: t('Listen for the missing detail', 'कौन सी बात अभी पता नहीं है?'),
    objection: t('Respond to the owner', 'मालिक को जवाब दें'),
    second: t('Does the plan fit?', 'क्या यह प्लान सही है?'),
    review: t('Self-review', 'खुद जाँचें'),
    summary: t('Your next practice', 'अगला अभ्यास'),
  }
  const minutes = {
    brief: 1,
    opening: 1,
    prepare: 2,
    first: 1,
    listen: 1,
    objection: 1,
    second: 1,
    review: 2,
    summary: 0,
  }
  const round = step === 'first' ? 1 : 2
  const latest = s.takes.at(-1)
  const isSummary = step === 'summary'
  return (
    <Card>
      <div ref={top} tabIndex={-1} lang={lang} className="scroll-mt-20 text-sm leading-6 outline-none">
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="label">
              {isSummary
                ? t('Saved locally', 'यहाँ सहेजा गया')
                : Object.keys(title).indexOf(step) + 1 + ' / 8 · ' + minutes[step] + t(' min', ' मिनट')}
            </p>
            <div className="flex gap-1">
              {(['en', 'hi'] as const).map((code) => (
                <Button
                  key={code}
                  lang={code}
                  className="min-h-11"
                  disabled={running}
                  aria-pressed={lang === code}
                  variant={lang === code ? 'primary' : 'secondary'}
                  onClick={() => void next(step, { language: code })}
                >
                  {code === 'hi' ? 'हिन्दी' : 'English'}
                </Button>
              ))}
            </div>
          </div>
          <h3 className="text-xl font-semibold">{title[step]}</h3>
          {step === 'brief' && (
            <>
              <p className="font-medium">
                {t('10–12 minutes · Two speaking rounds', '१०–१२ मिनट · दो बार बोलने का अभ्यास')}
              </p>
              <p>{drill[lang].prompt}</p>
              <p className="text-muted">
                {t(
                  'Your choices change the scripted replies. Only the timer measures your attempt. No recording or scoring.',
                  'आपके चुनाव से तय होगा कि कौन सा जवाब दिखेगा। सिर्फ़ समय मापा जाएगा। रिकॉर्डिंग या अंक नहीं।',
                )}
              </p>
              {action(t('Meet the owner', 'बात शुरू करें'), 'opening', { id: newId() })}
              <aside className="border-l-2 border-accent pl-3">
                <h4 className="font-semibold">{t('Book idea', 'किताब का विचार')}</h4>
                <p>{drill.book?.idea[lang]}</p>
                <a
                  className="text-accent-text underline"
                  href={drill.book?.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {drill.book?.author} · {drill.book?.title}
                </a>
              </aside>
              <h4 className="font-semibold">{t('ASCEND original practice', 'ASCEND का मौलिक अभ्यास')}</h4>
              <p>
                {t(
                  'A good outcome can be recommending a different service.',
                  'कभी-कभी दूसरी सेवा सुझाना ही बेहतर नतीजा है।',
                )}
              </p>
            </>
          )}
          {step === 'opening' && (
            <>
              <blockquote className="border-l-2 border-accent pl-3">
                {t(
                  '“Why pay two thousand rupees every month when I can just call a technician?”',
                  '“जब ज़रूरत हो तभी टेक्नीशियन बुला सकता हूँ। हर महीने दो हज़ार रुपये क्यों दूँ?”',
                )}
              </blockquote>
              <p>{t('Think of what each line invites the owner to say.', 'सोचें कि हर जवाब सुनकर मालिक क्या कहेंगे।')}</p>
              {buttons(openings, (id) => void next('prepare', { opening: id as Session['opening'] }))}
            </>
          )}
          {step === 'prepare' && (
            <>
              <p className="text-accent-text">{openings[s.opening]}</p>
              <p>{openingFeedback}</p>
              <div className="space-y-2 border-y border-line py-3">
                <p lang="hi">काम कहाँ अटका? → कितना समय गया? → कैसे ठीक हुआ?</p>
                <p lang="en" className="font-medium">
                  Could you walk me through / the last time / ___?
                </p>
                <p>
                  {t(
                    'Complete the phrase twice, once for a late order and once for an outage. Pause at each slash. Then ask one follow-up in your own words.',
                    'पहले ऑर्डर में देरी और फिर सिस्टम बंद होने की बात रखकर वाक्य दो बार बोलें। हर निशान पर रुकें। फिर अपने शब्दों में एक और सवाल पूछें।',
                  )}
                </p>
              </div>
              {action(t('Try without the example', 'बिना नमूने के बोलें'), 'first')}
            </>
          )}
          {step === 'listen' && (
            <>
              <p>
                {t('First attempt', 'पहली कोशिश')} · {latest?.seconds}s
              </p>
              <details>
                <summary className="cursor-pointer underline">{t('Compare with a sample', 'नमूना जवाब देखें')}</summary>
                {s.opening !== 'ask' && (
                  <p>
                    {s.opening === 'promise'
                      ? t('I shouldn’t have promised savings.', 'मुझे बचत का वादा नहीं करना चाहिए था।')
                      : t('I jumped to price too soon.', 'मैंने बहुत जल्दी दाम की बात छेड़ दी।')}
                  </p>
                )}
                <p>{drill[lang].model}</p>
              </details>
              <blockquote className="border-l-2 border-accent pl-3">“{reply}”</blockquote>
              <p>{t('What would you say next?', 'अब क्या कहेंगे?')}</p>
              {buttons(responses, (id) => void next('objection', { response: id as Session['response'] }))}
              <Button variant="ghost" onClick={() => void next('first')}>
                {t('Retry first attempt', 'पहली कोशिश दोहराएँ')}
              </Button>
            </>
          )}
          {step === 'objection' && (
            <>
              <p>{responses[s.response]}</p>
              <p className="text-muted">
                {s.response === 'probe'
                  ? t(
                      'That question tests whether your service fits the actual incident.',
                      'इस सवाल से पता चलेगा कि आपकी सेवा उस समय काम आती या नहीं।',
                    )
                  : s.response === 'decline'
                    ? t('You offered an exit. Honour the answer.', 'आपने बात रोकने का विकल्प दिया। जवाब का सम्मान करें।')
                    : t(
                        'You assumed the delay was preventable. Correct the claim.',
                        'आपने मान लिया कि देरी रोकी जा सकती थी। दावा सुधारें।',
                      )}
              </p>
              <blockquote className="border-l-2 border-accent pl-3">“{objection}”</blockquote>
              {s.response === 'decline' ? (
                <>
                  <p>{choices.close}</p>
                  {action(t('End this call', 'बात यहीं रोकें'), 'second', { objection: 'close' })}
                </>
              ) : (
                buttons(choices, (id) => void next('second', { objection: id as Session['objection'] }))
              )}
            </>
          )}
          {(step === 'first' || step === 'second') && (
            <>
              {round === 1 ? (
                <>
                  <p>
                    {t(
                      'Ask about the last delay and its impact. Leave a pause for an answer.',
                      'पिछली देरी और उसके असर के बारे में पूछें। जवाब के लिए रुकें।',
                    )}
                  </p>
                  {s.opening !== 'ask' && <p>{openingFeedback}</p>}
                </>
              ) : (
                <>
                  <p>{feedback}</p>
                  <p className="text-accent-text">{change}</p>
                  <blockquote className="border-l-2 border-accent pl-3">“{hardware}”</blockquote>
                  <p>
                    {t(
                      'Explain the limit, recommend a suitable next step and let the owner decide.',
                      'सेवा की सीमा बताएँ, सही अगला कदम सुझाएँ और फ़ैसला मालिक पर छोड़ें।',
                    )}
                  </p>
                </>
              )}
              <TimedTurn
                key={step}
                lang={lang}
                onRunning={setRunning}
                onDone={(seconds) =>
                  void next(round === 1 ? 'listen' : 'review', {
                    takes: [...s.takes, { round, language: lang, seconds }],
                  })
                }
              />
            </>
          )}
          {step === 'review' && (
            <>
              <p>
                {t('Second attempt', 'दूसरी कोशिश')} · {latest?.seconds}s
              </p>
              <details>
                <summary className="cursor-pointer underline">
                  {t('Compare your recommendation', 'अपने सुझाव की तुलना करें')}
                </summary>
                <p>
                  {t(
                    'We can help remotely during business hours, but replacing rollers takes an on-site technician. I’d get a repair quote first and skip the monthly plan for this problem. Would you like to leave it there?',
                    'हम काम के समय ऑनलाइन मदद देते हैं। रोलर बदलने के लिए टेक्नीशियन को दुकान आना होगा। पहले मरम्मत का ख़र्च पूछ लें। सिर्फ़ इस दिक्कत के लिए मासिक प्लान लेने की ज़रूरत नहीं है। क्या अभी बात यहीं रोकें?',
                  )}
                </p>
              </details>
              <p>{t('Check only what you actually said.', 'सिर्फ़ वही चुनें जो आपने सच में कहा।')}</p>
              <Button onClick={() => void next('second', { reviewed: [] })}>
                {t('Retry the repair call', 'मरम्मत वाली बात दोहराएँ')}
              </Button>
              <Goal
                key={s.takes.length}
                lang={lang}
                targets={targets}
                checks={checks}
                save={(goal, reviewed) => void next('summary', { goal, reviewed })}
              />
            </>
          )}
          {isSummary && (
            <>
              <p className="border-l-2 border-accent pl-3 text-lg font-medium break-words">{s.goal}</p>
              <p>
                {t('Attempts', 'कोशिशें')} · {s.takes.length} · {s.date || history[0]?.date}
              </p>
              {s.takes.map((take, i) => (
                <p className="border-b border-line pb-1" key={i}>
                  {i + 1}. {take.round === 1 ? t('Discovery', 'ज़रूरत') : t('Repair call', 'मरम्मत')} ·{' '}
                  {take.language === 'hi' ? 'हिन्दी' : 'English'} · {take.seconds}s
                </p>
              ))}
              <p className="font-medium">{t('Your self-review', 'आपकी समीक्षा')}</p>
              {checks.map((check, i) => (
                <p key={check}>
                  {s.reviewed.includes(i) ? '✓' : '○'} {check}
                </p>
              ))}
              {action(t('Practice again', 'फिर अभ्यास करें'), 'opening', {
                id: newId(),
                takes: [],
                reviewed: [],
                goal: '',
                date: '',
              })}
            </>
          )}
          {history[0] && !isSummary && (
            <p className="break-words border-t border-line pt-3 text-muted">
              {t('Last target', 'पिछला लक्ष्य')} · {history[0].goal}
            </p>
          )}
          {history.length > 0 && (
            <details>
              <summary className="cursor-pointer underline">
                {t('Practice history', 'अभ्यास का इतिहास')} ({history.length})
              </summary>
              {history.map((entry) => (
                <div className="break-words border-t border-line py-2" key={entry.id}>
                  <p>
                    {entry.date} ·{' '}
                    {entry.takes.map((take) => take.language.toUpperCase() + ' ' + take.seconds + 's').join(' / ')}
                  </p>
                  <p>{entry.goal}</p>
                  {entry.reviewed.map((i) => (
                    <p key={i}>✓ {checks[i]}</p>
                  ))}
                </div>
              ))}
            </details>
          )}
        </fieldset>
        {error && (
          <p role="alert">
            {t(
              'Could not save this step. Check your progress and retry.',
              'यह चरण सहेजा नहीं गया। प्रगति जाँचकर फिर कोशिश करें।',
            )}
          </p>
        )}
      </div>
    </Card>
  )
}
