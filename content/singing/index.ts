import { withStudy } from '../studies'
import { workshops } from './workshops'
import type { Subject } from '../../src/content/types'
import { lessons as firstSong } from './first-song/lessons'
import { lessons as riyaazInLaya } from './riyaaz-in-laya/lessons'
import { lessons as samLab } from './sam-lab/lessons'

const original: Subject = {
  id: 'singing',
  title: 'Hindustani Singing',
  summary: 'Develop Sa, voice control, falsetto and vibrato, then explore Teentaal, gamak and taan.',
  order: 2,
  courses: [
    {
      id: 'first-song',
      title: 'Hindustani vocal foundations',
      summary: 'Match a comfortable Sa, sing steady swaras, and practice a slow alankar and a short phrase.',
      level: 'beginner',
      order: 1,
      lessons: firstSong,
    },
    {
      id: 'riyaaz-in-laya',
      title: 'Riyaaz in laya',
      summary: 'Keep Teentaal, vary alankar note density, and distinguish a held swara from meend.',
      level: 'intermediate',
      order: 2,
      lessons: riyaazInLaya,
    },
    {
      id: 'sam-lab',
      title: 'Sam and phrasing lab',
      summary: 'Use breath, timing and optional meend to land an original phrase on sam.',
      level: 'advanced',
      order: 3,
      lessons: samLab,
    },
    ...workshops,
  ],
}

export const singing: Subject = {
  ...original,
  courses: original.courses.map((course) => withStudy(original.id, course)),
}
