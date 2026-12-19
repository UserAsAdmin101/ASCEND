import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'guitar/performance-lab/pickup-and-dynamics',
    title: 'Performance lab: pickup and dynamics',
    summary: 'Enter before beat 1 over a stable groove and change volume without speeding up.',
    minutes: 8,
    body: 'Use a single pulse at a comfortable tempo, about 60 BPM to start. Keep G–C–G–G cycling. In this variation, use a soft sung **Re** pickup on the **& of 4** before the next G bar. Land on **Ga** on beat 1 of the new loop. For the opening bar only, sing **Ga, Pa, Ga** on beats 1, 2 and 3 and use beat 4 to reset; do not speed up to squeeze the pickup in.\n\n## Ten-minute lab\n\n- **2 min:** Strum one pass with clear chord arrivals and no voice.\n- **3 min:** Speak just the pickup and landing while strumming. Keep the pickup before the downbeat.\n- **3 min:** Sing the same two notes over the groove. Make alternate loops softer without changing tempo.\n- **2 min:** Do four loops. Note how many pickups and chord arrivals landed correctly. Aim for three of four twice before adding fuller strumming. An optional outside-app recording can help you compare the soft and normal passes.\n\nIf the pickup pushes the guitar ahead, return to counted air strokes and add only one sounded stroke per bar.',
    sources: [
      {
        title: 'JustinGuitar: Timing the downstroke and upstroke',
        url: 'https://www.justinguitar.com/guitar-lessons/why-is-strumming-so-hard-aw-001',
      },
      {
        title: 'JustinGuitar: Singing and playing at the same time',
        url: 'https://www.justinguitar.com/guitar-lessons/singing-playing-at-the-same-time-bg-2003',
      },
      {
        title: 'JustinGuitar: Exploring strumming and dynamics',
        url: 'https://www.justinguitar.com/guitar-lessons/exploring-strumming-b1-503',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'pickup',
        prompt: 'Where is the pickup in this lab?',
        kind: 'choice',
        options: ['Beat 1 of the new bar', 'The & of 4 before the new bar', 'Beat 3 after the chord changes'],
        answer: 'The & of 4 before the new bar',
        explain: 'A pickup leads into the next first beat.',
      },
      {
        id: 'dynamic',
        prompt: 'What stays the same when you play softer?',
        kind: 'choice',
        options: [
          'The pulse and target tempo',
          'The number of sung syllables per second must double',
          'The strum must stop',
        ],
        answer: 'The pulse and target tempo',
        explain: 'Dynamics describes volume, not tempo.',
      },
      {
        id: 'success',
        prompt: 'When should you make the pattern fuller?',
        kind: 'choice',
        options: [
          'After the first correct pickup',
          'As soon as you hear an error',
          'After two passes with at least three clean loops out of four',
        ],
        answer: 'After two passes with at least three clean loops out of four',
        explain: 'Repeatability shows the coordination is stable enough to add complexity.',
      },
    ],
  },
]
