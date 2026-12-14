/**
 * Finds the lines of a journal entry that read like work, so the writer can
 * turn one into a mission with a tap (Journal page, "From this entry").
 *
 * This is a rule pass, not a model: it matches bullets and a short list of cue
 * phrases, then removes the cue so the mission title is the action itself. No
 * network call, no download, no cost. It proposes; the writer decides.
 */

/** A bullet or a numbered item at the start of a line. */
const MARKER = /^(?:[-*•–—]|\d+[.)])\s+/

/** Cue phrases that announce an intention. Longest first, so "i need to" wins over "need to". */
const CUES = [
  'i really need to',
  'i am going to',
  "i'm going to",
  'i plan to',
  'i need to',
  'i have to',
  'i want to',
  'i should',
  'i must',
  'i will',
  "i'll",
  'i’ll',
  'next step is to',
  'next step:',
  'remember to',
  'need to',
  'have to',
  'plan to',
  'to-do:',
  'todo:',
  'to do:',
  'let me',
  'must',
  'should',
]

const LIMIT = 100
const MAX_TASKS = 5
const MIN_LENGTH = 4

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Where the cue starts, or -1. The cue must begin a word, so "shoulder" is not a task. */
function cueAt(line: string): { index: number; end: number } | null {
  const lower = line.toLowerCase()
  for (const cue of CUES) {
    const match = new RegExp(`(^|[^a-z])${escape(cue)}(?![a-z])`).exec(lower)
    if (match) {
      const start = match.index + (match[1] ?? '').length
      return { index: start, end: start + cue.length }
    }
  }
  return null
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** One candidate line to an action, or null when the line is not a task. */
export function taskFromLine(line: string): string | null {
  let text = line.replace(/\s+/g, ' ').trim()
  if (!text) return null
  if (text.endsWith('?')) return null

  const marker = MARKER.exec(text)
  if (marker) {
    text = text.slice(marker[0].length).trim()
  } else {
    const cue = cueAt(text)
    if (!cue) return null
    text = text
      .slice(cue.end)
      .replace(/^[\s,:;-]+/, '')
      .trim()
  }

  text = text.replace(/[.;,]+$/, '').trim()
  if (text.length < MIN_LENGTH || !/[a-z]/i.test(text)) return null
  if (text.length > LIMIT) {
    const cut = text.slice(0, LIMIT)
    const space = cut.lastIndexOf(' ')
    text = `${(space > 40 ? cut.slice(0, space) : cut).trim()}…`
  }
  return capitalise(text)
}

/** The shape of a mission this file needs: enough to see a planned one. */
export interface PlannedMission {
  title: string
  scheduledDate: string
  status: string
  deletedAt: string | null
}

/** Two titles are the same when only case, spacing or a final full stop differ. */
const titleKey = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[.!?…]+$/, '')
    .trim()

/**
 * Drops the tasks that are already a planned mission on that date, so a reload
 * of the entry does not offer the same line twice.
 */
export function withoutPlanned(tasks: string[], missions: PlannedMission[], date: string): string[] {
  const taken = new Set(
    missions
      .filter((m) => m.deletedAt === null && m.status === 'planned' && m.scheduledDate === date)
      .map((m) => titleKey(m.title)),
  )
  return tasks.filter((task) => !taken.has(titleKey(task)))
}

/**
 * Up to five actions from one entry, in the order they were written, without
 * repeats. A line that holds two sentences gives two candidates.
 */
export function journalTasks(content: string): string[] {
  const seen = new Set<string>()
  const tasks: string[] = []

  for (const raw of content.split(/\r?\n/)) {
    for (const sentence of raw.split(/(?<=[.!])\s+/)) {
      const task = taskFromLine(sentence)
      if (!task) continue
      const key = task.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      tasks.push(task)
      if (tasks.length === MAX_TASKS) return tasks
    }
  }
  return tasks
}
