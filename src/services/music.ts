import { chordLessons, guitarNotes, guitarStudies, vocalStudies } from './workshopShapes'
import { noteFrequency } from './pitch'

export type Sound =
  'pluck' | 'voice' | 'mute' | 'glide' | 'swell' | 'vibrato' | 'gamak' | 'andolan' | 'slide' | 'legato'
export type Note = { beat: number; midi: number; duration: number; sound: Sound }
export type Demo = { title: string; beats: number; notes: Note[]; hint: string }
const G = [43, 47, 50, 55, 59, 67],
  C = [48, 52, 55, 60, 64]
const melody = [4, 4, 7, 4, 5, 9, 9, 5, 7, 4, 2, 0, 4, 2, 0]
export function demonstration(id: string, sa: number): Demo {
  const notes: Note[] = []
  const add = (beat: number, midi: number, duration = 0.85, sound: Sound = 'voice') =>
    notes.push({ beat, midi, duration, sound })
  const line = (ns: number[], start = 0, spacing = 1) =>
    ns.forEach((n, i) => add(start + i * spacing, sa + n, spacing * 0.86))
  const chord = (beat: number, shape: number[], length = 2) =>
    shape.forEach((n, i) => add(beat + i * 0.026, n, length, 'pluck'))
  const demo = (title: string, beats: number, hint: string) => ({ title, beats, notes, hint })
  const progression = chordLessons[id]
  if (progression) {
    progression.forEach((name, bar) => {
      const pitches = guitarNotes(name)
      if (id === 'finger-roll') {
        for (let i = 0; i < 8; i++)
          add(bar * 4 + i / 2, pitches[[0, 2, 3, 4][i % 4]!]!, Math.min(1.2, 4 - i / 2), 'pluck')
      } else {
        pitches.forEach((n, i) => add(bar * 4 + i * 0.3, n, 0.48, 'pluck'))
        chord(bar * 4 + 2, pitches, 1.75)
      }
    })
    return demo(
      guitarStudies[id]!,
      progression.length * 4,
      progression.join(' → ') +
        (id === 'finger-roll' ? ' · 5 3 2 1 twice per bar' : ' · Pick the notes, then hear the chord.'),
    )
  }
  const study = vocalStudies[id] ?? guitarStudies[id] ?? id
  switch (id) {
    case 'empty-bar':
      for (const beat of [0, 2, 4, 6, 12, 14]) chord(beat, beat === 4 || beat === 6 ? C : G, 1.55)
      return demo(study, 16, 'G · C · silent bar · G. Keep counting through the gap.')
    case 'offbeat-answer':
      for (let i = 0; i < 8; i++) {
        add(i, 43, 0.2, 'pluck')
        chord(i + 0.5, G.slice(3), 0.28)
      }
      return demo(study, 8, 'Low G marks each foot tap. Answer on the and.')
    case 'clean-cut':
      chord(0, G, 3.8)
      chord(4, C, 3.8)
      chord(8, G, 2.85)
      return demo(study, 12, 'G · C · G. Leave the last beat clear.')
    case 'answer-lick':
      ;[69, 72, 69, 72, 69, 69].forEach((n, i) => add(i + (i >= 3 ? 1 : 0), n, 0.83, 'pluck'))
      return demo(study, 8, 'A C A · rest · C A A · rest')
    case 'sa-echo':
      line([0, 2])
      add(4, sa, 2)
      return demo(study, 8, 'Sa Re · two silent beats · Sa')
    case 'khali-pulse':
      for (const beat of [0, 4, 12]) line([0, 2, 4, 2], beat)
      return demo(study, 16, 'Supply the third group yourself. Return on 13.')
    case 'late-entry':
      line([5, 4, 2], 1)
      add(4, sa, 2)
      return demo(study, 8, 'Count 13 silently. Ma Ga Re · Sa on sam.')
    case 'vowel-bridge':
      add(0, sa, 4)
      add(8, sa, 4)
      return demo(study, 16, 'Two steady pitches. Change vowels halfway through each.')
    case 'turn-and-rest':
      line([2, 4, 2, 0])
      line([2, 4, 2], 4, 1 / 3)
      add(5, sa, 2)
      return demo(study, 8, 'Slow descent with a turn, then three notes in one beat before Sa.')
  }

  switch (id) {
    case 'hammer-pull':
      ;[69, 71, 69].forEach((n, i) => add(i, n, 0.88, 'pluck'))
      add(4, 69, 3, 'legato')
      return demo(study, 8, 'A B A · picked, then connected on the high E.')
    case 'slides':
      add(0, 71, 1, 'pluck')
      add(2, 69, 2, 'slide')
      return demo(study, 5, 'Hear B, then slide from A to B.')
    case 'pentatonic':
      ;[45, 48, 50, 52, 55, 57, 55, 52, 50, 48, 45].forEach((n, i) => add(i, n, 0.88, 'pluck'))
      return demo(study, 12, 'A C D E G A · return by the same path.')
    case 'vowel-line':
      ;[0, 2, 0].forEach((n, i) => add(i * 4, sa + n, 2))
      return demo(study, 12, 'Two beats on, two off. Add your own mm to aa.')
    case 'breath-phrases':
      line([0, 2, 4])
      line([4, 2, 0], 4)
      return demo(study, 8, 'Sa Re Ga · rest · Ga Re Sa · rest')
    case 'falsetto':
      line([4, 2, 0])
      line([4, 2, 0], 4)
      return demo(study, 8, 'Ga Re Sa twice. Pitch guide only, no register simulation.')
    case 'vibrato':
      add(0, sa, 3)
      add(4, sa, 3, 'vibrato')
      return demo(study, 8, 'Steady Sa followed by a small regular pitch ripple.')
    case 'dynamics':
      add(0, sa, 3, 'swell')
      add(4, sa + 2, 3, 'swell')
      return demo(study, 8, 'Sa, then Re. Hear the volume rise and fall.')
    case 'kan-swar':
      add(0, sa + 4, 1.8)
      add(3, sa + 2, 0.18)
      add(3.18, sa + 4, 1.65)
      return demo(study, 6, 'Ga alone, then a brief Re into Ga.')
    case 'andolan':
    case 'gamak':
      add(0, sa + 4, 1.8)
      add(3, sa + 4, 3, id)
      return demo(
        study,
        7,
        id === 'andolan'
          ? 'One slow dip and return. Listening sketch only.'
          : 'Three swings back to Ga. Trace silently.',
      )
    case 'murki':
      line([4, 5, 4, 2])
      line([4, 5, 4, 2], 5, 0.25)
      add(6, sa, 1.65)
      return demo(study, 8, 'Ga Ma Ga Re slowly, then a quick turn to Sa.')
    case 'taan': {
      const run = [0, 2, 4, 5, 7, 5, 4, 2]
      line(run)
      add(8, sa, 1.5)
      line(run, 10, 0.5)
      add(14, sa, 1.5)
      return demo(study, 16, 'Sa Re Ga Ma Pa Ma Ga Re Sa · single, then double speed.')
    }
    case 'standard-tuning':
      ;[40, 45, 50, 55, 59, 64].forEach((n, i) => add(i, n, 0.96, 'pluck'))
      return demo('Six open strings', 6, 'Low to high · E2 A2 D3 G3 B3 E4')
    case 'g-major':
    case 'c-major': {
      const shape = id === 'g-major' ? G : C
      shape.forEach((n, i) => add(i, n, 1, 'pluck'))
      chord(6, shape, 1.8)
      return demo(id === 'g-major' ? 'G major' : 'C major', 8, 'Hear each string, then the full chord. Repeat slowly.')
    }
    case 'steady-strum':
    case 'chord-changes':
      chord(0, G, 3.8)
      chord(4, id === 'steady-strum' ? G : C, 3.8)
      return demo(
        id === 'steady-strum' ? 'One strum per bar' : 'G to C',
        8,
        'Count four beats per chord. Change on one.',
      )
    case 'subdivide-the-pulse':
    case 'muted-weak-beats':
      for (let i = 0; i < 4; i++) {
        chord(i, G, 0.42)
        if (id === 'subdivide-the-pulse') chord(i + 0.5, G, 0.35)
        else if (i % 2) add(i + 0.5, 56, 0.08, 'mute')
      }
      return demo(
        'Eighth-note groove',
        4,
        id === 'subdivide-the-pulse' ? 'Count 1 & 2 & 3 & 4 &.' : 'Muted upstrokes on the & of 2 and 4.',
      )
    case 'voice-over-groove':
    case 'play-and-sing': {
      const bars = id === 'play-and-sing' ? 4 : 2
      for (let i = 0; i < bars * 4; i++) {
        if (i % 4 === 0 || bars === 2) chord(i, i >= 4 && i < 8 ? C : G, bars === 2 ? 0.8 : 3)
        if (i < 15) add(i, 55 + melody[i]!, i === 14 ? 1.85 : 0.84)
      }
      return demo('Small Steps · guitar and melody', bars * 4, 'Fixed G accompaniment. Hum above the chord changes.')
    }
    case 'pickup-and-dynamics':
      chord(0, G)
      add(3.5, 57, 0.4)
      chord(4, G)
      add(4, 59)
      add(5, 62)
      add(6, 59)
      return demo('Pickup into G', 8, 'Re on the & of four, then Ga Pa Ga.')
    case 'your-key': {
      const shift = (((sa - 55) % 12) + 12) % 12
      const offset = shift > 5 ? shift - 12 : shift
      for (const [bar, shape] of [G, C, G, G].entries())
        chord(
          bar * 4,
          shape.map((n) => n + offset),
          3,
        )
      line(melody)
      notes[notes.length - 1]!.duration = 1.85
      return demo(
        'Small Steps · together in your key',
        16,
        'Listen for the chord on each first beat. Echo the top line in your octave.',
      )
    }
    case 'match-pitch':
      add(0, sa, 2)
      return demo('Echo Sa', 4, 'Hear Sa for two beats, then hum it back.')
    case 'steady-pulse':
      line([0, 2, 4, 5, 7, 9, 11, 12, 12, 11, 9, 7, 5, 4, 2, 0])
      return demo('Shuddh sargam', 16, 'Listen up and down. Sing only the comfortable notes.')
    case 'slow-alankar':
      line([0, 2, 4, 2, 4, 5, 4, 5, 7, 7, 5, 4, 5, 4, 2, 4, 2, 0])
      return demo('Three-note groups', 18, 'Sa Re Ga · Re Ga Ma · Ga Ma Pa, then descend.')
    case 'learn-a-phrase':
      line(melody)
      notes[14]!.duration = 1.85
      return demo('Small Steps · your Sa', 16, 'Ga Ga Pa Ga · Ma Dha Dha Ma · Pa Ga Re Sa · Ga Re Sa —')
    case 'teentaal-count':
      for (let i = 0; i < 16; i++) add(i, i === 0 ? 84 : i === 8 ? 55 : i % 4 === 0 ? 76 : 65, 0.22, 'mute')
      add(0, sa)
      return demo('Teentaal accents', 16, 'Clap on 1, 5 and 13. Wave on 9. This is a counting aid.')
    case 'alankar-single-double': {
      const ns = [0, 2, 4, 2, 4, 5, 4, 2]
      line(ns)
      line(ns, 8, 0.5)
      return demo('Single and double speed', 12, 'Keep the pulse unchanged when the notes double.')
    }
    case 'steady-tone-and-meend':
      add(0, sa, 2)
      add(3, sa, 2, 'glide')
      return demo('Hold and glide', 6, 'Steady Sa, then a smooth rise to Re.')
    case 'phrase-lands-on-sam':
      add(0, sa + 4)
      add(1, sa + 2)
      add(3, sa + 2)
      add(4, sa, 1.9)
      return demo('Landing on sam', 6, 'Count from 13 · Ga Re rest Re | Sa —')
    default:
      line([0, 2, 0])
      return demo('Return to Sa', 4, 'Sa Re Sa · rest. Listen once and echo.')
  }
}

export const droneOffsets = [-5, 0, 0, -12]
export function clickPitch(index: number, meter: number) {
  const beat = index % meter
  return beat === 0 ? 84 : meter === 16 && beat === 8 ? 55 : meter === 16 && beat % 4 === 0 ? 76 : 67
}

// Schedule against the audio clock. The UI timer never determines note spacing.
export class PracticeAudio {
  private ctx = new AudioContext()
  private master = this.ctx.createGain()
  private timer?: ReturnType<typeof setInterval>
  private closed = false
  constructor(volume: number) {
    this.master.connect(this.ctx.destination)
    this.master.gain.value = volume / 100
  }
  volume(level: number) {
    this.master.gain.setTargetAtTime(level / 100, this.ctx.currentTime, 0.025)
  }
  stop() {
    this.closed = true
    clearInterval(this.timer)
    this.master.disconnect()
    void this.ctx.close().catch(() => {})
  }
  private sound(at: number, midi: number, length: number, type: Sound | 'drone', gain: number) {
    const ctx = this.ctx
    const osc = ctx.createOscillator(),
      envelope = ctx.createGain()
    const hz = noteFrequency(midi)
    osc.frequency.value = hz
    if (type === 'slide') {
      osc.frequency.setValueAtTime(hz, at + length * 0.25)
      osc.frequency.exponentialRampToValueAtTime(noteFrequency(midi + 2), at + length * 0.5)
    }
    if (type === 'legato') {
      osc.frequency.setValueAtTime(noteFrequency(midi + 2), at + length / 3)
      osc.frequency.setValueAtTime(hz, at + (2 * length) / 3)
    }
    if (type === 'vibrato' || type === 'andolan' || type === 'gamak') {
      const curve = Float32Array.from({ length: 257 }, (_, i) => {
        const t = i / 256
        if (type === 'vibrato') return 24 * Math.sin(2 * Math.PI * 5.3 * length * t) * Math.sin(Math.PI * t)
        return type === 'andolan' ? -75 * Math.sin(Math.PI * t) ** 2 : -175 * Math.sin(3 * Math.PI * t) ** 2
      })
      osc.detune.setValueCurveAtTime(curve, at, length)
    }
    if (type === 'glide') {
      osc.frequency.setValueAtTime(hz, at + length * 0.2)
      osc.frequency.exponentialRampToValueAtTime(noteFrequency(midi + 2), at + length * 0.8)
    }
    if (type === 'pluck' || type === 'slide' || type === 'legato' || type === 'drone') {
      const partials =
        type === 'drone' ? [0, 1, 0.64, 0.42, 0.32, 0.19, 0.1, 0.09, 0.06, 0.04] : [0, 1, 0.45, 0.24, 0.13, 0.08]
      osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials)))
    } else if (type === 'mute') osc.type = 'triangle'
    const g = envelope.gain
    g.setValueAtTime(0, at)
    if (type === 'swell') {
      g.linearRampToValueAtTime(gain, at + length / 2)
      g.linearRampToValueAtTime(0.01, at + length * 0.97)
    } else g.linearRampToValueAtTime(gain, at + Math.min(length / 4, type === 'drone' ? 0.06 : 0.009))
    if (
      type === 'voice' ||
      type === 'glide' ||
      type === 'andolan' ||
      type === 'gamak' ||
      type === 'vibrato' ||
      type === 'legato' ||
      type === 'slide'
    )
      g.setValueAtTime(gain, at + length * 0.82)
    if (type === 'drone') g.exponentialRampToValueAtTime(gain * 0.38, at + length * 0.52)
    g.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(envelope).connect(this.master)
    osc.start(at)
    osc.stop(at + length + 0.01)
  }
  async play(
    kind: 'demo' | 'click' | 'drone',
    demo: Demo,
    sa: number,
    bpm: number,
    meter: number,
    echo: boolean,
    display: (beat: number) => void,
    finish: () => void,
  ) {
    await this.ctx.resume()
    if (this.closed) return
    const frame = 60 / bpm
    const origin = this.ctx.currentTime + 0.06
    let cursor = 0,
      last = -1
    const events = [...demo.notes].sort((a, b) => a.beat - b.beat)
    const tick = () => {
      if (this.closed) return
      const time = this.ctx.currentTime - origin
      const step = kind === 'drone' ? 1.12 : frame
      const beat = Math.floor(time / step)
      if (kind === 'demo' && beat >= demo.beats * (echo ? 2 : 1)) {
        finish()
        return
      }
      if (beat >= 0 && beat !== last) {
        display(beat)
        last = beat
      }
      if (kind === 'demo') {
        while (cursor < events.length && events[cursor]!.beat * frame < time + 0.18) {
          const event = events[cursor++]!
          this.sound(
            origin + event.beat * frame,
            event.midi,
            event.duration * frame,
            event.sound,
            event.sound === 'pluck' ? 0.075 : 0.23,
          )
        }
      } else {
        cursor = Math.max(cursor, beat)
        while (cursor * step < time + 0.18) {
          const at = origin + cursor * step
          if (kind === 'click')
            this.sound(at, clickPitch(cursor, meter), 0.072, 'mute', cursor % meter === 0 ? 0.43 : 0.29)
          else this.sound(at, sa + droneOffsets[cursor % 4]!, 5.6, 'drone', 0.14)
          cursor++
        }
      }
    }
    this.timer = setInterval(tick, 40)
    tick()
  }
}
