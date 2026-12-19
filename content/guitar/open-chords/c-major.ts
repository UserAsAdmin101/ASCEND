import type { Lesson } from '../../../src/content/types'

export const lesson: Lesson = {
  id: 'guitar/open-chords/c-major',
  title: 'The C major chord',
  summary: 'Put three fingers on the first three frets and play five strings.',
  minutes: 4,
  body: `A **major chord** is three notes played together: the root, the third and the fifth. For C major these notes are C, E and G.

In an open C major chord the strings ring without a barre. Put:

- your ring finger on the 5th string, 3rd fret (a C note)
- your middle finger on the 4th string, 2nd fret (an E note)
- your index finger on the 2nd string, 1st fret (another C note)

Play strings 5 to 1. Leave string 6 out, or mute it with the side of your finger. From low to high you hear C, E, G, C and E.

## One-minute sound check

Read **x 3 2 0 1 0** from string 6 to string 1. Skip x and play the zeros open. Pick each string separately. If the high E is muted, check the finger on string 2. Rebuild the chord twice, then try one slow change to G.

## Where the chord comes from

The C major scale is C D E F G A B. Its first, third and fifth notes make the chord.`,
  sources: [
    { title: 'Major chord (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Major_chord' },
    { title: 'Guitar tunings (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Guitar_tunings' },
  ],
  checkedOn: '2026-12-15',
  checks: [
    {
      id: 'q1',
      prompt: 'Which string do you leave out of an open C major chord?',
      kind: 'choice',
      options: ['String 6, the low E', 'String 5, the A', 'String 1, the high E'],
      answer: 'String 6, the low E',
      explain: 'The lowest note of the chord is C on string 5, so string 6 stays out.',
    },
    {
      id: 'q2',
      prompt: 'Name the three notes of a C major chord, from low to high.',
      kind: 'text',
      answer: 'C E G',
      accept: ['C, E, G', 'C, E and G', 'C E and G'],
      explain: 'A major chord is the root, the third and the fifth: C, E and G.',
    },
    {
      id: 'q3',
      prompt: 'Which fret holds your ring finger in an open C major chord?',
      kind: 'choice',
      options: ['1st fret', '2nd fret', '3rd fret'],
      answer: '3rd fret',
      explain: 'The ring finger presses the 5th string at the 3rd fret to sound C.',
    },
  ],
}
