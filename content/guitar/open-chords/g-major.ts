import type { Lesson } from '../../../src/content/types'

export const lesson: Lesson = {
  id: 'guitar/open-chords/g-major',
  title: 'The G major chord',
  summary: 'Fret strings 6, 5 and 1 with three fingers and let all six strings ring.',
  minutes: 4,
  body: `An open **G major chord** uses all six strings. In standard tuning the notes from low to high are G, B, D, G, B and G.

A common fingering:

- middle finger on the 6th string, 3rd fret (G)
- index finger on the 5th string, 2nd fret (B)
- ring finger on the 1st string, 3rd fret (G)

The 4th, 3rd and 2nd strings stay open and give D, G and B. G major is built from the root G, the third B and the fifth D.

## One-minute sound check

Read **3 2 0 0 0 3** from string 6 to string 1. Zero means open. Pick each string slowly. If an open string sounds dull, check whether a nearby finger touches it. Lift your hand, rebuild the chord and listen again. Aim for two clear passes before adding a beat.`,
  sources: [
    { title: 'Major chord (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Major_chord' },
    { title: 'Guitar tunings (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Guitar_tunings' },
  ],
  checkedOn: '2026-12-15',
  checks: [
    {
      id: 'q1',
      prompt: 'Which strings do you play in an open G major chord?',
      kind: 'choice',
      options: ['Strings 6 to 1', 'Strings 5 to 1', 'Strings 4 to 1'],
      answer: 'Strings 6 to 1',
      explain: 'All six strings sound in an open G chord.',
    },
    {
      id: 'q2',
      prompt: 'Which note sounds on the 6th string at the 3rd fret?',
      kind: 'text',
      answer: 'G',
      accept: ['G note', 'The note G'],
      explain: 'Standard tuning puts E on the open 6th string. Three frets up gives G.',
    },
    {
      id: 'q3',
      prompt: 'Which open string gives the D note in this chord?',
      kind: 'choice',
      options: ['String 4, the D string', 'String 3, the G string', 'String 2, the B string'],
      answer: 'String 4, the D string',
      explain: 'The 4th string is tuned to D and stays open.',
    },
  ],
}
