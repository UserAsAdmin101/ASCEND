import { weekRange } from '../../lib/dates'
import type { HabitLog } from '../../database/schema'

export function habitWeekTotal(logs: HabitLog[], habitId: string, today: string, weekStartsOn: 0 | 1): number {
  const { start, end } = weekRange(today, weekStartsOn)
  return logs
    .filter((l) => l.deletedAt === null && l.habitId === habitId && l.date >= start && l.date <= end)
    .reduce((sum, l) => sum + l.amount, 0)
}
