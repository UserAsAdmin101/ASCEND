import { describe, expect, it } from 'vitest'
import { createPitchDetector, noteFrequency, noteName, pitchCue, SWARAS } from '../../src/services/pitch'

const rate = 48000
const length = 4096
const sine = (frequency: number) =>
  Float32Array.from({ length }, (_, i) => {
    const phase = (2 * Math.PI * frequency * i) / rate
    return 0.3 * Math.sin(phase) + 0.12 * Math.sin(phase * 2) + 0.05 * Math.sin(phase * 3)
  })

describe('Pitch Coach', () => {
  const detect = createPitchDetector(rate, length)

  it.each([82.41, 261.63, 440, 659.25, 987.77])('finds a voiced frame at %d Hz within 0.5 Hz', (hz) => {
    const found = detect(sine(hz))
    expect(found).not.toBeNull()
    expect(Math.abs((found ?? 0) - hz)).toBeLessThan(0.5)
  })

  it('does not report silence, a constant DC offset, a very quiet signal or deterministic noise', () => {
    let seed = 221
    const noise = Float32Array.from({ length }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0
      return (seed / 4294967296 - 0.5) * 0.4
    })
    expect(detect(new Float32Array(length))).toBeNull()
    expect(detect(new Float32Array(length).fill(0.1))).toBeNull()
    expect(detect(sine(440).map((x) => x * 0.001))).toBeNull()
    expect(detect(noise)).toBeNull()
  })

  it('maps Sa and its upper octave, and reports direction against a chosen target', () => {
    expect(noteName(60)).toBe('C4')
    expect(noteFrequency(60 + SWARAS[7].semitones)).toBeCloseTo(2 * noteFrequency(60))
    expect(pitchCue(440, 440)).toEqual({ cents: 0, label: 'In tune' })
    expect(pitchCue(427, 440)?.label).toBe('Too low')
    expect(pitchCue(453, 440)?.label).toBe('Too high')
  })
})

import { songKey, tonicHold, HOLD_FRAMES } from '../../src/services/pitch'
it('requires a sustained note and rejects silence, octave errors and drift', () => {
  const frames: number[] = []
  for (let i = 0; i < 40; i++) expect(tonicHold(frames, i % 2 ? 220 : 440)).toBeNull()
  expect(tonicHold(frames, null)).toBeNull()
  for (let i = 0; i < 40; i++) expect(tonicHold(frames, 440, 57)).toBeNull()
  for (let i = 1; i < HOLD_FRAMES; i++) expect(tonicHold(frames, 220)).toBeNull()
  expect(tonicHold(frames, 220)).toBe(57)
})

it('transposes the shared guitar and singing exercise with the tonic', () => {
  expect(songKey(57)).toMatchObject({ chords: 'A–D–A–A', firstBar: 'C♯4 · C♯4 · E4 · C♯4' })
  expect(songKey(57).instruction).toContain('fret 2')
  expect(songKey(55).instruction).toContain('without a capo')
  expect(songKey(50).chords).toBe('D–G–D–D')
})
