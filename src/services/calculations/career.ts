import { addDays, addMonths, format, getQuarter, getYear, parseISO } from 'date-fns'
import type { Quarter, SkillAssessment, SkillLevel, StudySession } from '../../database/schema'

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

export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}
