import { FOUNDATION_KEY, blankProfile } from '../services/careerFoundation'
import { addDays } from 'date-fns'
import { db, type AscendDB } from './db'
import { createRepos } from './repositories'
import { getSetting, setSetting } from './settings'
import { localDate } from '../lib/dates'
import { COMPASS_KEY, PRACTICES } from '../services/careerCompass'
import { awardMissionCompletionXp } from '../services/xpLedger'
import { recordXpAdjustment } from '../services/xpJournal'
import { newId } from '../lib/ids'

/** Disposable records, never merged with a normal ASCEND database. */
export async function seedDemoPreview(database: AscendDB = db, now = new Date()) {
  if (database.name !== 'ascend-demo-preview') throw new Error('Demo requires its own database.')
  const repos = createRepos(database)
  const today = localDate(now)
  const yesterday = localDate(addDays(now, -1))
  await database.transaction(
    'rw',
    [
      database.settings,
      database.categories,
      database.careerGoals,
      database.missions,
      database.projects,
      database.projectTasks,
      database.accounts,
      database.transactions,
      database.journalEntries,
    ],
    async () => {
      if (await getSetting(database, 'demoPreviewSeeded', false)) return
      const fitness = (await repos.categories.list()).find(
        (category) => category.name === 'Fitness' && category.type === 'mission',
      )
      const goal = await repos.careerGoals.create({
        title: 'Demo: Move into an infrastructure support role',
        status: 'active',
        targetDate: null,
        notes: 'Fictional goal for exploring Application Support, NOC, and Sysadmin.',
      })
      const base = {
        description: '',
        categoryId: null,
        skillId: null,
        templateId: null,
        strategicGoalId: null,
        scheduledDate: today,
        status: 'planned',
        priority: 'medium',
        estimateMin: 20,
        actualMin: 0,
        completionNotes: '',
        completedAt: null,
      } as const
      const practice = PRACTICES[0]
      const proof = await repos.missions.create({
        ...base,
        title: practice.title,
        description: practice.proof,
        scheduledDate: yesterday,
        status: 'completed',
        actualMin: 20,
        completionNotes: 'Compared two DNS lookup results and documented the fix.',
        completedAt: addDays(now, -1).toISOString(),
      })
      await repos.missions.create({
        ...base,
        title: 'Demo: Review yesterday’s support notes',
        scheduledDate: yesterday,
        estimateMin: 15,
      })
      await repos.missions.create({
        ...base,
        title: 'Demo: 30-minute exercise',
        categoryId: fitness?.id ?? null,
        status: 'completed',
        estimateMin: null,
        actualMin: 30,
        completedAt: now.toISOString(),
      })
      const project = await repos.projects.create({
        title: 'Demo: Windows and Linux support lab',
        description: 'A fictional lab project.',
        status: 'in_progress',
        startDate: yesterday,
        deadline: null,
        repoUrl: '',
        notes: '',
      })
      await repos.projectTasks.create({ projectId: project.id, title: 'Demo: Capture a startup error', status: 'todo' })
      const account = await repos.accounts.create({
        name: 'Demo Wallet',
        type: 'cash',
        openingBalance: 100000,
        archived: false,
        notes: 'Fictional money.',
      })
      await repos.transactions.create({
        accountId: account.id,
        type: 'expense',
        amount: 9000,
        date: today,
        categoryId: null,
        paymentMethod: 'Cash',
        description: 'Demo: Bus fare',
        notes: '',
        recurring: false,
        importBatchId: null,
      })
      await repos.journalEntries.create({
        date: today,
        type: 'daily',
        title: 'Demo: What I learned today',
        content: 'Check the actual error before reinstalling the app.',
        prompts: {},
        tags: ['lesson'],
      })
      await setSetting(database, 'setupDone', true)
      await setSetting(database, 'displayName', 'Demo Explorer')
      await setSetting(database, 'careerCompassFocus', goal.id)
      await setSetting(database, COMPASS_KEY, [{ focus: goal.id, practice: practice.id, missionId: proof.id }])
      await setSetting(database, 'careerCompassSignals:' + goal.id, [
        { kind: 'Application sent', date: yesterday },
        { kind: 'Recruiter reply', date: today },
      ])
      await setSetting(database, 'demoPreviewSeeded', true)
    },
  )
  await database.transaction('rw', database.settings, database.missions, database.xpEvents, async () => {
    if (await getSetting(database, 'demoPreviewXpSeeded', false)) return
    const records = await repos.missions.list()
    for (const mission of records) {
      const isSample =
        mission.title === 'Demo: 30-minute exercise' ||
        (mission.title === PRACTICES[0].title &&
          mission.completionNotes === 'Compared two DNS lookup results and documented the fix.')
      if (isSample && mission.status === 'completed' && mission.completedAt) {
        await awardMissionCompletionXp(mission, mission.completedAt, database)
      }
    }
    const warmup = [
      'Write a support ticket',
      'Review a Windows event log',
      'Practice reading an IP configuration',
      'Document a printer check',
      'Draft an onboarding checklist',
      'Review a sample HTTP response',
      'Organise lab notes',
    ]
    for (const [index, title] of warmup.entries()) {
      const date = addDays(now, -8 + index)
      const mission = await repos.missions.create({
        title: 'Demo: ' + title,
        description: 'Fictional practice history for the XP preview.',
        categoryId: null,
        skillId: null,
        templateId: null,
        strategicGoalId: null,
        scheduledDate: localDate(date),
        status: 'completed',
        priority: 'medium',
        estimateMin: 15,
        actualMin: 15,
        completionNotes: 'Sample completion.',
        completedAt: date.toISOString(),
      })
      await awardMissionCompletionXp(mission, date.toISOString(), database)
    }
    await recordXpAdjustment(-5, 'Demo: Corrected a double-counted practice entry.', newId(), database)
    await setSetting(database, 'demoPreviewXpSeeded', true)
  })
  await database.transaction('rw', database.settings, async () => {
    if (await getSetting(database, 'demoCareerFoundationSeeded', false)) return
    if (!(await database.settings.get(FOUNDATION_KEY))) {
      await setSetting(database, FOUNDATION_KEY, {
        profile: {
          ...blankProfile,
          name: 'Demo Explorer',
          currentRole: 'IT Support Associate',
          location: 'Delhi NCR',
          targetRoles: ['Network Support Engineer', 'Application Support'],
          skills: ['windows', 'dns'],
        },
        vacancies: [
          {
            id: 'demo-network-support',
            title: 'Network Support Engineer',
            company: 'Fictional Sample Networks',
            location: 'Delhi NCR',
            salary: '',
            url: '',
            savedAt: now.toISOString(),
            description: 'Demo listing only. DNS and VLAN knowledge are required. Linux is preferred.',
            required: ['dns', 'vlan'],
            preferred: ['linux'],
          },
        ],
      })
    }
    await setSetting(database, 'demoCareerFoundationSeeded', true)
  })
}
