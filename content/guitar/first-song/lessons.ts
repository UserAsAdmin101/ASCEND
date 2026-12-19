import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'guitar/first-song/steady-strum',
    title: 'Count a bar and strum on beat 1',
    summary: 'Keep counting between chord strokes without losing your place.',
    minutes: 4,
    body: 'Start with one open G chord. Count **1, 2, 3, 4** evenly. That group is one bar in this exercise. Strum down on **1** and let the chord ring while you count **2, 3, 4**. The next bar starts when you say **1** again.\n\n## Try it for two minutes\n\n- Use a slow click, about 60 BPM, or count evenly aloud.\n- Play one downstroke per bar for eight bars. Count through the silence if the chord stops ringing.\n- If you miss a stroke, keep counting. Rejoin on the next **1** instead of restarting the loop.\n\nYou are ready to add a chord change when you can play two loops without pausing the count.',
    sources: [
      {
        title: 'JustinGuitar: Bars and strumming on beat one',
        url: 'https://www.justinguitar.com/guitar-lessons/bars-strumming-on-1-b1-111',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'first-stroke',
        prompt: 'Which beat gets the first downstroke?',
        kind: 'choice',
        options: ['Beat 2', 'Beat 1', 'Beat 4'],
        answer: 'Beat 1',
        explain: 'Play once on beat 1, then keep counting.',
      },
      {
        id: 'bar-length',
        prompt: 'How many beats are in a bar for this exercise?',
        kind: 'choice',
        options: ['Two', 'Four', 'Eight'],
        answer: 'Four',
        explain: 'Count 1, 2, 3, 4, then return to 1.',
      },
      {
        id: 'recover',
        prompt: 'If you miss a stroke, what should you try?',
        kind: 'choice',
        options: ['Restart the click', 'Keep counting and rejoin on the next beat 1', 'Speed up to add an extra chord'],
        answer: 'Keep counting and rejoin on the next beat 1',
        explain: 'Recovering inside the pulse is the skill you are practicing.',
      },
    ],
  },
  {
    id: 'guitar/first-song/chord-changes',
    title: 'Change between G and C on time',
    summary: 'Practice a clean G/C switch without interrupting the pulse.',
    minutes: 5,
    body: 'Play an open G by itself, then an open C. If a string buzzes, stop, adjust one finger and test again. When each sounds clear, alternate one bar of G and one of C.\n\n## Three-minute change drill\n\n- Count G: **1, 2, 3, 4**. Prepare the next shape near the end of the bar.\n- Land on C on the next **1**. Keep the strum to one downstroke per bar.\n- Try eight changes. Note how many landed on time and sounded clear. Slow down if you need to; speed comes after control.\n\nOn the next session, compare clean changes at the same tempo. If you go from four clean changes to six, that is progress.',
    sources: [
      {
        title: 'JustinGuitar: Bars and strumming on beat one',
        url: 'https://www.justinguitar.com/guitar-lessons/bars-strumming-on-1-b1-111',
      },
      {
        title: 'JustinGuitar: Clean chord changes',
        url: 'https://www.justinguitar.com/guitar-lessons/perfect-fast-changes-b2-802',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'start-slow',
        prompt: 'What should you check before alternating the chords?',
        kind: 'choice',
        options: [
          'How many strums fit into one beat',
          'Each chord sounds clean by itself',
          'Whether you can switch at full speed',
        ],
        answer: 'Each chord sounds clean by itself',
        explain: 'Troubleshooting the shapes separately makes it easier to find the cause.',
      },
      {
        id: 'change-beat',
        prompt: 'When should the new chord sound?',
        kind: 'choice',
        options: ['On beat 2 of the current bar', 'On beat 1 of the next bar', 'Whenever your fingers are ready'],
        answer: 'On beat 1 of the next bar',
        explain: 'The counted bar gives the new chord a clear place to land.',
      },
      {
        id: 'clear-before-fast',
        prompt: 'What helps if you keep missing the change?',
        kind: 'choice',
        options: ['Add more strums per bar', 'Slow the tempo and try again', 'Stop counting'],
        answer: 'Slow the tempo and try again',
        explain: 'Keep the musical timing simple so you can focus on making the change.',
      },
    ],
  },
  {
    id: 'guitar/first-song/play-and-sing',
    title: 'Play and sing Small Steps',
    summary: 'Combine a two-chord guitar part with an original four-bar melody.',
    minutes: 6,
    body: '**Small Steps** is an original four-bar practice loop for voice and guitar. Count four beats per bar at about 60 BPM. One downstroke goes on beat 1 of each bar. Each printed note takes one beat. A dash holds the previous note for one more beat.\n\n```\nChord | G           | C           | G           | G           |\nNotes | B3 B3 D4 B3 | C4 E4 E4 C4 | D4 B3 A3 G3 | B3 A3 G3 -- |\nSargam| Ga Ga Pa Ga | Ma Dha Dha Ma | Pa Ga Re Sa | Ga Re Sa -- |\n```\n\nFor this accompaniment only, **Sa is G** because the guitar loop is in G. You can sing an octave that feels comfortable or use a spoken pulse. In the singing-only course, choose your own Sa without using these fixed guitar chords. This is a rhythm and coordination exercise, not a raga.\n\n## Your ten-minute routine\n\n- **2 min:** Count the pulse and strum on 1.\n- **3 min:** Practice G to C and back.\n- **3 min:** Sing the notes separately on a hum or soft “aa.”\n- **2 min:** Try one bar with both parts, then join the loop. Record one thing to repeat tomorrow.\n\nIf your strumming stops when you sing, go back to speaking the count over one downstroke; add the melody only when that feels steady.',
    sources: [
      {
        title: 'JustinGuitar: Bars and strumming on beat one',
        url: 'https://www.justinguitar.com/guitar-lessons/bars-strumming-on-1-b1-111',
      },
      {
        title: 'JustinGuitar: Beginner practice routine',
        url: 'https://www.justinguitar.com/guitar-lessons/beginners-practice-routine-pc-501',
      },
      {
        title: 'Darbar: Hindustani vocals',
        url: 'https://darbar.org/hindustani-vocals/',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'separate',
        prompt: 'What should you do before attempting both parts?',
        kind: 'choice',
        options: [
          'Play both parts at a faster tempo',
          'Practice the strumming and voice separately',
          'Skip the pulse and sing from memory',
        ],
        answer: 'Practice the strumming and voice separately',
        explain: 'Each part needs to feel familiar before you combine them.',
      },
      {
        id: 'hold-symbol',
        prompt: 'What does the dash mean in the last bar?',
        kind: 'choice',
        options: ['Make a second guitar strum', 'Hold the last G through beat 4', 'Stay silent for the whole bar'],
        answer: 'Hold the last G through beat 4',
        explain: 'The dash extends the previous note rather than starting another.',
      },
      {
        id: 'fixed-tonic',
        prompt: 'What is Sa when you use these exact guitar chords?',
        kind: 'choice',
        options: ['Always C in every song', 'G for this accompaniment', 'Any note without changing the backing'],
        answer: 'G for this accompaniment',
        explain: 'The exercise is arranged around G. Singing by itself lets you choose a different tonic.',
      },
    ],
  },
]
