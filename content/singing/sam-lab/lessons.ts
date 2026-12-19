import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'singing/sam-lab/phrase-lands-on-sam',
    title: 'Riyaaz lab: land a phrase on sam (सम)',
    summary: 'Keep a full Teentaal cycle while shaping a short original phrase.',
    minutes: 8,
    body: 'Use a comfortable Sa and slow Teentaal. This is an original landing drill, not a raga or a bandish. Count or gesture the full cycle. Start the phrase late in the cycle, then let its final Sa align with the **sam of the next cycle**.\n\n```\nBeat     13 | 14 | 15   | 16 | next 1   | 2\nVoice    Ga | Re | rest | Re | Sa       | hold\n```\n\n## Ten-minute lab\n\n- **2 min:** Count only, with gestures on 1, 5, 9 and 13. Find the next sam without looking at the labels.\n- **3 min:** Speak the phrase with the exact rest on 15. Breathe if comfortable on the rest; do not steal a beat.\n- **3 min:** Sing the phrase. Compare two takes: clear separate Re to Sa, then an optional gentle glide from Re toward Sa which reaches Sa right on beat 1. Use a nearby, comfortable pitch only.\n- **2 min:** Try three cycles. Aim for two clear sam landings while the pulse continues. Note whether the breath, the glide or the count needs work. Next time, improve that one variable first.\n\nIf the glide delays sam, return to separate notes. Fast ornamentation is not the goal.',
    sources: [
      {
        title: 'Darbar masterclass: Teentaal, matra, and sam, pp. 7–11',
        url: 'https://darbar.org/wp-content/uploads/2026/10/Indian-Music-Appreciation-Course_DF2026.pdf#page=11',
      },
      {
        title: 'Darbar: Glossary of Indian music terms',
        url: 'https://darbar.org/glossary-of-indian-music-terms/',
      },
      {
        title: 'Berklee: Isolate difficult notes and plan breaths',
        url: 'https://college.berklee.edu/eliminating-vocal-mistakes',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'landing',
        prompt: 'Which beat is the target for the final Sa?',
        kind: 'choice',
        options: ['Beat 16 in the current cycle', 'Beat 1 of the next cycle', 'Beat 9 in the current cycle'],
        answer: 'Beat 1 of the next cycle',
        explain: 'The phrase is designed to resolve on the next sam.',
      },
      {
        id: 'rest',
        prompt: 'What happens during beat 15?',
        kind: 'choice',
        options: ['The voice rests but the count continues', 'The cycle stops', 'Sa must already start'],
        answer: 'The voice rests but the count continues',
        explain: 'A rest gives space without changing the cycle length.',
      },
      {
        id: 'late-meend',
        prompt: 'If the glide delays your landing, what is the next step?',
        kind: 'choice',
        options: [
          'Force the glide by singing louder',
          'Stop counting for the glide',
          'Return to separate notes and keep the pulse',
        ],
        answer: 'Return to separate notes and keep the pulse',
        explain: 'A clear arrival matters more than adding an ornament here.',
      },
    ],
  },
]
