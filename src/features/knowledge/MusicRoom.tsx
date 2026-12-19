import { useEffectEvent, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, inputClass } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'
import { useLocalDay } from '../../hooks/useLocalDay'
import { SA_OPTIONS, noteName, songKey } from '../../services/pitch'
import { demonstration, PracticeAudio } from '../../services/music'

const guitar = [
  'standard-tuning',
  'g-major',
  'c-major',
  'steady-strum',
  'chord-changes',
  'subdivide-the-pulse',
  'muted-weak-beats',
  'voice-over-groove',
  'play-and-sing',
  'pickup-and-dynamics',
]
const singing = [
  'match-pitch',
  'return',
  'steady-pulse',
  'slow-alankar',
  'learn-a-phrase',
  'your-key',
  'teentaal-count',
  'alankar-single-double',
  'steady-tone-and-meend',
  'phrase-lands-on-sam',
]
const plans = {
  guitar: [
    ['g-major', 'Pick one string at a time. Rest, rebuild the shape and try again.'],
    ['chord-changes', 'Alternate four beats of G and four of C. Count five clean changes.'],
    ['play-and-sing', 'Strum only on beat one. Speak the count, then hum one bar.'],
  ],
  singing: [
    ['match-pitch', 'Listen to Sa. Hum gently and rest between echoes.'],
    ['return', 'Sing Sa Re Sa five times. Pause to hear the drone after each return.'],
    ['slow-alankar', 'Echo one group at a time. Finish on an easy Sa.'],
  ],
  together: [
    ['return', 'Settle on Sa with the drone, then rest.'],
    ['learn-a-phrase', 'Echo the opening bar in your key. Use a comfortable octave.'],
    ['your-key', 'Hum the top line over the chords. Rest if Dha feels high and repeat just the first bar.'],
  ],
} as const
type Track = keyof typeof plans
type Kind = 'click' | 'drone' | 'demo'
type Session = { track: Track; day: string; minutes: number }
const clock = (seconds: number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
function usePlayer() {
  const player = useRef<PracticeAudio | null>(null)
  const [beat, setBeat] = useState(-1)
  const [error, setError] = useState('')
  function stop() {
    player.current?.stop()
    player.current = null
    setBeat(-1)
  }
  useEffect(
    () => () => {
      player.current?.stop()
      player.current = null
    },
    [],
  )
  async function start(kind: Kind, id: string, sa: number, bpm: number, meter: number, echo: boolean, volume: number) {
    stop()
    setError('')
    let instance: PracticeAudio | undefined
    try {
      instance = new PracticeAudio(volume)
      player.current = instance
      setBeat(0)
      await instance.play(kind, demonstration(id, sa), sa, bpm, meter, echo, setBeat, stop)
    } catch {
      if (instance && player.current !== instance) return
      stop()
      setError('Audio could not start. Check media playback and try again.')
    }
  }
  return { start, stop, beat, active: beat >= 0, error, volume: (level: number) => player.current?.volume(level) }
}

export function MusicRoom() {
  const [params] = useSearchParams()
  const initial = params.get('demo') ?? ''
  const [track, setTrack] = useState<Track>(
    params.get('track') === 'singing' || singing.includes(initial) ? 'singing' : 'guitar',
  )
  const [id, setId] = useState([...guitar, ...singing].includes(initial) ? initial : plans[track][0][0])
  const [saved] = useSetting<number | null>('practiceSa', null)
  const [selected, setSelected] = useState<number | null>(null)
  const sa = selected ?? (saved !== null && SA_OPTIONS.includes(saved) ? saved : 60)
  const [tempo, setTempo] = useState(60)
  const [meter, setMeter] = useState(4)
  const [echo, setEcho] = useState(true)
  const [volume, setVolume] = useState(35)
  const [minutes, setMinutes] = useState(5)
  const [phase, setPhase] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [timezone] = useSetting('timezone', 'Asia/Kolkata')
  const day = useLocalDay(timezone)
  const [history, save] = useSetting<Session[]>('musicSessions', [])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const click = usePlayer(),
    drone = usePlayer(),
    demo = usePlayer()
  const piece = demonstration(id, sa)
  const stage = plans[track][phase]!
  const duration = minutes * (phase === 1 ? 30 : 15)
  const ready = seconds >= duration
  const started = running || seconds > 0 || phase > 0
  const done = history.some((s) => s.day === day && s.track === track)
  function silence() {
    click.stop()
    drone.stop()
    demo.stop()
  }
  function pause() {
    setRunning(false)
    silence()
  }
  function reset(next: Track) {
    pause()
    setTrack(next)
    setPhase(0)
    setSeconds(0)
    setId(plans[next][0][0])
    setMessage('')
  }
  function begin() {
    silence()
    setId(stage[0])
    setRunning(true)
    if (singing.includes(stage[0])) void drone.start('drone', stage[0], sa, tempo, meter, false, volume)
    else void click.start('click', stage[0], sa, tempo, meter, false, volume)
  }
  async function advance() {
    if (phase < 2) {
      setPhase(phase + 1)
      setSeconds(0)
      setId(plans[track][phase + 1]![0])
      silence()
      return
    }
    setSaving(true)
    try {
      await save([...history.filter((s) => s.track !== track || s.day !== day), { day, track, minutes }].slice(-120))
      reset(track)
      setMessage('Session saved. Log your five attempts on the subject page when ready.')
    } catch {
      setMessage('Unable to save. Try again.')
    } finally {
      setSaving(false)
    }
  }
  const pauseFromEffect = useEffectEvent(pause)
  const initialSeconds = useEffectEvent(() => seconds)
  useEffect(() => {
    const hide = () => {
      if (document.hidden) pauseFromEffect()
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  useEffect(() => {
    if (!running) return
    const start = performance.now()
    const before = initialSeconds()
    const interval = setInterval(() => {
      const elapsed = before + Math.floor((performance.now() - start) / 1000)
      setSeconds(Math.min(duration, elapsed))
      if (elapsed >= duration) {
        clearInterval(interval)
        pauseFromEffect()
      }
    }, 200)
    return () => clearInterval(interval)
  }, [running, duration])
  const tick = click.beat % meter
  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link className="text-sm underline" to="/knowledge/learn">
          Back to Learn
        </Link>
        <Button onClick={pause}>Stop all audio</Button>
      </div>
      <h2 className="text-xl font-semibold">Music practice</h2>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            Tempo · {tempo} BPM
            <input
              type="range"
              className="block h-9 w-full"
              min="40"
              max="180"
              value={tempo}
              onChange={(e) => {
                click.stop()
                demo.stop()
                setTempo(Number(e.target.value))
              }}
            />
          </label>
          <label className="text-sm">
            Practice Sa
            <select
              className={inputClass}
              value={sa}
              onChange={(e) => {
                drone.stop()
                demo.stop()
                setSelected(Number(e.target.value))
              }}
            >
              {SA_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {noteName(n)}
                  {n === saved ? ' · saved' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Volume · {volume}%
            <input
              type="range"
              className="block w-full h-9"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value)
                setVolume(v)
                for (const p of [click, drone, demo]) p.volume(v)
              }}
            />
          </label>
        </div>
        <p className="text-xs text-muted">
          {saved === null ? 'C4 is a starting example. ' : 'Your saved Sa loads when you enter. '}Changes here are
          temporary.{' '}
          <Link className="underline" to="/knowledge/learn/pitch">
            Check my tonic
          </Link>
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold">Metronome</h3>
            <div className="flex flex-wrap gap-2 my-2">
              <select
                aria-label="Beats per cycle"
                className={inputClass + ' max-w-32'}
                value={meter}
                onChange={(e) => {
                  click.stop()
                  setMeter(Number(e.target.value))
                }}
              >
                {[3, 4, 6, 16].map((n) => (
                  <option key={n} value={n}>
                    {n === 16 ? 'Teentaal' : n + ' beats'}
                  </option>
                ))}
              </select>
              <Button
                onClick={() =>
                  click.active ? click.stop() : void click.start('click', id, sa, tempo, meter, false, volume)
                }
              >
                {click.active ? 'Stop click' : 'Start click'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-1" aria-hidden="true">
              {Array.from({ length: meter }, (_, i) => (
                <span
                  key={i}
                  className={
                    'inline-grid size-7 place-items-center border border-line text-xs ' +
                    (i === tick ? 'bg-accent text-on-accent font-bold' : '')
                  }
                >
                  {i + 1}
                </span>
              ))}
            </div>
            {meter === 16 && <p className="text-xs mt-2">Clap 1, 5, 13 · Wave 9</p>}
          </div>
          <div>
            <h3 className="font-semibold">Tanpura drone · {noteName(sa)}</h3>
            <p className="my-2 text-sm text-muted">Low Pa · Sa · Sa · Low Sa</p>
            <Button
              onClick={() =>
                drone.active ? drone.stop() : void drone.start('drone', id, sa, tempo, meter, false, volume)
              }
            >
              {drone.active ? 'Stop drone' : 'Start drone'}
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Tempo and key changes stop affected sounds. Press start to hear the new setting.
        </p>
      </Card>
      <Card>
        <h3 className="font-semibold">Listen and repeat</h3>
        <select
          className={inputClass + ' mt-3'}
          aria-label="Audio example"
          value={id}
          onChange={(e) => {
            demo.stop()
            setId(e.target.value)
          }}
        >
          {[guitar, singing].map((list, i) => (
            <optgroup key={i} label={i ? 'Singing' : 'Guitar'}>
              {list.map((slug) => (
                <option key={slug} value={slug}>
                  {demonstration(slug, sa).title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="mt-2 text-sm">{piece.hint}</p>
        {id === 'your-key' && (
          <p className="mt-2 text-sm">
            {songKey(sa).instruction} {songKey(sa).chords}
          </p>
        )}
        <p className="mt-1 text-xs text-muted">
          Synthesized example · {guitar.includes(id) ? 'standard guitar tuning' : noteName(sa) + ' tonic'} ·{' '}
          {piece.beats} beats
        </p>
        <div className="mt-3 flex flex-wrap gap-3 items-center">
          <Button
            variant="primary"
            onClick={() => {
              if (demo.active) demo.stop()
              else {
                click.stop()
                if (guitar.includes(id)) drone.stop()
                void demo.start('demo', id, sa, tempo, meter, echo, volume)
              }
            }}
          >
            {demo.active ? 'Stop example' : 'Play example'}
          </Button>
          <label className="text-sm">
            <input type="checkbox" checked={echo} disabled={demo.active} onChange={(e) => setEcho(e.target.checked)} />{' '}
            Leave time to echo
          </label>
        </div>
        {demo.active && (
          <div className="mt-3">
            <span>
              {demo.beat >= piece.beats ? 'Your turn' : 'Listen'} · {(demo.beat % piece.beats) + 1}/{piece.beats}
            </span>
            <progress className="block w-full" value={(demo.beat % piece.beats) + 1} max={piece.beats} />
          </div>
        )}
        <p className="mt-2 text-xs text-muted">
          Examples pause the click. Guitar also stops the drone. All sounds are generated offline.
        </p>
      </Card>
      {[click.error, drone.error, demo.error].some(Boolean) && (
        <p role="alert">{click.error || drone.error || demo.error}</p>
      )}
      <Card>
        <h3 className="font-semibold">Daily guided session</h3>
        <div className="grid gap-2 sm:grid-cols-2 my-3">
          <select
            disabled={started || saving}
            aria-label="Practice focus"
            className={inputClass}
            value={track}
            onChange={(e) => reset(e.target.value as Track)}
          >
            <option value="guitar">Guitar</option>
            <option value="singing">Singing</option>
            <option value="together">Play and sing</option>
          </select>
          <select
            aria-label="Session length"
            className={inputClass}
            disabled={started || saving}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {[5, 10, 15].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-muted">
          {done ? 'Completed today · repeating replaces today’s entry' : 'Today · ' + day} ·{' '}
          {history.filter((s) => s.track === track).length} days logged
        </p>
        <p className="mt-3 font-medium">
          {phase + 1} of 3 · {demonstration(stage[0], sa).title} · {clock(duration - seconds)}
        </p>
        <progress className="w-full" value={seconds} max={duration} />
        <p className="mt-2 text-sm">{stage[1]} Use Play example above once the timer starts.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ready ? (
            <Button disabled={saving} variant="primary" onClick={() => void advance()}>
              {phase === 2 ? 'Save session' : 'Next exercise'}
            </Button>
          ) : (
            <Button variant="primary" onClick={running ? pause : begin}>
              {running ? 'Pause session' : seconds ? 'Resume session' : 'Start exercise'}
            </Button>
          )}
          {started && (
            <Button disabled={saving} onClick={() => reset(track)}>
              Reset session
            </Button>
          )}
        </div>
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
        <p className="mt-2 text-xs text-muted">
          Changing pages ends the timer. Hiding the app pauses it. Finish any linked mission in Today separately.
        </p>
        <div className="mt-2 flex gap-3 text-sm underline">
          <Link to="/knowledge/learn/guitar">Guitar check</Link>
          <Link to="/knowledge/learn/singing">Singing check</Link>
        </div>
      </Card>
    </div>
  )
}
