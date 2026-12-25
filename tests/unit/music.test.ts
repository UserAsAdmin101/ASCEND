import { expect, it } from 'vitest'
import { loadSubject } from '../../src/content'
import { clickPitch, demonstration, droneOffsets } from '../../src/services/music'
it('covers every current lesson and keeps the guitar in standard tuning', async () => {
  for (const subject of ['guitar', 'singing']) {
    const data = await loadSubject(subject)
    for (const lesson of data!.courses.flatMap((c) => c.lessons)) {
      const id = lesson.id.split('/').at(-1)!
      const piece = demonstration(id, 57)
      expect(piece.title, id).not.toBe('Return to Sa')
      expect(piece.notes.length).toBeGreaterThan(0)
      expect(piece.notes.every((n) => n.beat >= 0 && n.beat + n.duration <= piece.beats)).toBe(true)
      if (subject === 'guitar') expect(demonstration(id, 60)).toEqual(piece)
    }
  }
  expect(demonstration('learn-a-phrase', 57).notes[0]?.midi).toBe(61)
  expect(demonstration('your-key', 57).notes[0]?.midi).toBe(45)
  expect(droneOffsets.map((n) => 57 + n)).toEqual([52, 57, 57, 45])
  expect([0, 4, 8, 12, 16].map((i) => clickPitch(i, 16))).toEqual([84, 76, 55, 76, 84])
})

it('preserves all 52 lesson identities and distinguishes the F voicings', async () => {
  const subjects = await Promise.all(['guitar', 'singing'].map(loadSubject))
  const slugs = subjects.flatMap((s) => s!.courses.flatMap((c) => c.lessons.map((l) => l.id.split('/')[2])))
  expect(new Set(slugs).size).toBe(52)
  expect(slugs).toHaveLength(52)
  expect(
    demonstration('full-f', 60)
      .notes.slice(0, 6)
      .map((n) => n.midi),
  ).toEqual([41, 48, 53, 57, 60, 65])
  expect(
    demonstration('f-major-seven', 60)
      .notes.slice(0, 4)
      .map((n) => n.midi),
  ).toEqual([53, 57, 60, 64])
  for (const sound of ['gamak', 'vibrato', 'andolan']) expect(demonstration(sound, 57).notes[1]?.sound).toBe(sound)
})
