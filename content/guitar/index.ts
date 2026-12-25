import { withStudy } from '../studies'
import { workshops } from './workshops'
import type { Subject } from '../../src/content/types'
import { lessons as firstSong } from './first-song/lessons'
import { lessons as rhythmAndCoordination } from './rhythm-and-coordination/lessons'
import { lessons as performanceLab } from './performance-lab/lessons'
import { lesson as cMajor } from './open-chords/c-major'
import { lesson as gMajor } from './open-chords/g-major'
import { lesson as standardTuning } from './open-chords/standard-tuning'

const original: Subject = {
  id: 'guitar',
  title: 'Guitar',
  summary: 'Play open chords, barre F, fingerpick and build a first solo alongside your singing.',
  order: 1,
  courses: [
    {
      id: 'open-chords',
      title: 'Open chords',
      summary: 'The first chords every player learns, and the notes inside them.',
      level: 'beginner',
      order: 1,
      lessons: [standardTuning, cMajor, gMajor],
    },
    {
      id: 'first-song',
      title: 'Play your first song',
      summary: 'Keep time, switch between G and C, and sing an original four-bar melody.',
      level: 'beginner',
      order: 2,
      lessons: firstSong,
    },
    {
      id: 'rhythm-and-coordination',
      title: 'Rhythm and singing coordination',
      summary: 'Subdivide the beat, mute offbeats, and keep the guitar steady as you sing.',
      level: 'intermediate',
      order: 3,
      lessons: rhythmAndCoordination,
    },
    {
      id: 'performance-lab',
      title: 'Performance lab',
      summary: 'Give a vocal pickup a clear landing and vary dynamics without losing time.',
      level: 'advanced',
      order: 4,
      lessons: performanceLab,
    },
    ...workshops,
  ],
}

export const guitar: Subject = {
  ...original,
  courses: original.courses.map((course) => withStudy(original.id, course)),
}
