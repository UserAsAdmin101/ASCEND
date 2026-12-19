import type { Lesson } from '../../../src/content/types'

export const lessons: Lesson[] = [
  {
    id: 'singing/first-song/match-pitch',
    title: 'Find your Sa (अपना सा ढूँढें)',
    summary: 'Choose a comfortable reference pitch and match it gently.',
    minutes: 5,
    body: "**Sa (सा)** is your starting reference note. It is not the same Western note for everyone. Choose a tanpura drone with a clear **Sa** or play a single reference tone. Start in an easy part of your speaking-to-singing range, rather than picking someone else's Sa by default.\n\n## सुनो, मिलाओ, फिर खोलो\n\n- Listen first. Let the reference settle in your ear before you make a sound.\n- Hum lightly, then open to a soft “aa” at about the same volume. Hold the sound briefly, rest, and repeat three times.\n- If the note feels forced, change the reference or octave and try again. Stop rather than push through strain.\n\nA tuner can help compare the center of a steady held note. It does not judge your tone quality, or grade **meend** (glides) and **gamak** (expressive ornamentation). Try listening first; treat the display as a check, not a score.",
    sources: [
      {
        title: 'Raag Hindustani: Choosing a practice tonic',
        url: 'https://raag-hindustani.com/LearningTools.html',
      },
      {
        title: 'Berklee: Improving vocal pitch accuracy',
        url: 'https://www.berklee.edu/news/woodshed-improving-vocal-pitch-accuracy',
      },
      {
        title: 'Darbar: Hindustani vocals',
        url: 'https://darbar.org/hindustani-vocals/',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'choose-sa',
        prompt: 'What is the best first Sa for this exercise?',
        kind: 'choice',
        options: [
          'The highest note I can reach',
          'A reference note I can sing comfortably',
          'The exact note used by every singer',
        ],
        answer: 'A reference note I can sing comfortably',
        explain: 'Sa anchors your practice, but you choose a pitch that fits your voice.',
      },
      {
        id: 'listen-first',
        prompt: 'What comes before trying to match the pitch?',
        kind: 'choice',
        options: ['Sing louder than the drone', 'Listen to the reference note', 'Start at the top of my range'],
        answer: 'Listen to the reference note',
        explain: 'Hearing the target makes it easier to compare your note with it.',
      },
      {
        id: 'tuner-scope',
        prompt: 'What can a tuner help check here?',
        kind: 'choice',
        options: [
          'Whether my singing tone is beautiful',
          'The center of a steady held note',
          'Whether my meend is artistically correct',
        ],
        answer: 'The center of a steady held note',
        explain: 'A tuner estimates pitch. It cannot assess tone, glides, or ornaments as a teacher would.',
      },
    ],
  },
  {
    id: 'singing/first-song/steady-pulse',
    title: 'Shuddh sargam, up and down (सरगम)',
    summary: 'Keep an even pulse as you sing the swaras upward and back to Sa.',
    minutes: 5,
    body: "**Sargam (सरगम)** uses note syllables. In this beginner exercise, use the shuddh (plain) versions of Re, Ga, Ma, Dha and Ni, together with Sa and Pa. Not every raga uses these notes or follows this order; this is a practice scale, not a raga lesson.\n\n```\nUp:   Sa Re Ga Ma Pa Dha Ni Sa'\nDown: Sa' Ni Dha Pa Ma Ga Re Sa\n```\n\n**Sa'** means the higher Sa. Keep the same reference throughout one round.\n\n## एक स्वर, एक beat\n\n- First speak the syllables while tapping one even beat per note.\n- Sing the lower group, Sa–Re–Ga–Ma and back, until the notes feel easy.\n- If comfortable, extend upward. Pause at the top rather than squeeze for the highest notes. Descend slowly and listen for your final Sa against the original reference.",
    sources: [
      {
        title: 'Darbar: Demystifying ragas, with Harmeet Virdee',
        url: 'https://player.darbar.org/packages/indian-music-appreciation-course/videos/demystifying-ragas-harmeet-virdee',
      },
      {
        title: 'CCRT fellowship research: shuddh swara notation',
        url: 'https://ccrtindia.gov.in/wp-content/fellowship_research_project/TheRagasinitsWingedFormitsIdealPerformanceandPresenceinContemporaryTextsFrom19thTo21stCentury.pdf#page=17',
      },
      {
        title: 'Darbar: Hindustani vocals',
        url: 'https://darbar.org/hindustani-vocals/',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'first-notes',
        prompt: 'Which syllables start the ascending exercise?',
        kind: 'choice',
        options: ['Sa Ga Re Ma', 'Sa Re Ga Ma', 'Ni Dha Pa Ma'],
        answer: 'Sa Re Ga Ma',
        explain: 'This drill follows the swaras in order going up.',
      },
      {
        id: 'descending',
        prompt: 'What follows upper Sa on the way down?',
        kind: 'choice',
        options: ['Re', 'Ni', 'Ga'],
        answer: 'Ni',
        explain: 'In this exercise, the descent reverses the order of the ascent.',
      },
      {
        id: 'top-note',
        prompt: "What does Sa' indicate in this notation?",
        kind: 'choice',
        options: ['A lower Sa', 'The higher Sa', 'A pause after Sa'],
        answer: 'The higher Sa',
        explain: 'The mark distinguishes the upper octave in this lesson.',
      },
    ],
  },
  {
    id: 'singing/first-song/slow-alankar',
    title: 'Slow alankar (धीमा अलंकार)',
    summary: 'Move a small note pattern step by step, keeping each swara clear.',
    minutes: 5,
    body: 'Use an **alankar** here as a patterned early riyaaz exercise. Keep the same Sa you matched earlier. Practice these three-note groups slowly instead of running the whole scale.\n\n```\nSa Re Ga | Re Ga Ma | Ga Ma Pa\nPa Ma Ga | Ma Ga Re | Ga Re Sa\n```\n\n## साफ़ स्वर, फिर speed\n\n- Speak the first group in rhythm. Sing it softly with one note per beat.\n- Keep the group shape when it moves up or down. Give each note its own clear start; this lesson is not a glide drill.\n- If one group is uncertain, isolate just that group and try it twice slowly before joining the rest. Return to Sa at the end and compare it with the drone.',
    sources: [
      {
        title: 'Darbar: Demystifying ragas, with Harmeet Virdee',
        url: 'https://player.darbar.org/packages/indian-music-appreciation-course/videos/demystifying-ragas-harmeet-virdee',
      },
      {
        title: 'CCRT fellowship research: shuddh swara notation',
        url: 'https://ccrtindia.gov.in/wp-content/fellowship_research_project/TheRagasinitsWingedFormitsIdealPerformanceandPresenceinContemporaryTextsFrom19thTo21stCentury.pdf#page=17',
      },
      {
        title: 'Berklee: Improving vocal pitch accuracy',
        url: 'https://www.berklee.edu/news/woodshed-improving-vocal-pitch-accuracy',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'second-group',
        prompt: 'Which group comes after Sa Re Ga going up?',
        kind: 'choice',
        options: ['Re Ma Pa', 'Re Ga Ma', 'Ga Re Sa'],
        answer: 'Re Ga Ma',
        explain: 'Start one note higher and keep the same neighboring pattern.',
      },
      {
        id: 'clear-before-fast',
        prompt: 'What matters more than speed in this drill?',
        kind: 'choice',
        options: [
          'Finishing in a single breath',
          'A clear note on each even beat',
          'Reaching the highest pitch possible',
        ],
        answer: 'A clear note on each even beat',
        explain: 'The pattern helps you hear and place notes deliberately.',
      },
      {
        id: 'isolate',
        prompt: 'What should you practice if only one group keeps slipping?',
        kind: 'choice',
        options: ['The full exercise faster', 'The troublesome group at a slower pace', 'An unrelated high note'],
        answer: 'The troublesome group at a slower pace',
        explain: 'A small repeat makes it easier to hear what is changing.',
      },
    ],
  },
  {
    id: 'singing/first-song/learn-a-phrase',
    title: 'Sing a short phrase (छोटी धुन)',
    summary: 'Practice one bar at a time, then join an original sargam phrase.',
    minutes: 6,
    body: '**Small Steps** is an original practice melody. Sing it on sargam, a hum, or soft “aa.” Use your own comfortable Sa unless you use the matching guitar accompaniment, where Sa is G. Count four beats per bar; the dash holds the preceding Sa through beat 4.\n\n```\nGa Ga Pa Ga | Ma Dha Dha Ma | Pa Ga Re Sa | Ga Re Sa --\n```\n\n## पहले टुकड़ों में, फिर साथ में\n\n- Listen to your reference Sa and sing the swaras slowly. Drop to a smaller group if the pitch feels uncomfortable.\n- Echo one bar twice without backing, then join two bars. Breathe where the phrase allows rather than pushing the last note.\n- When it feels steady, try all four bars. Without the guitar, simply keep the drone on your own Sa. To sing with guitar, open **Play and sing Small Steps** in the Guitar course.\n\nFor a ten-minute session: **2 min** to match Sa, **3 min** of sargam, **3 min** of slow alankar and **2 min** for this phrase. End with one specific note about what to practice tomorrow.',
    sources: [
      {
        title: 'Darbar: Hindustani vocals',
        url: 'https://darbar.org/hindustani-vocals/',
      },
      {
        title: 'Raag Hindustani: Choosing a practice tonic',
        url: 'https://raag-hindustani.com/LearningTools.html',
      },
      {
        title: 'Berklee: Improving vocal pitch accuracy',
        url: 'https://www.berklee.edu/news/woodshed-improving-vocal-pitch-accuracy',
      },
    ],
    checkedOn: '2026-12-19',
    checks: [
      {
        id: 'start-small',
        prompt: 'What is the smallest first unit to practice here?',
        kind: 'choice',
        options: [
          'All four bars at performance speed',
          'One bar at a time',
          'Only the highest note for the whole session',
        ],
        answer: 'One bar at a time',
        explain: 'Echo a short phrase before trying to link phrases together.',
      },
      {
        id: 'last-beat',
        prompt: 'What sounds on the fourth beat of the last bar?',
        kind: 'choice',
        options: ['A new Pa', 'The held Sa', 'A new Ni'],
        answer: 'The held Sa',
        explain: 'The dash stretches the last Sa for one more beat.',
      },
      {
        id: 'drone-only',
        prompt: 'When you sing without the guitar backing, which Sa can you use?',
        kind: 'choice',
        options: [
          'Only G',
          'My own comfortable reference Sa',
          'Whichever pitch the previous phrase accidentally ended on',
        ],
        answer: 'My own comfortable reference Sa',
        explain: 'The fixed G is for the guitar arrangement, not a rule for singing practice.',
      },
    ],
  },
]
