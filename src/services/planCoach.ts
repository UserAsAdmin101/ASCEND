import type { Mission, StrategicGoal } from '../database/schema'
import { suggestMissions, type SuggestOptions } from './calculations/missions'
import { missionEstimate, type AdaptiveDailyPlanSummary } from './dailyPlan'

export type PlanCoachAdvice = {
  kind: 'timer' | 'review' | 'mission' | 'rest'
  headline: string
  reasons: string[]
  mission?: Mission
}

/** Read-only guidance. Uses the exact daily plan, not a second independent plan or a model. */
export function adviseNextAction({
  plan,
  options = {},
  goals = [],
  timer,
}: {
  plan: AdaptiveDailyPlanSummary
  options?: SuggestOptions
  goals?: Pick<StrategicGoal, 'id' | 'title' | 'deletedAt'>[]
  timer?: { missionId: string; running: boolean } | null
}): PlanCoachAdvice {
  const budgetNote = `Today's budget is ${plan.budgetMin} min; committed work is estimated at ${plan.committedMin} min.`
  const overBudget = plan.overBudgetMin > 0
  const open = [...plan.committed, ...plan.proposed].filter(
    (m) => m.deletedAt === null && (m.status === 'planned' || m.status === 'in_progress'),
  )
  if (timer) {
    const mission = open.find((m) => m.id === timer.missionId)
    return {
      kind: 'timer',
      headline: timer.running ? 'Review your running timer first' : 'Review your paused timer first',
      reasons: [
        mission
          ? 'You already have a mission timer. Finish, pause or resume it before starting another.'
          : 'A timer is saved for work outside the current plan. Check the timer before starting another mission.',
        budgetNote,
        ...(overBudget ? [`Commitments exceed your budget by ${plan.overBudgetMin} min. No new work is advised.`] : []),
      ],
      mission,
    }
  }
  if (overBudget) {
    return {
      kind: 'review',
      headline: 'Review your commitments first',
      reasons: [
        budgetNote,
        `Your commitments exceed the budget by ${plan.overBudgetMin} min. Adjust your time or review existing work before adding anything. Nothing has been removed.`,
      ],
    }
  }
  if (plan.budgetMin === 0) {
    return {
      kind: 'rest',
      headline: 'No work is recommended right now',
      reasons: ['You selected a zero-minute budget. Your plan stays unchanged.'],
    }
  }
  // An in-progress mission is preferred; within a group reuse the planner's
  // ordering (goal priorities, energy, quiet hours and planning style).
  const committed = open.filter((m) => plan.committed.some((c) => c.id === m.id))
  const inProgress = committed.filter((m) => m.status === 'in_progress')
  const group = inProgress.length ? inProgress : committed
  const mission = group.length
    ? suggestMissions(group, plan.budgetMin, { ...options, allowOversizeFallback: false }).suggested[0]
    : plan.proposed.find((m) => open.some((o) => o.id === m.id))
  if (!mission) {
    return plan.noFit || open.length
      ? {
          kind: 'review',
          headline: 'No mission fits your available time',
          reasons: [budgetNote, 'Review the estimate or change your time budget if you have more time.'],
        }
      : {
          kind: 'rest',
          headline: 'You have nothing open to do today',
          reasons: ['Your daily plan is clear. Rest or add a mission yourself if you choose.'],
        }
  }
  const isCommitted = group.length > 0
  const goal = goals.find((g) => g.id === mission.strategicGoalId && g.deletedAt === null)
  const reasons = [
    mission.status === 'in_progress'
      ? 'This mission is already in progress.'
      : isCommitted
        ? 'You already accepted this mission.'
        : 'This is the first suggested mission that fits the remaining budget. It is not accepted yet.',
    `${missionEstimate(mission)} min estimated${mission.estimateMin === null ? ' (default estimate)' : ''}; ${isCommitted ? 'included in committed work' : `${plan.remainingMin} min available after commitments`}.`,
    `Priority: ${mission.priority}.`,
  ]
  if (goal) {
    reasons.push(`Works toward your goal: ${goal.title}.`)
    if (options.priorityGoalIds?.includes(goal.id))
      reasons.push('This goal belongs to one of your selected priority areas.')
  }
  if (options.energy === 'low' || options.quiet || options.style === 'quick')
    reasons.push('The planner favors shorter work within your priority areas in this mode.')
  else if (options.style === 'deep')
    reasons.push('The planner favors longer focus sessions within your priority areas in this mode.')
  return {
    kind: 'mission',
    headline:
      mission.status === 'in_progress'
        ? 'Continue this mission'
        : isCommitted
          ? 'Do this committed mission next'
          : 'Consider this suggested mission',
    reasons,
    mission,
  }
}
