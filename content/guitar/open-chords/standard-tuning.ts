import type { Lesson } from '../../../src/content/types'

export const lesson: Lesson = {
  id: 'guitar/open-chords/standard-tuning',
  title: 'Standard tuning and frets',
  summary: 'Learn the six open string notes and what a fret does.',
  minutes: 3,
  body: `A guitar has six strings. In **standard tuning** their notes are E, A, D, G, B and E, from the thickest string to the thinnest.

- String 1 is the thinnest, the high E.
- String 6 is the thickest, the low E.
- Strings are numbered from 1 to 6, thinnest to thickest.

Each **fret** raises the pitch of a string by one semitone. Two frets make a whole tone. The 12th fret raises the string by one octave, so the note at the 12th fret has the same name as the open string.

## Before the first chord

Use a guitar tuner set to standard tuning. Pluck one string at a time and mute its neighbours. Check that the displayed note matches the intended string before making a small adjustment. Start with the thickest string and work across. Repeat the pass once. If the note is far away or you are unsure which peg moves it, ask for help before tightening further.

## A way to remember the tuning

The notes E A D G B E fit the sentence "Eddie Ate Dynamite, Good Bye Eddie".`,
  sources: [{ title: 'Guitar tunings (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Guitar_tunings' }],
  checkedOn: '2026-12-15',
  checks: [
    {
      id: 'q1',
      prompt: 'Which string is the thickest?',
      kind: 'choice',
      options: ['String 1', 'String 3', 'String 6'],
      answer: 'String 6',
      explain: 'String 6 is the low E, the thickest string.',
    },
    {
      id: 'q2',
      prompt: 'Write the open string notes from the thickest string to the thinnest.',
      kind: 'text',
      answer: 'E A D G B E',
      accept: ['EADGBE', 'E, A, D, G, B, E', 'E, A, D, G, B and E'],
      explain: 'Standard tuning is E A D G B E, low to high.',
    },
    {
      id: 'q3',
      prompt: 'How many frets up is one octave?',
      kind: 'choice',
      options: ['5 frets', '7 frets', '12 frets'],
      answer: '12 frets',
      explain: 'Twelve semitones make an octave, so the 12th fret is one octave above the open string.',
    },
  ],
}
