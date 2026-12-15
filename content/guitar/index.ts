import type { Subject } from '../../src/content/types'
import { lesson as cMajor } from './open-chords/c-major'
import { lesson as gMajor } from './open-chords/g-major'
import { lesson as standardTuning } from './open-chords/standard-tuning'

export const guitar: Subject = {
  id: 'guitar',
  title: 'Guitar',
  summary: 'Open chords, tuning and the first steps on the fretboard.',
  order: 1,
  courses: [
    {
      id: 'open-chords',
      title: 'Open chords',
      summary: 'The first chords every player learns, and the notes inside them.',
      level: 'beginner',
      order: 1,
      lessons: [cMajor, gMajor, standardTuning],
    },
  ],
}
