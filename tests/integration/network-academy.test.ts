import { afterEach, beforeEach, expect, it } from 'vitest'
import { AscendDB } from '../../src/database/db'
import { createRepos } from '../../src/database/repositories'
import { networkLabs } from '../../src/features/career/networkLabs'
import { finishMission, rescheduleMission } from '../../src/services/missionActions'
import {
  loadNetworkAcademy,
  recommendedNetworkLabs,
  saveNetworkAssessment,
  scheduleNetworkLab,
} from '../../src/services/networkAcademy'
import { xpTotal } from '../../src/services/xpLedger'

let db: AscendDB
const today = '2026-12-20'
const evidence = 'The sample Support device belongs on VLAN 20. Verify matching access ports in the diagram.'
beforeEach(async () => {
  db = new AscendDB('network-academy-test')
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

it('has thirty unique labs and valid earlier prerequisites', () => {
  expect(networkLabs).toHaveLength(30)
  expect(new Set(networkLabs.map((lab) => lab.id)).size).toBe(30)
  for (const lab of networkLabs) {
    expect(lab.minutes).toBeGreaterThanOrEqual(15)
    expect(lab.minutes).toBeLessThanOrEqual(30)
    for (const id of lab.prerequisites) expect(networkLabs.find((entry) => entry.id === id)?.day).toBeLessThan(lab.day)
  }
  expect(recommendedNetworkLabs(['vlan'], {})[0]?.id).toBe('vlan')
})

it('preserves its mission link on reschedule, assesses once, and awards only ordinary completion XP', async () => {
  await expect(scheduleNetworkLab('vlan-trunk', today, db)).rejects.toThrow(/prerequisite/)
  expect(await db.missions.count()).toBe(0)
  const both = await Promise.all([scheduleNetworkLab('vlan', today, db), scheduleNetworkLab('vlan', today, db)])
  expect(both[0].id).toBe(both[1].id)
  const mission = both[0]
  await rescheduleMission(mission, '2026-12-21', db)
  const linked = (await loadNetworkAcademy(db)).vlan!
  expect(linked.missionId).not.toBe(mission.id)
  const replacement = await createRepos(db).missions.get(linked.missionId)
  expect(replacement?.scheduledDate).toBe('2026-12-21')
  await expect(saveNetworkAssessment('vlan', '10', evidence, db)).rejects.toThrow(/Not quite/)
  await saveNetworkAssessment('vlan', '20', evidence, db)
  await saveNetworkAssessment('vlan', '20', 'Second entry should not replace the original proof.', db)
  expect((await loadNetworkAcademy(db)).vlan?.proof).toBe(evidence)
  expect(await xpTotal(db)).toBe(0)
  expect(recommendedNetworkLabs(['vlan'], await loadNetworkAcademy(db))[0]?.id).toBe('vlan-trunk')
  await finishMission(replacement!, { minutes: 18, notes: 'Simulated lab' }, db)
  await finishMission(replacement!, { minutes: 18, notes: 'Simulated lab' }, db)
  expect(await xpTotal(db)).toBe(10)
  expect(await db.xpEvents.count()).toBe(1)
})
