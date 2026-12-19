export type Tone = 'accent' | 'green' | 'blue' | 'magenta' | 'teal' | 'amber'
export type Pattern = 'diag' | 'dots' | 'cross' | 'horiz' | 'vert'

export const TONE: Record<Tone, string> = {
  accent: 'bg-accent',
  green: 'bg-green',
  blue: 'bg-blue',
  magenta: 'bg-magenta',
  teal: 'bg-teal',
  amber: 'bg-amber',
}
