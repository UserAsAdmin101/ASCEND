import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'
import {
  songKey,
  tonicHold,
  HOLD_FRAMES,
  createPitchDetector,
  noteFrequency,
  noteName,
  pitchCue,
  SA_OPTIONS,
  SWARAS,
} from '../../services/pitch'

type Status = 'idle' | 'asking' | 'listening' | 'error'

// Browser permission prompts cannot be cancelled programmatically. Do not overlap them,
// even if the user leaves the page and returns while a prompt is pending.
let microphoneRequestPending = false
async function requestMicrophone() {
  let stream: MediaStream
  microphoneRequestPending = true
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: false },
      video: false,
    })
  } finally {
    microphoneRequestPending = false
  }
  return stream
}
type Listening = {
  context: AudioContext
  stream?: MediaStream
  interval?: ReturnType<typeof setInterval>
  source?: MediaStreamAudioSourceNode
}

type Reference = {
  context: AudioContext
  oscillator: OscillatorNode
  timeout?: ReturnType<typeof setTimeout>
}
function closeContext(context: AudioContext) {
  if (context.state !== 'closed') void context.close().catch(() => {})
}

function microphoneError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError')
      return 'Microphone access was not granted. Allow it in your browser or app settings to try again.'
    if (error.name === 'NotFoundError') return 'No microphone was found. Connect one and try again.'
    if (error.name === 'NotReadableError') return 'The microphone may be busy. Close other apps using it and try again.'
  }
  return 'Could not start the microphone. Try again, or use the reference tone without microphone feedback.'
}

export function PitchCoachPage() {
  const [saved, saveSa] = useSetting<number | null>('practiceSa', null)
  const known = saved !== null && SA_OPTIONS.includes(saved) ? saved : null
  const [choice, setSa] = useState<number | null>(null)
  const sa = choice ?? known ?? 60
  const [step, setStep] = useState<'hum' | 'repeat' | 'pa' | 'confirm' | 'practice'>('hum')
  const [hold, setHold] = useState(0)
  const testing = step !== 'practice'
  const [message, setMessage] = useState('')
  function changeStep(next: typeof step, midi = sa) {
    stop()
    stopReference()
    setReferencePlaying(false)
    setSa(midi)
    setSwar(next === 'pa' ? 4 : 0)
    setStep(next)
    setHold(0)
    setMessage('')
  }
  async function confirmSa() {
    try {
      await saveSa(sa)
      changeStep('practice')
      setMessage('Saved on this device.')
    } catch {
      setError('Could not save your Sa. Try again or use manual practice.')
    }
  }
  const [swar, setSwar] = useState(0)
  const [status, setStatus] = useState<Status>('idle')
  const [referencePlaying, setReferencePlaying] = useState(false)
  const [frequency, setFrequency] = useState<number | null>(null)
  const [error, setError] = useState('')
  const capture = useRef<Listening | null>(null)
  const reference = useRef<Reference | null>(null)
  const song = songKey(sa)
  const target = SWARAS[swar] ?? SWARAS[0]
  const targetHz = noteFrequency(sa + target.semitones)
  const cue = step === 'hum' || frequency === null ? null : pitchCue(frequency, targetHz)
  const captureActive = status === 'listening' || status === 'asking'

  const stopCapture = useCallback(() => {
    const current = capture.current
    if (!current) return
    capture.current = null
    if (current.interval !== undefined) clearInterval(current.interval)
    current.source?.disconnect()
    current.stream?.getTracks().forEach((track) => track.stop())
    closeContext(current.context)
  }, [])

  const stopReference = useCallback(() => {
    const current = reference.current
    if (!current) return
    reference.current = null
    current.oscillator.onended = null
    if (current.timeout !== undefined) clearTimeout(current.timeout)
    try {
      current.oscillator.stop()
    } catch {
      // The short reference may have finished before the cleanup.
    }
    closeContext(current.context)
  }, [])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopCapture()
        stopReference()
        setFrequency(null)
        setStatus('idle')
        setReferencePlaying(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stopCapture()
      stopReference()
    }
  }, [stopCapture, stopReference])

  async function start() {
    if (capture.current || reference.current) return
    if (microphoneRequestPending) {
      setError('Finish the existing microphone permission prompt before trying again.')
      return
    }
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') {
      setStatus('error')
      setError('Live practice needs a compatible browser on HTTPS or localhost, or the ASCEND Android app.')
      return
    }

    setHold(0)
    setStatus('asking')
    let session: Listening | undefined
    try {
      session = { context: new AudioContext() }
      const current = session
      capture.current = current
      // Request playback permission while this is still a deliberate user gesture.
      void current.context.resume().catch(() => {})
      const stream = await requestMicrophone()
      if (capture.current !== current) {
        // getUserMedia cannot be cancelled while the browser is displaying its prompt.
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      current.stream = stream
      await current.context.resume()
      if (capture.current !== current) return
      const analyser = current.context.createAnalyser()
      analyser.fftSize = 4096
      current.source = current.context.createMediaStreamSource(stream)
      current.source.connect(analyser)
      // No destination connection: never play the microphone back through speakers.
      const frame = new Float32Array(analyser.fftSize)
      const estimate = createPitchDetector(current.context.sampleRate, frame.length)
      const recent: number[] = []
      const frames: number[] = []
      let ticks = 0
      current.interval = setInterval(() => {
        analyser.getFloatTimeDomainData(frame)
        const value = estimate(frame)
        if (testing) {
          const result = tonicHold(frames, value, step === 'hum' ? undefined : sa + target.semitones)
          setHold(frames.length)
          if (result !== null) {
            if (step === 'hum') changeStep('repeat', result)
            else changeStep(step === 'repeat' ? 'pa' : 'confirm')
            return
          }
          if (++ticks >= 150) {
            stop()
            setHold(0)
            setError(
              step === 'hum'
                ? 'No steady note in C2–B4. Pause other audio, move closer and try a gentle hum.'
                : 'Rest and replay the tone. If it feels high, try a lower Sa. You can also practice manually.',
            )
            return
          }
        }
        const previous = recent.at(-1)
        if (value === null) {
          recent.length = 0
          setFrequency(null)
          return
        }
        if (previous !== undefined && Math.abs(1200 * Math.log2(value / previous)) > 90) {
          recent.length = 0
          setFrequency(null)
        }
        recent.push(value)
        if (recent.length > 3) recent.shift()
        if (recent.length < 2) return
        const ordered = [...recent].sort((a, b) => a - b)
        setFrequency(ordered[Math.floor(ordered.length / 2)] ?? null)
      }, 100)
      for (const track of stream.getAudioTracks()) {
        track.addEventListener(
          'ended',
          () => {
            if (capture.current !== current) return
            stopCapture()
            setFrequency(null)
            setStatus('error')
            setError('The microphone disconnected. Start listening again to retry.')
          },
          { once: true },
        )
      }
      setStatus('listening')
    } catch (e) {
      if (session && capture.current !== session) return
      stopCapture()
      setFrequency(null)
      setStatus('error')
      setError(microphoneError(e))
    }
  }

  function playReference() {
    if (capture.current || reference.current || typeof AudioContext === 'undefined') return
    setError('')
    let context: AudioContext | undefined
    try {
      context = new AudioContext()
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = targetHz
      oscillator.connect(gain)
      gain.connect(context.destination)
      const current: Reference = { context, oscillator }
      reference.current = current
      setReferencePlaying(true)
      const finishReference = () => {
        if (reference.current !== current) return
        stopReference()
        setReferencePlaying(false)
      }
      void context.resume().catch(() => {
        if (reference.current !== current) return
        stopReference()
        setReferencePlaying(false)
        setError('Could not play the reference tone.')
      })
      oscillator.onended = finishReference
      // An interrupted or stalled output device may not deliver onended.
      // Do not leave reference playback or microphone controls locked.
      current.timeout = setTimeout(finishReference, 1500)
      const at = context.currentTime
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(0.15, at + 0.06)
      gain.gain.setValueAtTime(0.15, at + 0.72)
      gain.gain.linearRampToValueAtTime(0, at + 0.86)
      oscillator.start(at)
      oscillator.stop(at + 0.86)
    } catch {
      stopReference()
      if (context) closeContext(context)
      setReferencePlaying(false)
      setError('Could not play the reference tone.')
    }
  }

  function stop() {
    stopCapture()
    setFrequency(null)
    setStatus('idle')
    setError('')
  }

  const position = 50 + Math.max(-100, Math.min(100, cue?.cents ?? 0)) / 2
  const feedback =
    step === 'hum' && frequency !== null
      ? 'Listening for a steady hum'
      : (cue?.label ?? (status === 'listening' ? 'No steady note yet' : 'Not listening'))

  return (
    <div className="border-t border-line pt-5">
      <Link to="/knowledge/learn" className="mb-4 inline-block text-sm text-accent-text underline">
        Back to Learn
      </Link>
      <Card aria-labelledby="pitch-coach-title" className="max-w-3xl">
        <h2 id="pitch-coach-title" className="text-lg font-semibold">
          Pitch Coach
        </h2>

        <section className="mt-4 border border-line bg-elevated p-4" aria-label="Tonic check">
          <div role="status">
            {step === 'hum' && (
              <>
                <h3 className="font-semibold">1 of 3 · Find your Sa</h3>
                <p className="mt-2 text-sm">
                  Start the microphone and hum a comfortable, slightly low note for two seconds. Rest between attempts.
                  We’ll suggest a starting note, then check Sa and Pa with you.
                </p>
                {known !== null && (
                  <p className="mt-2 text-sm">
                    Saved Sa · {noteName(known)} · {noteFrequency(known).toFixed(1)} Hz
                  </p>
                )}
              </>
            )}
            {step === 'repeat' && (
              <>
                <h3 className="font-semibold">2 of 3 · Match Sa · {noteName(sa)}</h3>
                <p className="mt-2 text-sm">
                  Play the tone. Once it ends, start the microphone and repeat it on a soft “aa” for two seconds. Try to
                  stay within 25 cents of the note.
                </p>
              </>
            )}
            {step === 'pa' && (
              <>
                <h3 className="font-semibold">3 of 3 · Check Pa · {noteName(sa + 7)}</h3>
                <p className="mt-2 text-sm">
                  You matched Sa at {noteName(sa)}. Listen to Pa, then start the microphone and sing it gently. If Pa
                  feels high, lower Sa and repeat the check. Stop if it feels forced.
                </p>
              </>
            )}
            {step === 'confirm' && (
              <>
                <h3 className="font-semibold">Did both notes feel easy?</h3>
                <p className="mt-2 text-sm">
                  You repeated Sa ({noteName(sa)}) and held Pa ({noteName(sa + 7)}). This is a suggested starting key
                  for short phrases. Check comfort again before extending your range.
                </p>
              </>
            )}
            {step === 'practice' && (
              <>
                <h3 className="font-semibold">Start with Sa · {noteName(sa)}</h3>
                <p className="mt-2 text-sm">
                  {message} Match Sa three times, resting between tries. When two feel easy, try Sa–Re–Sa (
                  {noteName(sa)}–{noteName(sa + 2)}–{noteName(sa)}). Next try Sa–Ga–Pa–Ga–Sa. Listen first, then check
                  each held note separately.
                </p>
                <Link className="text-sm underline" to="/knowledge/learn/singing/first-song/match-pitch">
                  Find your Sa lesson
                </Link>{' '}
                ·{' '}
                <Link className="text-sm underline" to="/knowledge/learn/singing">
                  Log a practice check
                </Link>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-medium">Play Small Steps in my key</summary>
                  <p className="mt-2">
                    {song.instruction} Sounding chords · {song.chords}. Strum once per bar.
                  </p>
                  <p className="mt-2">
                    First bar · Ga Ga Pa Ga · {song.firstBar}. Hum it slowly. The full melody reaches Dha (
                    {noteName(sa + 9)}), above the Pa we checked. Stay with the first bar if that is more comfortable.
                  </p>
                  <Link className="underline" to="/knowledge/learn/singing/first-song/learn-a-phrase">
                    Open the four-bar melody
                  </Link>
                </details>
              </>
            )}
          </div>
          {testing && status === 'listening' && (
            <progress className="mt-3 w-full" aria-label="Steady hold" max={HOLD_FRAMES} value={hold} />
          )}
          {!captureActive && !referencePlaying && (
            <div className="mt-3 flex flex-wrap gap-2">
              {step === 'confirm' && (
                <Button variant="primary" onClick={() => void confirmSa()}>
                  Comfortable · Save Sa
                </Button>
              )}
              {testing && step !== 'hum' && (
                <>
                  <Button disabled={sa <= 36} onClick={() => changeStep('repeat', sa - 1)}>
                    Lower Sa
                  </Button>
                  <Button disabled={sa >= 71} onClick={() => changeStep('repeat', sa + 1)}>
                    Raise Sa
                  </Button>
                </>
              )}
              {step !== 'hum' && <Button onClick={() => changeStep('hum')}>Retest my Sa</Button>}
              {testing && (
                <Button onClick={() => changeStep('practice', known ?? 60)}>
                  {known !== null ? 'Use saved Sa' : 'Choose manually'}
                </Button>
              )}
            </div>
          )}
        </section>
        {step === 'practice' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              Choose your Sa (tonic)
              <select
                className={inputClass}
                value={sa}
                onChange={(e) => {
                  setSa(Number(e.currentTarget.value))
                  setMessage('')
                  setFrequency(null)
                }}
              >
                {SA_OPTIONS.map((midi) => (
                  <option value={midi} key={midi}>
                    {noteName(midi)} · {Math.round(noteFrequency(midi))} Hz
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              Target swara
              <select
                className={inputClass}
                value={swar}
                onChange={(e) => {
                  setSwar(Number(e.currentTarget.value))
                  setFrequency(null)
                }}
              >
                {SWARAS.map((item, i) => (
                  <option key={item.label} value={i}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {step !== 'hum' && step !== 'confirm' && (
          <p className="mt-2 text-xs text-muted">
            Target: {target.label} · {noteName(sa + target.semitones)} · {targetHz.toFixed(1)} Hz
          </p>
        )}
        {step !== 'confirm' && (
          <div className="mt-4 flex flex-wrap gap-2">
            {step !== 'hum' && (
              <>
                <Button disabled={captureActive || referencePlaying} onClick={playReference}>
                  {referencePlaying ? 'Playing reference…' : 'Play reference tone'}
                </Button>
              </>
            )}
            {captureActive ? (
              <Button variant="secondary" onClick={stop}>
                {status === 'asking' ? 'Cancel microphone request' : 'Stop microphone'}
              </Button>
            ) : (
              <Button variant="primary" disabled={referencePlaying} onClick={() => void start()}>
                Start microphone
              </Button>
            )}
          </div>
        )}
        {status === 'asking' && (
          <p role="status" className="mt-3 text-sm text-muted">
            Waiting for microphone permission…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm">
            {error}
          </p>
        )}
        {step !== 'confirm' && (
          <div className="mt-5 border border-line bg-elevated p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <p role="status" className="font-semibold">
                {feedback}
              </p>
              {cue && frequency !== null && (
                <p className="text-sm tabular-nums">
                  {frequency.toFixed(1)} Hz · {cue.cents > 0 ? '+' : ''}
                  {cue.cents} cents
                </p>
              )}
            </div>
            {step !== 'hum' && (
              <>
                {' '}
                <div aria-hidden="true" className="relative mt-3 h-3 border border-line bg-surface">
                  <div className="absolute inset-y-0 left-[37.5%] w-[25%] border-x border-line bg-accent/20" />
                  {cue && (
                    <div
                      className="absolute inset-y-0 w-1 -translate-x-1/2 bg-accent-text"
                      style={{ left: position + '%' }}
                    />
                  )}
                </div>
                <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-muted">
                  <span>Flat</span>
                  <span>Target</span>
                  <span>Sharp</span>
                </div>
              </>
            )}
          </div>
        )}
        <p className="mt-3 text-xs text-muted">
          Keyboard pitches are guides for steady swaras. The meter does not grade meend, gamak, voice quality or raga
          intonation.
        </p>
        <p className="mt-3 text-xs text-muted">
          Audio is analyzed on this device and is not recorded, stored or uploaded. Use a quiet room and pause backing
          tracks, chords and reference playback while the microphone is listening.
        </p>
      </Card>
    </div>
  )
}
