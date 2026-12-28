import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createBackup } from '../../src/services/backup/backup'
import {
  blankProfile,
  compareVacancy,
  FOUNDATION_KEY,
  loadFoundation,
  removeVacancy,
  saveCareerProfile,
  saveVacancy,
  saveInterviewAnswer,
  setVacancyStage,
  skillSuggestions,
} from '../../src/services/careerFoundation'

let db: AscendDB
const job = {
  title: 'Network Support Engineer',
  company: 'Sample Networks',
  location: 'Delhi NCR',
  salary: '',
  url: '',
  description: 'DNS and VLANs required. Linux preferred.',
  required: ['dns', 'vlan'],
  preferred: ['linux'],
}
beforeEach(async () => {
  db = new AscendDB('career-foundation-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('captures a local profile and compares required and preferred skills without inventing salary', async () => {
  expect((await loadFoundation(db)).profile).toEqual(blankProfile)
  await saveCareerProfile(
    { ...blankProfile, education: 'BA Computer Application, DU SOL (pursuing)', skills: ['dns'] },
    db,
  )
  const saved = await saveVacancy(job, db)
  expect(skillSuggestions(job.description)).toEqual(['linux', 'dns', 'vlan'])
  expect(saved.salary).toBe('')
  expect(compareVacancy(saved, (await loadFoundation(db)).profile)).toEqual({
    reported: ['dns'],
    gaps: ['vlan'],
    unassessedPreferred: ['linux'],
  })
  expect((await createBackup(db)).tables.settings).toContainEqual(expect.objectContaining({ key: FOUNDATION_KEY }))
  expect(await db.missions.count()).toBe(0)
})

it('rejects unsafe source URLs and concurrent duplicate saves', async () => {
  await expect(saveVacancy({ ...job, url: 'javascript:alert(1)' }, db)).rejects.toThrow()
  const outcomes = await Promise.allSettled([
    saveVacancy(job, db),
    saveVacancy({ ...job, title: ' NETWORK SUPPORT ENGINEER ' }, db),
  ])
  expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
  const [saved] = (await loadFoundation(db)).vacancies
  expect(saved).toBeDefined()
  await removeVacancy(saved!.id, db)
  expect((await loadFoundation(db)).vacancies).toEqual([])
})

it('tracks application stages locally without changing the saved vacancy or creating a mission', async () => {
  const saved = await saveVacancy(job, db)
  expect((await loadFoundation(db)).vacancies[0]?.applicationStage).toBeUndefined()
  await setVacancyStage(saved.id, 'applied', db)
  await expect(loadFoundation(db)).resolves.toMatchObject({
    vacancies: [{ ...saved, applicationStage: 'applied' }],
  })
  await expect(setVacancyStage(saved.id, 'submitted automatically', db)).rejects.toThrow()
  await expect(setVacancyStage('not-found', 'offer', db)).rejects.toThrow('no longer saved')
  await setVacancyStage(saved.id, 'interview', db)
  expect((await loadFoundation(db)).vacancies[0]?.applicationStage).toBe('interview')
  expect(await db.missions.count()).toBe(0)
})

it('stores only answers to relevant questions and preserves vacancy and tracker state', async () => {
  const saved = await saveVacancy(job, db)
  await setVacancyStage(saved.id, 'interview', db)
  await saveInterviewAnswer(saved.id, 'dns', '  Check DNS against a working resolver.  ', db)
  await saveInterviewAnswer(saved.id, 'vlan', 'Compare the switch port assignment.', db)
  await expect(saveInterviewAnswer(saved.id, 'sql', 'Not relevant here.', db)).rejects.toThrow('Choose a question')
  await expect(saveInterviewAnswer(saved.id, 'dns', 'x'.repeat(2001), db)).rejects.toThrow()
  expect((await loadFoundation(db)).vacancies[0]).toMatchObject({
    id: saved.id,
    applicationStage: 'interview',
    interviewAnswers: {
      dns: 'Check DNS against a working resolver.',
      vlan: 'Compare the switch port assignment.',
    },
  })
  await saveInterviewAnswer(saved.id, 'dns', '', db)
  expect((await loadFoundation(db)).vacancies[0]?.interviewAnswers).toEqual({
    vlan: 'Compare the switch port assignment.',
  })
})
