import { interviewQuestions } from './interviewPractice'
import { z } from 'zod'
import { db, type AscendDB } from '../database/db'
import { getSetting, setSetting } from '../database/settings'

export const FOUNDATION_KEY = 'careerFoundation.v1'
export const competencies = [
  ['windows', 'Windows support', /\bwindows\b/i],
  ['linux', 'Linux', /\blinux\b/i],
  ['dns', 'DNS', /\bdns\b/i],
  ['tcp-ip', 'TCP/IP', /\btcp\s*\/\s*ip\b/i],
  ['subnetting', 'Subnetting', /\bsubnet(?:s|ting)?\b|\bcidr\b/i],
  ['vlan', 'VLANs', /\bvlans?\b/i],
  ['routing', 'Routing', /\brouting\b/i],
  ['dhcp', 'DHCP', /\bdhcp\b/i],
  ['m365', 'Microsoft 365', /\b(?:microsoft 365|office 365|m365)\b/i],
  ['sql', 'SQL', /\bsql\b/i],
  ['http', 'HTTP / APIs', /\b(?:https?|rest api|apis?)\b/i],
  ['logs', 'Log troubleshooting', /\b(?:logs?|logging)\b/i],
  ['monitoring', 'Monitoring', /\bmonitoring\b/i],
  ['ticketing', 'Ticketing', /\b(?:ticketing|servicenow|jira)\b/i],
] as const

const skillIds = z.enum(competencies.map(([id]) => id) as [string, ...string[]])
const short = z.string().trim().max(160)
const field = short.min(1)
const list = z
  .array(skillIds)
  .max(competencies.length)
  .transform((ids) => [...new Set(ids)])
const profileSchema = z.object({
  name: short,
  currentRole: short,
  education: short,
  location: short,
  workPreference: short,
  desiredTakeHome: short,
  targetRoles: z.array(field).max(12),
  skills: list,
})
const vacancyInput = z.object({
  title: field,
  company: field,
  location: short,
  salary: short,
  url: z
    .string()
    .trim()
    .max(1024)
    .refine((value) => {
      if (!value) return true
      try {
        return ['http:', 'https:'].includes(new URL(value).protocol)
      } catch {
        return false
      }
    }, 'Use an HTTP or HTTPS source URL.'),
  description: z.string().trim().min(1).max(20000),
  required: list,
  preferred: list,
})
export const applicationStages = [
  ['saved', 'Saved · not applied'],
  ['applied', 'Applied'],
  ['interview', 'Interview'],
  ['offer', 'Offer'],
  ['closed', 'Closed'],
] as const
const applicationStage = z.enum(applicationStages.map(([stage]) => stage))
const vacancySchema = vacancyInput.extend({
  id: z.string().min(1),
  savedAt: z.string(),
  applicationStage: applicationStage.optional(),
  interviewAnswers: z.record(z.string().max(40), z.string().max(2000)).optional(),
})
const stateSchema = z.object({ profile: profileSchema, vacancies: z.array(vacancySchema).max(100) })
export type CareerProfile = z.input<typeof profileSchema>
export type VacancyInput = z.input<typeof vacancyInput>
export type CareerVacancy = z.output<typeof vacancySchema>
export const blankProfile: CareerProfile = {
  name: '',
  currentRole: '',
  education: '',
  location: '',
  workPreference: '',
  desiredTakeHome: '',
  targetRoles: [],
  skills: [],
}

export function skillSuggestions(description: string): string[] {
  return competencies.filter(([, , pattern]) => pattern.test(description)).map(([id]) => id)
}

export function compareVacancy(job: CareerVacancy, profile: CareerProfile) {
  const known = new Set(profile.skills)
  return {
    reported: job.required.filter((id) => known.has(id)),
    gaps: job.required.filter((id) => !known.has(id)),
    unassessedPreferred: job.preferred.filter((id) => !known.has(id)),
  }
}

export async function loadFoundation(database: AscendDB = db) {
  const raw: unknown = await getSetting(database, FOUNDATION_KEY, { profile: blankProfile, vacancies: [] })
  return stateSchema.parse(raw)
}

export async function saveCareerProfile(profile: CareerProfile, database: AscendDB = db) {
  const parsed = profileSchema.parse(profile)
  return database.transaction('rw', database.settings, async () => {
    const state = await loadFoundation(database)
    await setSetting(database, FOUNDATION_KEY, { ...state, profile: parsed })
  })
}

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim()

export async function saveVacancy(input: VacancyInput, database: AscendDB = db) {
  const parsed = vacancyInput.parse(input)
  return database.transaction('rw', database.settings, async () => {
    const state = await loadFoundation(database)
    const duplicate = state.vacancies.find(
      (row) =>
        Boolean(parsed.url && row.url && new URL(parsed.url).href === new URL(row.url).href) ||
        (normalize(row.title) === normalize(parsed.title) &&
          normalize(row.company) === normalize(parsed.company) &&
          normalize(row.location) === normalize(parsed.location) &&
          normalize(row.description) === normalize(parsed.description)),
    )
    if (duplicate) throw new Error('This vacancy is already saved.')
    if (state.vacancies.length >= 100) throw new Error('Remove a vacancy before saving another (limit: 100).')
    const vacancy: CareerVacancy = {
      ...parsed,
      preferred: parsed.preferred.filter((id) => !parsed.required.includes(id)),
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
    }
    await setSetting(database, FOUNDATION_KEY, { ...state, vacancies: [vacancy, ...state.vacancies] })
    return vacancy
  })
}

export async function removeVacancy(id: string, database: AscendDB = db) {
  return database.transaction('rw', database.settings, async () => {
    const state = await loadFoundation(database)
    await setSetting(database, FOUNDATION_KEY, { ...state, vacancies: state.vacancies.filter((job) => job.id !== id) })
  })
}

export async function setVacancyStage(id: string, stage: string, database: AscendDB = db) {
  const next = applicationStage.parse(stage)
  return database.transaction('rw', database.settings, async () => {
    const state = await loadFoundation(database)
    if (!state.vacancies.some((job) => job.id === id)) throw new Error('This vacancy is no longer saved.')
    await setSetting(database, FOUNDATION_KEY, {
      ...state,
      vacancies: state.vacancies.map((job) => (job.id === id ? { ...job, applicationStage: next } : job)),
    })
  })
}

export async function saveInterviewAnswer(id: string, questionId: string, answer: string, database: AscendDB = db) {
  const value = z.string().trim().max(2000).parse(answer)
  return database.transaction('rw', database.settings, async () => {
    const state = await loadFoundation(database)
    const job = state.vacancies.find((item) => item.id === id)
    if (!job) throw new Error('This vacancy is no longer saved.')
    if (!interviewQuestions(job.required, job.preferred).some((item) => item.id === questionId)) {
      throw new Error('Choose a question for this vacancy.')
    }
    const interviewAnswers = { ...job.interviewAnswers }
    if (value) interviewAnswers[questionId] = value
    else delete interviewAnswers[questionId]
    await setSetting(database, FOUNDATION_KEY, {
      ...state,
      vacancies: state.vacancies.map((item) => (item.id === id ? { ...item, interviewAnswers } : item)),
    })
  })
}
