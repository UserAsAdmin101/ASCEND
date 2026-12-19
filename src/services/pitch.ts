export const SWARAS = [
  { label: 'Sa', semitones: 0 },
  { label: 'Re', semitones: 2 },
  { label: 'Ga', semitones: 4 },
  { label: 'Ma', semitones: 5 },
  { label: 'Pa', semitones: 7 },
  { label: 'Dha', semitones: 9 },
  { label: 'Ni', semitones: 11 },
  { label: 'Upper Sa', semitones: 12 },
] as const

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const
export const SA_OPTIONS = Array.from({ length: 36 }, (_, i) => i + 36)

export function noteName(midi: number): string {
  return (NOTE_NAMES[midi % 12] ?? '') + (Math.floor(midi / 12) - 1)
}

export function noteFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function pitchCue(frequency: number, target: number) {
  if (!Number.isFinite(frequency) || !Number.isFinite(target) || frequency <= 0 || target <= 0) return null
  const cents = Math.round(1200 * Math.log2(frequency / target))
  const label = cents < -25 ? 'Too low' : cents > 25 ? 'Too high' : 'In tune'
  return { cents, label }
}

/** Monophonic, YIN-style period estimator. Silence and unclear frames return null. */
export function createPitchDetector(sampleRate: number, frameSize: number) {
  const minLag = Math.max(2, Math.floor(sampleRate / 1050))
  const maxLag = Math.min(Math.ceil(sampleRate / 62), Math.floor(frameSize / 2) - 1)
  const windowSize = Math.min(2048, frameSize - maxLag)
  const difference = new Float64Array(Math.max(0, maxLag + 1))
  return (samples: Float32Array): number | null => {
    if (samples.length !== frameSize || maxLag <= minLag || windowSize < 256) return null
    let mean = 0
    let square = 0
    for (let i = 0; i < windowSize; i += 2) {
      const x = samples[i]!
      mean += x
      square += x * x
    }
    const count = Math.ceil(windowSize / 2)
    if (square / count - (mean / count) ** 2 < 0.000016) return null

    const threshold = 0.17
    let accumulated = 0
    let lag = 0
    // Fixed window for all lag comparisons prevents a shrinking-window bias.
    for (let tau = 1; tau <= maxLag; tau++) {
      let energy = 0
      for (let i = 0; i < windowSize; i += 2) {
        const j = samples[i]! - samples[i + tau]!
        energy += j * j
      }
      accumulated += energy
      difference[tau] = accumulated ? (energy * tau) / accumulated : 1
      // Stop at the first credible local minimum to avoid octave/subharmonic jumps.
      if (tau > minLag + 1 && difference[tau - 1]! < threshold && difference[tau]! >= difference[tau - 1]!) {
        lag = tau - 1
        break
      }
    }
    if (!lag) return null
    const left = difference[lag - 1]!
    const middle = difference[lag]!
    const right = difference[lag + 1]!
    const curvature = left + right - 2 * middle
    const offset = curvature > 0 ? Math.max(-0.5, Math.min(0.5, (left - right) / (2 * curvature))) : 0
    return sampleRate / (lag + offset)
  }
}

// Sampled at 100 ms. Require a continuous hold and reject octave jumps,
// background silence and drifting notes before proposing a keyboard reference.
export const HOLD_FRAMES = 15
export function tonicHold(frames: number[], hz: number | null, target?: number) {
  if (
    hz === null ||
    !Number.isFinite(hz) ||
    hz <= 0 ||
    (target !== undefined && Math.abs(1200 * Math.log2(hz / noteFrequency(target))) > 25)
  ) {
    frames.length = 0
    return null
  }
  frames.push(69 + 12 * Math.log2(hz / 440))
  if (frames.length > HOLD_FRAMES) frames.shift()
  while (Math.max(...frames) - Math.min(...frames) > 0.65) frames.shift()
  if (frames.length < HOLD_FRAMES) return null
  const midi = Math.round([...frames].sort((a, b) => a - b)[Math.floor(HOLD_FRAMES / 2)]!)
  return target !== undefined || SA_OPTIONS.includes(midi) ? midi : null
}

// Small Steps uses I–IV–I–I. Keep the familiar G and C shapes within
// five capo frets; otherwise give the sounding chord names directly.
export function songKey(sa: number) {
  const fret = ((sa % 12) - 7 + 12) % 12
  const chord = (midi: number) => NOTE_NAMES[midi % 12]
  const chords = [sa, sa + 5, sa, sa].map(chord).join('–')
  const instruction =
    fret === 0
      ? 'Use the original G and C shapes without a capo.'
      : fret <= 5
        ? 'Put a capo on fret ' + fret + ' and play the G and C shapes.'
        : 'Play the sounding chords below, or sing without guitar while you learn them.'
  return { chords, instruction, firstBar: [4, 4, 7, 4].map((n) => noteName(sa + n)).join(' · ') }
}
