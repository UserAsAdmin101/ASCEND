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
