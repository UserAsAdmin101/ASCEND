import { suggestWorkoutTags } from '../lib/workoutTags'
/** Optional, local-only suggestions. Unknown or mixed activities stay uncategorized. */
export function suggestCompletedActivity(value: string): {
  title: string
  minutes: number | null
  category: string | null
} {
  const input = value.trim()
  const suffix = /\s+(?:for\s+)?(\d{1,4})\s*(?:minutes?|mins?|m)\s*[.!]?$/i.exec(input)
  const n = suffix ? Number(suffix[1]) : 0
  const minutes = n > 0 && n <= 1440 ? n : null
  const title = minutes && suffix ? input.slice(0, suffix.index).trim() : input
  const hints: string[] = []
  if (/\bcalisthenics\b/i.test(title)) hints.push('Calisthenics')
  else if (
    /\b(?:exercis(?:e|ed|ing)|workouts?|worked out|gym|jogg(?:ed|ing)|went (?:for a run|running)|lifted weights|yoga)\b/i.test(
      title,
    )
  )
    hints.push('Fitness')
  if (hints.length === 0 && suggestWorkoutTags(title).length > 0) hints.push('Fitness')
  if (/\b(?:read a book|read \d+ pages|book reading)\b/i.test(title)) hints.push('Reading')
  if (/\b(?:practic(?:ed|ing) (?:the )?guitar|played (?:the )?guitar)\b/i.test(title)) hints.push('Guitar')
  if (/\b(?:studi(?:ed|es) Japanese|Japanese practice|practic(?:ed|ing) Japanese)\b/i.test(title))
    hints.push('Japanese')
  return { title, minutes, category: hints.length === 1 ? hints[0]! : null }
}
