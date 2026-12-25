export const workoutTags = ['push', 'pull', 'legs'] as const
export type WorkoutTag = (typeof workoutTags)[number]

export const workoutLabels = { push: 'Push', pull: 'Pull', legs: 'Legs' } satisfies Record<WorkoutTag, string>

export const workoutMarkerClass = { push: 'rounded-full', pull: '', legs: 'rotate-45' } satisfies Record<
  WorkoutTag,
  string
>

export function normalizeWorkoutTags(values: readonly string[]): WorkoutTag[] {
  return workoutTags.filter((tag) => values.includes(tag))
}

const patterns: Record<WorkoutTag, RegExp> = {
  push: /\b(push[- ]?ups?|(?:bench|shoulder|overhead|dumbbell) press(?:es)?|dips?|planche|push day|push workout|push session|pike press)\b/i,
  pull: /\b(pull[- ]?ups?|chin[- ]?ups?|(?:bodyweight|inverted|barbell|dumbbell|ring|cable) rows?|dead hangs?|front lever|pull day|pull workout|pull session)\b/i,
  legs: /\b(squats?|lunges?|step[- ]?ups?|calf raises?|leg day|legs workout|leg workout|leg press|leg session|deadlifts?)\b/i,
}

export function suggestWorkoutTags(value: string): WorkoutTag[] {
  const named = value.trim().replace(/^(?:today(?:'s)? )?(?:workout|training)\s*:\s*/i, '')
  if (/^(push|pull|legs)$/i.test(named)) return normalizeWorkoutTags([named.toLowerCase()])
  const segments = named.split(/[,;\n]|\+|\band\b/i)
  return workoutTags.filter((tag) =>
    segments.some((segment) => {
      const text = segment.trim().replace(/\bleg press(?:es)?\b/gi, tag === 'push' ? '' : 'leg press')
      return !/\b(?:no|skip(?:ped)?|did(?: not|n't)|want to|plan to|will)\b/i.test(text) && patterns[tag].test(text)
    }),
  )
}
