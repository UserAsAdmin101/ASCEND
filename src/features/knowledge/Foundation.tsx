import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../database/db'
import { getSetting, setSetting } from '../../database/settings'
import { newId } from '../../lib/ids'
import { Button } from '../../components/ui/Button'
import { TimedTurn, Goal } from './PracticeTools'
import type { Language, Take } from '../../services/discovery'

const key = 'speakingPractice:foundation-v1'
type Entry = { id: string; date: string; takes: Take[]; goal: string; reviewed: number[] }
type Log = { language: Language; history: Entry[]; takes: Take[]; focus: string }
const read = () => getSetting<Log>(db, key, { language: 'en', history: [], takes: [], focus: '' })
export function Foundation() {
  const data = useLiveQuery(read, [])
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!data) return null
  const { history, takes, language, focus } = data
  const hi = language === 'hi'
  const t = (en: string, hindi: string) => (hi ? hindi : en)
  const checks = [
    t('I led with who was affected.', 'मैंने पहले बताया कि असर किस पर पड़ा।'),
    t('I paused between impact, action and time.', 'असर, कार्रवाई और समय के बीच मैं रुका।'),
    t('I promised an update without guessing a fix time.', 'मैंने अगली खबर का समय बताया और ठीक होने का अंदाज़ा नहीं लगाया।'),
  ]
  const targets = [
    t('Name the affected group first.', 'पहले बताऊँ कि असर किस पर पड़ा।'),
    t('Pause once before the time.', 'समय बताने से पहले थोड़ा रुकूँ।'),
    t('Say “next update” clearly.', '“अगली जानकारी” साफ़ बोलूँ।'),
  ]
  async function update(patch: Partial<Log>, entry?: Entry) {
    setBusy(true)
    setFailed(false)
    try {
      await db.transaction('rw', db.settings, async () => {
        const current = await read()
        if (JSON.stringify(data) !== JSON.stringify(current)) throw Error()
        await setSetting(db, key, {
          ...current,
          ...patch,
          history: entry ? [entry, ...current.history] : current.history,
        })
      })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const transfer = !!focus
  const last = takes.at(-1)
  const reviewing = last?.round === 2
  const ready = transfer ? !reviewing : !last
  return (
    <details className="border border-line bg-surface p-4">
      <summary className="cursor-pointer font-semibold">
        Speaking foundations · बोलने की नींव
        <span className="mt-1 block text-sm font-normal text-muted">
          Pause → Explain → Adapt · 4 min · {history.length} saved
        </span>
      </summary>
      <fieldset disabled={busy} className="mt-4 min-w-0 space-y-3 text-sm leading-6" lang={language}>
        <div className="flex gap-2">
          {(['en', 'hi'] as const).map((l) => (
            <Button
              key={l}
              variant={language === l ? 'primary' : 'secondary'}
              disabled={running}
              onClick={() => void update({ language: l })}
            >
              {l === 'hi' ? 'हिन्दी' : 'English'}
            </Button>
          ))}
        </div>
        <p>
          {t(
            'Time and self-review only. No recording or automated feedback.',
            'सिर्फ़ समय और खुद की समीक्षा। कोई रिकॉर्डिंग या ऑटोमैटिक जाँच नहीं।',
          )}
        </p>
        {history[0] && (
          <p className="break-words border-l-2 border-accent pl-3">
            {t('Last target', 'पिछला लक्ष्य')} · {history[0].goal}
          </p>
        )}
        {!transfer ? (
          <>
            <h3 className="font-semibold">{t('1 · Speak in thought groups', '१ · एक बार में एक बात')}</h3>
            <p>
              {t(
                'Say each part slowly. Pause at each slash, then repeat at conversation speed. Stress the number and the time.',
                'हर हिस्से को धीरे बोलें। हर / पर रुकें। फिर सामान्य रफ़्तार से बोलें। गिनती और समय पर ज़ोर दें।',
              )}
            </p>
            <p>तीन लोग / लॉग इन नहीं कर पा रहे हैं। / अगली जानकारी दस बजे मिलेगी।</p>
            <p>Three people / can’t sign in. / The next update is at ten.</p>
            <h3 className="font-semibold">{t('2 · Explain it to the support lead', '२ · टीम लीड को समझाएँ')}</h3>
            <p>
              {t(
                'Five new hires cannot open email. You are checking permissions. Update at noon. Think “किस पर असर → क्या जाँच → अगली खबर”. Look away and say it in your own words.',
                'पाँच नए कर्मचारी ईमेल नहीं खोल पा रहे हैं। आप उनकी एक्सेस जाँच रहे हैं। दोपहर बारह बजे फिर जानकारी देंगे। स्क्रीन से नज़र हटाकर अपने शब्दों में बोलें।',
              )}
            </p>
          </>
        ) : (
          <>
            <h3 className="font-semibold">{t('3 · Adapt for the customer', '३ · ग्राहक की भाषा में बोलें')}</h3>
            <p className="border-l-2 border-accent pl-3">{focus}</p>
            <p>
              {t(
                'The customer asks “Will it be fixed by two?” Two stores cannot print bills. Your team is checking the connection. Only the next update is due at two. Answer plainly, without jargon.',
                'ग्राहक पूछता है, “दो बजे तक ठीक हो जाएगा?” दो दुकानों में बिल प्रिंट नहीं हो रहे। टीम कनेक्शन जाँच रही है। दो बजे तक सिर्फ़ अगली जानकारी देनी है। आसान भाषा में जवाब दें।',
              )}
            </p>
            <p>{t('Try switching languages and keep the meaning.', 'भाषा बदलकर भी वही बात कहने की कोशिश करें।')}</p>
          </>
        )}
        {ready ? (
          <TimedTurn
            key={takes.length}
            lang={language}
            onRunning={setRunning}
            onDone={(seconds) => void update({ takes: [...takes, { language, seconds, round: transfer ? 2 : 1 }] })}
          />
        ) : (
          <>
            <p>
              {last?.seconds}s · {last?.language === 'hi' ? 'हिन्दी' : 'English'}
            </p>
            <p>
              {reviewing
                ? t(
                    '“I can’t confirm a fix by two. Two stores can’t print bills. We’re checking the connection. I’ll update you by two.”',
                    '“दो बजे तक ठीक होने का भरोसा अभी नहीं दे सकता। दो दुकानों में बिल प्रिंट नहीं हो रहे हैं। हम कनेक्शन जाँच रहे हैं। दो बजे तक फिर खबर दूँगा।”',
                  )
                : t(
                    '“Five new hires can’t open email. / I’m checking their permissions. / I’ll update you at noon.”',
                    '“पाँच नए कर्मचारी ईमेल नहीं खोल पा रहे हैं। / मैं उनकी एक्सेस जाँच रहा हूँ। / दोपहर बारह बजे फिर जानकारी दूँगा।”',
                  )}
            </p>
            {reviewing ? (
              <Goal
                lang={language}
                targets={targets}
                checks={checks}
                save={(goal, reviewed) =>
                  void update(
                    { takes: [], focus: '' },
                    { id: newId(), date: new Date().toLocaleDateString(), takes, goal, reviewed },
                  )
                }
                label={t('Save practice', 'अभ्यास सहेजें')}
              />
            ) : (
              <>
                <p>{t('Choose a focus for the next attempt.', 'अगली कोशिश में किस पर ध्यान देंगे?')}</p>
                {targets.map((x) => (
                  <button
                    key={x}
                    className="block w-full border border-line p-3 text-left"
                    onClick={() => void update({ focus: x })}
                  >
                    {x}
                  </button>
                ))}
              </>
            )}
          </>
        )}
        {history.length > 0 && (
          <>
            <Link className="block underline" to="/knowledge/learn/speaking/workplace/issue-update">
              {t('Apply it to an IT update →', 'अब आईटी अपडेट दें →')}
            </Link>
            <details>
              <summary>
                {t('Practice history', 'अभ्यास का इतिहास')} ({history.length})
              </summary>
              {history.map((h) => (
                <div className="break-words border-t border-line py-2" key={h.id}>
                  <p>
                    {h.date} · {h.takes.map((a) => a.language.toUpperCase() + ' ' + a.seconds + 's').join(' / ')}
                  </p>
                  <p>{h.goal}</p>
                  {h.reviewed.map((i) => (
                    <p key={i}>✓ {checks[i]}</p>
                  ))}
                </div>
              ))}
            </details>
          </>
        )}
        {failed && (
          <p role="alert">
            {t('Could not save. Check your last attempt and retry.', 'सहेज नहीं पाए। पिछली कोशिश जाँच कर फिर बोलें।')}
          </p>
        )}
      </fieldset>
    </details>
  )
}
