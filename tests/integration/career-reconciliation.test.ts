import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { getSetting, setSetting } from '../../src/database/settings'
import { createBackup, restoreBackup, validateBackup } from '../../src/services/backup/backup'
import { blankProfile, FOUNDATION_KEY, loadFoundation } from '../../src/services/careerFoundation'
import {
  loadNetworkAcademy,
  NETWORK_ACADEMY_KEY,
  saveNetworkAssessment,
  scheduleNetworkLab,
} from '../../src/services/networkAcademy'
import { finishMission } from '../../src/services/missionActions'
import { xpTotal } from '../../src/services/xpLedger'

let db: AscendDB
beforeEach(async () => {
  db = new AscendDB('career-reconciliation-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('retains the original Career Foundation keys, lab IDs, evidence and linked XP across a backup round trip', async () => {
  const originalProfile = { ...blankProfile, currentRole: 'Fictional Support Intern', skills: ['dns'] }
  const originalVacancy = {
    id: 'legacy-vacancy-id',
    title: 'Fictional Junior NOC',
    company: 'Sample Networks',
    location: '',
    salary: '',
    url: '',
    description: 'DNS required, Linux preferred.',
    required: ['dns'],
    preferred: ['linux'],
    savedAt: '2026-12-20T00:00:00.000Z',
    applicationStage: 'interview',
    interviewAnswers: { dns: 'Check name resolution against a known resolver.' },
  }
  await setSetting(db, FOUNDATION_KEY, { profile: originalProfile, vacancies: [originalVacancy] })
  const mission = await scheduleNetworkLab('vlan', '2026-12-20', db)
  const proof = 'The fictional support device belongs in VLAN 20 after checking the access port assignment.'
  await saveNetworkAssessment('vlan', '20', proof, db)
  await finishMission(mission, { minutes: 18, notes: 'Fictional lab practice' }, db)
  const originalAcademy = await loadNetworkAcademy(db)
  const backup = await createBackup(db)
  const validated = await validateBackup(backup, db)
  expect(validated.ok).toBe(true)
  if (!validated.ok) throw new Error('Invalid backup')
  await restoreBackup(db, validated.backup)
  expect(await loadFoundation(db)).toEqual({ profile: originalProfile, vacancies: [originalVacancy] })
  expect(await getSetting(db, NETWORK_ACADEMY_KEY, {})).toEqual(originalAcademy)
  expect((await loadNetworkAcademy(db)).vlan?.proof).toBe(proof)
  expect((await scheduleNetworkLab('vlan', '2026-12-21', db)).id).toBe(mission.id)
  expect(await xpTotal(db)).toBe(10)
  expect(await db.xpEvents.count()).toBe(1)
})
