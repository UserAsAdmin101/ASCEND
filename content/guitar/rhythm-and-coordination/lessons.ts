import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'guitar/rhythm-and-coordination/subdivide-the-pulse',
    title: 'Count eighth notes without rushing',
    summary: 'Keep one pulse while your hand makes two evenly spaced movements per beat.',
    minutes: 5,
    body: 'Put the metronome at 54–60 BPM. Tap your foot on each click. Say **1 & 2 & 3 & 4 &**, fitting each ampersand halfway between clicks. Make a downstroke on the number and an upstroke on the **&**. The click stays the same speed.\n\n```\nCount  1 & 2 & 3 & 4 &\nHand   D U D U D U D U\n```\n\n- First use muted strings for two minutes: touch the strings lightly without pressing them onto the fretboard.\n- Then fret open G. Keep the upstrokes gentle and the foot taps steady for four bars.\n- Move 4 BPM higher only after two four-bar loops without a late **&** or a missed beat. If that breaks the pulse, return to the last clean tempo.',
    sources: [
      {
        title: 'JustinGuitar: Timing the downstroke and upstroke',
        url: 'https://www.justinguitar.com/guitar-lessons/why-is-strumming-so-hard-aw-001',
      },
      {
        title: 'JustinGuitar: Muting strings deliberately',
        url: 'https://www.justinguitar.com/guitar-lessons/muting-strings-deliberately-b2-804',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'click',
        prompt: 'What does your foot follow? ',
        kind: 'choice',
        options: ['Every hand movement', 'Each numbered beat', 'Only the upstrokes'],
        answer: 'Each numbered beat',
        explain: 'The foot represents the quarter-note beat while the hand subdivides it.',
      },
      {
        id: 'and',
        prompt: 'Where does the & belong?',
        kind: 'choice',
        options: ['Halfway between numbered beats', 'Immediately on the next click', 'A whole beat after the click'],
        answer: 'Halfway between numbered beats',
        explain: 'Two equally spaced motions fit within one beat.',
      },
      {
        id: 'raise',
        prompt: 'When should you raise the tempo?',
        kind: 'choice',
        options: [
          'After a clean first strum',
          'Only when playing as loudly as possible',
          'After two clean four-bar loops',
        ],
        answer: 'After two clean four-bar loops',
        explain: 'A repeatable result is a better sign than one fast pass.',
      },
    ],
  },
  {
    id: 'guitar/rhythm-and-coordination/muted-weak-beats',
    title: 'Mute the weak strokes, keep the groove',
    summary: 'Control the sound of offbeats while landing clean G/C changes on beat 1.',
    minutes: 6,
    body: 'Not every hand motion needs a ringing chord. **D** means a sounded downstroke, **x** means a soft muted upstroke, and a dot means an air stroke. Keep the hand moving through all eight slots, including the silent ones. This is one practice pattern, not a general rule that offbeats must be quiet.\n\n```\nCount  1 & 2 & 3 & 4 &\nSound  D . D x D . D x\n```\n\n- Try the pattern on muted strings first. For the **x**, use a light contact that stops the strings ringing; do not squeeze the fretboard.\n- Add one bar of G and one bar of C. Release toward the next shape after beat 4 as needed, but do not skip the upward motion.\n- Pass when six out of eight changes land on beat 1 without adding a gap. If not, keep only the mute after beat 4 and rebuild the other one.',
    sources: [
      {
        title: 'JustinGuitar: Timing the downstroke and upstroke',
        url: 'https://www.justinguitar.com/guitar-lessons/why-is-strumming-so-hard-aw-001',
      },
      {
        title: 'JustinGuitar: Muting strings deliberately',
        url: 'https://www.justinguitar.com/guitar-lessons/muting-strings-deliberately-b2-804',
      },
      {
        title: 'JustinGuitar: Exploring strumming and dynamics',
        url: 'https://www.justinguitar.com/guitar-lessons/exploring-strumming-b1-503',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'dot',
        prompt: 'What does a dot mean in this pattern?',
        kind: 'choice',
        options: [
          'Keep the hand moving but miss the strings',
          'Pause your hand until the next beat',
          'Add a hard downstroke',
        ],
        answer: 'Keep the hand moving but miss the strings',
        explain: 'An air stroke keeps motion even without adding sound.',
      },
      {
        id: 'muted-stroke',
        prompt: 'What should the x sound like?',
        kind: 'choice',
        options: ['A sustained chord', 'A quiet percussive contact', 'A loud ringing bass note'],
        answer: 'A quiet percussive contact',
        explain: 'Light muting stops the note ringing without replacing the offbeat with a pause.',
      },
      {
        id: 'arrive',
        prompt: 'Where should the next chord be clear?',
        kind: 'choice',
        options: ['On beat 3 of the old bar', 'On the & of beat 2', 'On beat 1 of the new bar'],
        answer: 'On beat 1 of the new bar',
        explain: 'Preserve the transition into the next bar rather than letting the pulse pause.',
      },
    ],
  },
  {
    id: 'guitar/rhythm-and-coordination/voice-over-groove',
    title: 'Sing against a steady guitar pattern',
    summary: 'Keep the rhythm unchanged when the vocal part enters or pauses.',
    minutes: 6,
    body: 'Use two bars from **Small Steps**: G, then C. Keep the right hand moving. Start with just four downstrokes in each bar before you try an offbeat.\n\n- Play two loops without singing. Then speak the note syllables instead of singing them. Notice where your hand stops or matches every syllable by accident.\n- Add the actual melody one bar at a time. If the voice enters late, keep the hand on time and try the entrance on the next loop.\n- For a stretch, replace only the **& after 2** with a gentle upstroke. Set a goal of three consecutive loops without adding or dropping guitar beats.\n\nAn optional self-check: use your own recorder outside the app if you choose. Listen for changes in the guitar timing when your voice enters. No recording is required to complete the practice.',
    sources: [
      {
        title: 'JustinGuitar: Timing the downstroke and upstroke',
        url: 'https://www.justinguitar.com/guitar-lessons/why-is-strumming-so-hard-aw-001',
      },
      {
        title: 'JustinGuitar: Singing and playing at the same time',
        url: 'https://www.justinguitar.com/guitar-lessons/singing-playing-at-the-same-time-bg-2003',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'first-pass',
        prompt: 'Which is a useful first pass before actually singing?',
        kind: 'choice',
        options: [
          'Keep a four-downstroke loop and speak the syllables',
          'Double the tempo and belt the melody',
          'Wait until the guitar part pauses',
        ],
        answer: 'Keep a four-downstroke loop and speak the syllables',
        explain: 'A simple backing makes it easier to notice the coordination problem.',
      },
      {
        id: 'late-entry',
        prompt: 'What should you do when a vocal entrance is late?',
        kind: 'choice',
        options: ['Pause both parts', 'Add an extra guitar beat', 'Keep the guitar pulse and try the next loop'],
        answer: 'Keep the guitar pulse and try the next loop',
        explain: 'The accompaniment is the reference; keep the rhythm stable.',
      },
      {
        id: 'one-variable',
        prompt: 'What changes for the stretch exercise?',
        kind: 'choice',
        options: [
          'Only the & after beat 2 becomes an upstroke',
          'Every upstroke becomes louder',
          'The melody and tempo both change',
        ],
        answer: 'Only the & after beat 2 becomes an upstroke',
        explain: 'One added movement gives you a clear way to tell what caused any drift.',
      },
    ],
  },
]
