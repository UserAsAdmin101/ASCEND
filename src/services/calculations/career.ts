import { addDays, addMonths, format, getQuarter, getYear, parseISO } from 'date-fns'
import type {
  CareerGoal,
  FinancialGoal,
  GoalStatus,
  Milestone,
  Mission,
  Project,
  ProjectTask,
  Quarter,
  Skill,
  SkillAssessment,
  SkillLevel,
  StrategicGoal,
  StrategicGoalLink,
  StudySession,
} from '../../database/schema'

export const SKILL_LEVELS: Record<SkillLevel, string> = {
  1: 'Not started',
  2: 'Beginner',
  3: 'Developing',
  4: 'Intermediate',
  5: 'Advanced',
  6: 'Job-ready',
}

export const STAGES = [
  {
    title: 'Infrastructure foundation',
    path: 'IT Support Engineer to Network / Systems Engineer',
    topics: [
      'TCP/IP and OSI',
      'Subnetting',
      'DNS and DHCP',
      'Switching and routing',
      'VLANs',
      'Windows Server',
      'Active Directory',
      'Linux administration',
      'PowerShell',
      'Troubleshooting',
    ],
  },
  {
    title: 'Cloud and engineering',
    path: 'Network / Systems Engineer to Cloud Engineer',
    topics: [
      'AWS or Azure fundamentals',
      'Virtual networking',
      'Identity and access management',
      'Docker',
      'Git',
      'CI/CD',
      'Infrastructure as Code',
      'Monitoring',
      'Cloud architecture',
    ],
  },
  {
    title: 'Security specialisation',
    path: 'Cloud / Network Engineer to Security Engineer',
    topics: [
      'Security fundamentals',
      'Vulnerability assessment',
      'SIEM',
      'Incident response',
      'Network security',
      'Cloud security',
      'Penetration testing in authorised labs',
      'Security automation',
      'Security architecture',
    ],
  },
]

type NewQuarter = Omit<Quarter, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>

/** 12 consecutive three-month quarters from startDate; four quarters per career stage. */
export function generateRoadmapQuarters(startDate: string): NewQuarter[] {
  const start = parseISO(startDate)
  return Array.from({ length: 12 }, (_, i) => {
    const qStart = addMonths(start, i * 3)
    const qEnd = addDays(addMonths(start, (i + 1) * 3), -1)
    return {
      year: getYear(qStart),
      quarter: getQuarter(qStart) as 1 | 2 | 3 | 4,
      title: `Quarter ${i + 1}: ${STAGES[Math.floor(i / 4)]!.title}`,
      startDate: format(qStart, 'yyyy-MM-dd'),
      endDate: format(qEnd, 'yyyy-MM-dd'),
      objectives: '',
      assessmentCriteria: '',
      status: 'planned' as const,
    }
  })
}

/** A skill cannot be Job-ready from a course alone: it needs recorded practical evidence. */
export function levelBlocker(level: SkillLevel, assessments: SkillAssessment[]): string | null {
  if (level < 6) return null
  const hasEvidence = assessments.some((a) => a.deletedAt === null && a.evidence.trim().length > 0)
  return hasEvidence ? null : 'Add practical evidence or an assessment before marking this skill Job-ready.'
}

export function practiceHours(skillId: string, sessions: StudySession[]): number {
  const seconds = sessions
    .filter((s) => s.deletedAt === null && s.skillId === skillId)
    .reduce((sum, s) => sum + s.durationSec, 0)
  return Math.round((seconds / 3600) * 10) / 10
}

export interface LifeGoalLinkedGoal {
  id: string
  title: string
  kind: 'career' | 'finance'
  active: boolean
  /** Career goal status. Finance goals have no status field, so a live one counts as active. */
  status?: GoalStatus
}

export interface LifeGoalProgress {
  missionsDone: number
  missionsTotal: number
  percent: number
  activeGoals: LifeGoalLinkedGoal[]
  inactiveGoals: LifeGoalLinkedGoal[]
}

/**
 * Movement of one life goal: completed linked missions out of all linked missions,
 * and the linked career and finance goals split into active and not active.
 * Trashed records are ignored. A link whose target is gone shows as “Goal in Trash”.
 */
export function lifeGoalProgress(
  goalId: string,
  data: {
    missions: Pick<Mission, 'strategicGoalId' | 'status' | 'deletedAt'>[]
    links: Pick<StrategicGoalLink, 'strategicGoalId' | 'targetType' | 'targetId' | 'deletedAt'>[]
    careerGoals: Pick<CareerGoal, 'id' | 'title' | 'status' | 'deletedAt'>[]
    financialGoals: Pick<FinancialGoal, 'id' | 'title' | 'deletedAt'>[]
  },
): LifeGoalProgress {
  const linked = data.missions.filter((m) => m.deletedAt === null && m.strategicGoalId === goalId)
  const missionsDone = linked.filter((m) => m.status === 'completed').length
  const missionsTotal = linked.length
  const goals = data.links
    .filter((l) => l.deletedAt === null && l.strategicGoalId === goalId)
    .map<LifeGoalLinkedGoal>((l) => {
      if (l.targetType === 'career') {
        const target = data.careerGoals.find((g) => g.id === l.targetId && g.deletedAt === null)
        return target
          ? {
              id: l.targetId,
              title: target.title,
              kind: 'career',
              active: target.status === 'active',
              status: target.status,
            }
          : { id: l.targetId, title: 'Goal in Trash', kind: 'career', active: false }
      }
      const target = data.financialGoals.find((g) => g.id === l.targetId && g.deletedAt === null)
      return target
        ? { id: l.targetId, title: target.title, kind: 'finance', active: true }
        : { id: l.targetId, title: 'Goal in Trash', kind: 'finance', active: false }
    })
  return {
    missionsDone,
    missionsTotal,
    percent: missionsTotal > 0 ? Math.round((missionsDone / missionsTotal) * 100) : 0,
    activeGoals: goals.filter((g) => g.active),
    inactiveGoals: goals.filter((g) => !g.active),
  }
}

export interface LifeGoalRelations {
  subGoals: { id: string; title: string; status: GoalStatus }[]
  missions: { id: string; title: string; status: Mission['status']; scheduledDate: string }[]
  milestones: {
    id: string
    title: string
    status: Milestone['status']
    dueDate: string | null
    quarterId: string
  }[]
  projects: { id: string; title: string; status: Project['status'] }[]
  tasks: {
    id: string
    title: string
    status: ProjectTask['status']
    projectId: string
    projectTitle: string
  }[]
  skills: {
    id: string
    name: string
    currentLevel: SkillLevel
    targetLevel: SkillLevel
    status: Skill['status']
  }[]
}

/**
 * Records that work toward one life goal, grouped for the goal detail screen.
 * Trashed records are ignored. A task whose project is gone names its project
 * as “Project in Trash”.
 */
export function lifeGoalRelations(
  goalId: string,
  data: {
    goals: Pick<StrategicGoal, 'id' | 'title' | 'status' | 'parentId' | 'deletedAt'>[]
    missions: Pick<Mission, 'id' | 'title' | 'status' | 'scheduledDate' | 'strategicGoalId' | 'deletedAt'>[]
    milestones: Pick<Milestone, 'id' | 'title' | 'status' | 'dueDate' | 'quarterId' | 'strategicGoalId' | 'deletedAt'>[]
    projects: Pick<Project, 'id' | 'title' | 'status' | 'strategicGoalId' | 'deletedAt'>[]
    projectTasks: Pick<ProjectTask, 'id' | 'title' | 'status' | 'projectId' | 'strategicGoalId' | 'deletedAt'>[]
    skills: Pick<Skill, 'id' | 'name' | 'currentLevel' | 'targetLevel' | 'status' | 'strategicGoalId' | 'deletedAt'>[]
  },
): LifeGoalRelations {
  const projectTitle = (id: string) =>
    data.projects.find((p) => p.id === id && p.deletedAt === null)?.title ?? 'Project in Trash'
  return {
    subGoals: data.goals
      .filter((g) => g.deletedAt === null && g.parentId === goalId)
      .map((g) => ({ id: g.id, title: g.title, status: g.status })),
    missions: data.missions
      .filter((m) => m.deletedAt === null && m.strategicGoalId === goalId)
      .map((m) => ({ id: m.id, title: m.title, status: m.status, scheduledDate: m.scheduledDate }))
      .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate)),
    milestones: data.milestones
      .filter((m) => m.deletedAt === null && m.strategicGoalId === goalId)
      .map((m) => ({ id: m.id, title: m.title, status: m.status, dueDate: m.dueDate, quarterId: m.quarterId })),
    projects: data.projects
      .filter((p) => p.deletedAt === null && p.strategicGoalId === goalId)
      .map((p) => ({ id: p.id, title: p.title, status: p.status })),
    tasks: data.projectTasks
      .filter((t) => t.deletedAt === null && t.strategicGoalId === goalId)
      .map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        projectId: t.projectId,
        projectTitle: projectTitle(t.projectId),
      })),
    skills: data.skills
      .filter((s) => s.deletedAt === null && s.strategicGoalId === goalId)
      .map((s) => ({
        id: s.id,
        name: s.name,
        currentLevel: s.currentLevel,
        targetLevel: s.targetLevel,
        status: s.status,
      })),
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}
