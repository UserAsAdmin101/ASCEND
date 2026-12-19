import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'singing/riyaaz-in-laya/teentaal-count',
    title: 'Count Teentaal and return to sam (तीनताल)',
    summary: 'Keep track of the 16-beat cycle before singing into it.',
    minutes: 6,
    body: '**Teentaal** uses 16 beats (matras), in four parts of four. Start with a clap on **1 (sam)**, clap on **5**, wave on **9 (khali)**, clap on **13**, then return to sam. **Khali does not mean you skip the beats**. Count across all four sections.\n\n```\n1  2  3  4  | 5  6  7  8  | 9  10 11 12 | 13 14 15 16\nclap        | clap        | wave        | clap\n```\n\n## पहले ताल, फिर स्वर\n\n- Count and gesture through three cycles at an easy speed, around 50–60 BPM.\n- With a drone, sing one short Sa only on the first beat of each cycle. Count the other 15 beats silently or out loud.\n- Move on when you can land on sam three times in a row without restarting the count. Drop back to the claps if you lose your place.',
    sources: [
      {
        title: 'Darbar masterclass: Teentaal, matra, and sam, pp. 7–11',
        url: 'https://darbar.org/wp-content/uploads/2026/10/Indian-Music-Appreciation-Course_DF2026.pdf#page=11',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'cycle',
        prompt: 'How many beats make one Teentaal cycle?',
        kind: 'choice',
        options: ['Four', 'Sixteen', 'Twelve'],
        answer: 'Sixteen',
        explain: 'The four sections each contain four beats.',
      },
      {
        id: 'khali',
        prompt: 'What do you do on beat 9 in this exercise?',
        kind: 'choice',
        options: ['Count it, but mark it with a wave', 'Skip the beat', 'Restart the count at sam'],
        answer: 'Count it, but mark it with a wave',
        explain: 'Khali is marked differently but is still part of the cycle.',
      },
      {
        id: 'sam',
        prompt: 'What is sam in this exercise?',
        kind: 'choice',
        options: ['Beat 5', 'Beat 16', 'Beat 1'],
        answer: 'Beat 1',
        explain: 'Sam marks the first beat of the cycle and your recurring point of arrival.',
      },
    ],
  },
  {
    id: 'singing/riyaaz-in-laya/alankar-single-double',
    title: 'Alankar in one and two notes per beat',
    summary: 'Sing faster note groupings without making the underlying beat faster.',
    minutes: 7,
    body: 'Set a comfortable Sa and use a gentle part of your range. Start at the same slow tempo that you used for counting. Begin with one swara per beat. On the next repetition, sing two equal swaras inside every beat; your taps stay the same.\n\n```\nOne per beat:   Sa | Re | Ga | Re | Ga | Ma | Ga | Re\nTwo per beat:   Sa-Re | Ga-Re | Ga-Ma | Ga-Re\n```\n\n- Do the spoken version first. Keep the syllables evenly spaced; avoid bunching the second note toward the next beat.\n- Sing the pattern softly. Use the next silent beats to breathe, or break after a short group without stopping the overall count.\n- Try one 16-beat cycle with a short phrase at the start and an intentional rest afterward. Aim for two clean repetitions before going faster. If a note becomes fuzzy, slow down or return to one per beat.',
    sources: [
      {
        title: 'Darbar masterclass: Teentaal, matra, and sam, pp. 7–11',
        url: 'https://darbar.org/wp-content/uploads/2026/10/Indian-Music-Appreciation-Course_DF2026.pdf#page=11',
      },
      {
        title: 'Berklee: Improving vocal pitch accuracy',
        url: 'https://www.berklee.edu/news/woodshed-improving-vocal-pitch-accuracy',
      },
      {
        title: 'Berklee: Isolate difficult notes and plan breaths',
        url: 'https://college.berklee.edu/eliminating-vocal-mistakes',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'same-speed',
        prompt: 'What stays unchanged when you switch to two notes per beat?',
        kind: 'choice',
        options: [
          'The speed of the beat',
          'The number of notes that fit into each beat',
          'The duration of each sung note',
        ],
        answer: 'The speed of the beat',
        explain: 'You change the subdivision, not the underlying tempo.',
      },
      {
        id: 'timing',
        prompt: 'How do you place the two notes inside a beat?',
        kind: 'choice',
        options: [
          'Sing both before the beat begins',
          'Space them evenly',
          'Sing the second one on the following click',
        ],
        answer: 'Space them evenly',
        explain: 'The first note starts on the beat; the second starts halfway through.',
      },
      {
        id: 'breath',
        prompt: 'What should happen to the count while you breathe on a rest?',
        kind: 'choice',
        options: ['Stop it until the next phrase', 'Double it', 'Keep it going'],
        answer: 'Keep it going',
        explain: 'A breathing rest belongs inside the cycle; it does not reset time.',
      },
    ],
  },
  {
    id: 'singing/riyaaz-in-laya/steady-tone-and-meend',
    title: 'Steady swara and intentional meend (मींड)',
    summary: 'Hear the difference between holding a note and gently moving between two.',
    minutes: 6,
    body: "A **meend** is a deliberate glide between notes. For this drill, isolate two nearby swaras, Sa and Re, in an easy part of your range. A wavering held note and a chosen glide are different tasks: one practices a stable center, the other practices a path between centers. Do not try to imitate a raga ornament from this drill alone.\n\n- Listen to Sa. Hum Sa for two easy beats, rest, and release without trailing upward.\n- Hear Re, then return to Sa. Start on Sa, glide gently toward Re, and settle briefly on Re. Keep the effort light; do not reach for extra range.\n- Alternate the two versions for three short pairs. Check a held note's center with a tuner if useful, then listen instead of trying to keep its display still during the glide. It also cannot judge tone quality or gamak.\n\n**Move on when:** you can hear the contrast and reach Re without overshooting in two of three tries. Stop and rest if the exercise feels strained.",
    sources: [
      {
        title: 'Darbar: Glossary of Indian music terms',
        url: 'https://darbar.org/glossary-of-indian-music-terms/',
      },
      {
        title: 'Berklee: Improving vocal pitch accuracy',
        url: 'https://www.berklee.edu/news/woodshed-improving-vocal-pitch-accuracy',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'glide',
        prompt: 'Which action describes the meend version?',
        kind: 'choice',
        options: ['Hold Sa and never move', 'Slide from Sa toward Re and settle', 'Clap every beat'],
        answer: 'Slide from Sa toward Re and settle',
        explain: 'The planned movement between notes is the point of the exercise.',
      },
      {
        id: 'held',
        prompt: 'What is the aim of the held-Sa version?',
        kind: 'choice',
        options: ['A steady pitch center', 'The greatest volume possible', 'A faster slide'],
        answer: 'A steady pitch center',
        explain: 'This version lets you listen to one note before practicing a glide.',
      },
      {
        id: 'meter',
        prompt: 'When is a tuner useful in this drill?',
        kind: 'choice',
        options: [
          'To reward the quality of gamak',
          'To grade every point of a glide',
          'To compare the center of a held note',
        ],
        answer: 'To compare the center of a held note',
        explain: 'The tuner is a pitch reference, not a measure of expression.',
      },
    ],
  },
]
