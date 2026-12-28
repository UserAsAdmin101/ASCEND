import type { Page } from '@playwright/test'
import { SCHEMA_VERSION } from '../../src/database/migrations'

/**
 * Plan tasks A2 and A25: one deterministic dataset and one pinned day.
 *
 * The seed is written into the app's own database after the app has created it,
 * then the page reloads, so the fixture goes through the same stores, indexes and
 * bootstrap the user gets. Nothing here depends on Dexie's internals.
 *
 * The day is a Monday in the same timezone the specs run in, so "today", the week
 * band and the monthly report are identical on every run of every machine.
 */

export const SEED_TODAY = '2026-12-07'
export const SEED_TIME = new Date('2026-12-07T09:30:00+05:30')

const at = (id: string, created = '2026-11-01T05:00:00.000Z') => ({
  id,
  createdAt: created,
  updatedAt: created,
  deletedAt: null,
})

const mission = (id: string, title: string, over: Record<string, unknown> = {}) => ({
  ...at(id),
  title,
  description: '',
  categoryId: null,
  skillId: null,
  templateId: null,
  strategicGoalId: null,
  scheduledDate: SEED_TODAY,
  status: 'planned',
  priority: 'medium',
  estimateMin: 30,
  actualMin: 0,
  completionNotes: '',
  completedAt: null,
  ...over,
})

/**
 * Balances a spec can check by hand, in paise:
 *   Bank 10,000.00 + 5,000.00 income − 1,250.00 expense − 500.00 transfer = 13,250.00
 *   Cash 1,000.00 + 500.00 transfer = 1,500.00
 *   Net worth 14,750.00
 */
const DATASET: Record<string, Record<string, unknown>[]> = {
  profiles: [{ ...at('prof-1'), displayName: 'Asha' }],
  settings: [
    { key: 'displayName', value: 'Asha' },
    { key: 'timezone', value: 'Asia/Kolkata' },
    { key: 'weekStart', value: 1 },
    { key: 'theme', value: 'light' },
    { key: 'density', value: 'comfortable' },
    { key: 'setupDone', value: true },
  ],
  accounts: [
    { ...at('acc-bank'), name: 'HDFC Bank', type: 'bank', openingBalance: 1000000, archived: false, notes: '' },
    { ...at('acc-cash'), name: 'Cash', type: 'cash', openingBalance: 100000, archived: false, notes: '' },
  ],
  transactions: [
    {
      ...at('tx-salary'),
      accountId: 'acc-bank',
      type: 'income',
      amount: 500000,
      date: '2026-12-01',
      categoryId: null,
      paymentMethod: 'Bank transfer',
      description: 'Salary',
      notes: '',
      recurring: true,
      importBatchId: null,
    },
    {
      ...at('tx-groceries'),
      accountId: 'acc-bank',
      type: 'expense',
      amount: 125000,
      date: '2026-12-02',
      categoryId: null,
      paymentMethod: 'UPI',
      description: 'Groceries',
      notes: '',
      recurring: false,
      importBatchId: null,
    },
    {
      ...at('tx-move-out'),
      accountId: 'acc-bank',
      type: 'transfer_out',
      amount: 50000,
      date: '2026-12-03',
      categoryId: null,
      paymentMethod: '',
      description: 'Move to cash',
      notes: '',
      recurring: false,
      importBatchId: null,
    },
    {
      ...at('tx-move-in'),
      accountId: 'acc-cash',
      type: 'transfer_in',
      amount: 50000,
      date: '2026-12-03',
      categoryId: null,
      paymentMethod: '',
      description: 'Move to cash',
      notes: '',
      recurring: false,
      importBatchId: null,
    },
  ],
  transferPairs: [{ ...at('tp-1'), sourceTransactionId: 'tx-move-out', destinationTransactionId: 'tx-move-in' }],
  quarters: [
    {
      ...at('q-2026-4'),
      year: 2026,
      quarter: 4,
      title: 'Depth',
      startDate: '2026-10-01',
      endDate: '2026-12-31',
      objectives: 'Subnetting and OSPF',
      assessmentCriteria: 'Pass a practice exam above 80%',
      status: 'active',
    },
  ],
  milestones: [
    { ...at('ms-1'), quarterId: 'q-2026-4', title: 'Subnetting drills', status: 'done', dueDate: '2026-11-15' },
    {
      ...at('ms-2'),
      quarterId: 'q-2026-4',
      title: 'OSPF lab',
      status: 'todo',
      dueDate: '2026-12-20',
      strategicGoalId: 'sg-1',
    },
  ],
  skills: [
    {
      ...at('sk-1'),
      name: 'Subnetting',
      categoryId: null,
      currentLevel: 3,
      targetLevel: 5,
      status: 'in_progress',
      strategicGoalId: 'sg-1',
    },
  ],
  missions: [
    mission('mis-today-1', 'Subnetting drill', { priority: 'high', strategicGoalId: 'sg-1' }),
    mission('mis-today-2', 'Read OSPF chapter', { priority: 'medium', estimateMin: 45 }),
    mission('mis-today-3', 'Gym: push day', { priority: 'low', estimateMin: 20 }),
    mission('mis-done-today', 'Inbox zero', {
      status: 'completed',
      actualMin: 15,
      completedAt: '2026-12-07T04:00:00.000Z',
    }),
    mission('mis-past-1', 'Plan next week', {
      scheduledDate: '2026-12-05',
      status: 'completed',
      completedAt: '2026-12-05T12:00:00.000Z',
    }),
    mission('mis-past-2', 'Sync with mentor', {
      scheduledDate: '2026-12-04',
      status: 'completed',
      completedAt: '2026-12-04T12:00:00.000Z',
    }),
  ],
  habits: [{ ...at('hb-1'), name: 'Reading', unit: 'minutes', targetPerWeek: 5 }],
  habitLogs: [
    { ...at('hl-1'), habitId: 'hb-1', date: '2026-12-06', amount: 25, notes: '' },
    { ...at('hl-2'), habitId: 'hb-1', date: '2026-12-07', amount: 40, notes: '' },
  ],
  resources: [
    {
      ...at('res-1'),
      title: 'Computer Networking: A Top-Down Approach',
      description: 'Kurose and Ross',
      type: 'book',
      url: '',
      categoryId: null,
      difficulty: 'intermediate',
      status: 'in_progress',
      rating: 4,
      bookmarked: true,
      progressPct: 35,
    },
  ],
  projects: [
    {
      ...at('pr-1'),
      title: 'Home lab for CCNA',
      description: 'Build a small lab to practise routing and switching.',
      status: 'in_progress',
      startDate: '2026-11-10',
      deadline: '2026-12-31',
      repoUrl: '',
      notes: '',
      strategicGoalId: 'sg-1',
    },
  ],
  projectMilestones: [{ ...at('pm-1'), projectId: 'pr-1', milestoneId: 'ms-2' }],
  projectSkills: [{ ...at('ps-1'), projectId: 'pr-1', skillId: 'sk-1' }],
  milestoneSkills: [{ ...at('msk-1'), milestoneId: 'ms-2', skillId: 'sk-1' }],
  projectTasks: [
    {
      ...at('pt-1'),
      projectId: 'pr-1',
      title: 'Configure inter-VLAN routing',
      status: 'todo',
      strategicGoalId: 'sg-1',
    },
  ],
  strategicGoals: [
    {
      ...at('sg-1'),
      title: 'Become a network engineer',
      description: 'Move from help desk to network operations',
      domain: 'career',
      priority: 'high',
      targetDate: '2027-03-31',
      status: 'active',
      successCriteria: 'CCNA certified and one lab project live',
      parentId: null,
    },
  ],
  readingLists: [{ ...at('rl-1'), name: 'Q4 reading', description: 'Before the exam' }],
  readingListItems: [{ ...at('rli-1'), listId: 'rl-1', resourceId: 'res-1', position: 0 }],
  investmentAssets: [
    {
      ...at('asset-1'),
      name: 'Nifty 50 index fund',
      type: 'mutual_fund',
      symbol: 'NIFTYBEES',
      platform: 'Zerodha',
      notes: '',
    },
  ],
}

/** Every route in the app, including the detail routes, which need a seeded id. */
export const ROUTES = [
  '/dashboard',
  '/setup',
  '/career/overview',
  '/career/foundation',
  '/career/networking',
  '/career/goals',
  '/career/goals/sg-1',
  '/career/roadmap',
  `/career/roadmap/${'q-2026-4'}`,
  '/career/skills',
  '/career/projects',
  '/career/projects/pr-1',
  '/missions/today',
  '/missions/upcoming',
  '/missions/recurring',
  '/missions/habits',
  '/missions/history',
  '/missions/mission/mis-today-1',
  '/knowledge',
  '/knowledge/res-1',
  '/knowledge/learn',
  '/knowledge/learn/review',
  '/knowledge/learn/pitch',
  '/knowledge/learn/music',
  '/knowledge/learn/singing',
  '/knowledge/learn/guitar',
  '/knowledge/learn/guitar/open-chords/c-major',
  '/knowledge/learn/guitar/f-major/full-f',
  '/knowledge/learn/singing/ornaments/gamak',
  '/finance/overview',
  '/finance/transactions',
  '/finance/accounts',
  '/finance/investments',
  '/finance/investments/asset-1',
  '/finance/goals',
  '/finance/reports',
  '/analytics/xp',
  '/analytics/career',
  '/analytics/finance',
  '/analytics/habits',
  '/analytics/monthly',
  '/journal',
  `/journal/${SEED_TODAY}`,
  '/settings/profile',
  '/settings/appearance',
  '/settings/backup',
  '/settings/updates',
  '/settings/trash',
  '/settings/storage',
  '/settings/about',
]

/** Clears the seeded data tables and writes the dataset. Settings are merged, not cleared. */
async function writeDataset(page: Page, tables: Record<string, Record<string, unknown>[]>) {
  await page.evaluate(async (payload) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('ascend')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const names = Object.keys(payload)
    const tx = db.transaction(names, 'readwrite')
    for (const name of names) {
      const store = tx.objectStore(name)
      if (name !== 'settings') store.clear()
      for (const row of payload[name]!) store.put(row)
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  }, tables)
}

/** Opens the app, seeds the dataset, pins the clock and reloads into the seeded day. */
export async function openSeeded(page: Page): Promise<void> {
  await page.goto('/dashboard')
  // The app creates its database during bootstrap; wait for the current schema before writing to it.
  await page.waitForFunction(
    (version) =>
      indexedDB.databases().then((all) => all.some((entry) => entry.name === 'ascend' && entry.version === version)),
    SCHEMA_VERSION,
  )
  await page.locator('nav[aria-label="Sections"]').waitFor()
  await writeDataset(page, DATASET)
  await page.clock.install({ time: SEED_TIME })
  await page.reload()
  await page.locator('nav[aria-label="Sections"]').waitFor()
}

/**
 * Collects console errors and uncaught exceptions. Every spec asserts this is
 * empty, which is A2's "no console errors" requirement.
 */
export function watchForErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
