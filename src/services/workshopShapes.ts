export const shapes: Record<string, string> = {
  C: 'x32010',
  G: '320003',
  Em: '022000',
  Am: 'x02210',
  A: 'x02220',
  D: 'xx0232',
  E: '022100',
  Dm: 'xx0231',
  E7: '020100',
  'F · triad': 'xx321x',
  'F · mini': 'xx3211',
  Fmaj7: 'xx3210',
  F: '133211',
  'G · barre': '355433',
}
export const chordLessons: Record<string, string[]> = {
  'minor-pair': ['Em', 'Am'],
  'major-trio': ['A', 'D', 'E'],
  'minor-colour': ['D', 'Dm', 'Am'],
  'seventh-turn': ['E', 'E7', 'Am'],
  'small-f': ['F · triad', 'F · mini'],
  'f-major-seven': ['Fmaj7', 'F · mini', 'C'],
  'full-f': ['F', 'G · barre'],
  'f-loop': ['C', 'Am', 'F · mini', 'G'],
  'finger-roll': ['C', 'Am'],
}
export const guitarStudies: Record<string, string> = {
  'minor-pair': 'Em and Am with an anchor finger',
  'major-trio': 'A, D and E major',
  'minor-colour': 'D minor and the changing third',
  'seventh-turn': 'E7 resolving to Am',
  'small-f': 'F major without a full barre',
  'f-major-seven': 'Fmaj7, F and C',
  'full-f': 'Full F barre and movable major shapes',
  'f-loop': 'Four bars with F',
  'finger-roll': 'Fingerpicking over C and Am',
  'hammer-pull': 'Hammer-ons and pull-offs',
  slides: 'Slide into a target note',
  pentatonic: 'A minor pentatonic and alternate picking',
}
export const vocalStudies: Record<string, string> = {
  'vowel-line': 'Hum to open vowel',
  'breath-phrases': 'Breath and legato',
  falsetto: 'Falsetto and light register',
  vibrato: 'Vibrato and straight tone',
  dynamics: 'Dynamics without drifting',
  'kan-swar': 'Kan swar · कण स्वर',
  andolan: 'Andolan · आंदोलन',
  murki: 'Murki · मुरकी',
  gamak: 'Gamak · गमक',
  taan: 'Taan preparation and clean returns',
}
export function guitarNotes(name: string) {
  return [...shapes[name]!].flatMap((f, i) => (f === 'x' ? [] : [[40, 45, 50, 55, 59, 64][i]! + Number(f)]))
}
