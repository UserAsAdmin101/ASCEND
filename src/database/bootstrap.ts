import { type AscendDB, db as defaultDb } from './db'
import { SCHEMA_VERSION } from './migrations'
import { createRepos } from './repositories'
import { todayIn } from '../lib/dates'
import { ensureRecurringInstances } from '../services/recurrence'
import { getSetting, setSetting } from './settings'

const DEFAULT_MISSION_CATEGORIES = [
  'Networking',
  'Cybersecurity',
  'Windows Administration',
  'Cloud/DevOps',
  'Excel',
  'Data Analytics',
  'Japanese',
  'Fitness',
  'Calisthenics',
  'Reading',
  'Guitar',
]

const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Education', 'Family', 'Bills', 'Other']
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Bonus', 'Other income']
const DEFAULT_SKILL_CATEGORIES = [
  'Technical',
  'Infrastructure',
  'Education',
  'Language',
  'Physical',
  'Knowledge',
  'Creative',
]

export interface BootstrapResult {
  theme: 'dark' | 'light'
  persisted: boolean
}

/** Runs once at startup: records versions, seeds configuration (not sample data), asks for durable storage. */
export async function bootstrap(database: AscendDB = defaultDb): Promise<BootstrapResult> {
  await database.open()
  await setSetting(database, 'schemaVersion', SCHEMA_VERSION)
  await setSetting(database, 'appVersion', __APP_VERSION__)

  // Written once: the backup reminder treats the first week of use as settling-in.
  // A fresh install starts with setup open. An install from before guided setup (no setupDone row yet)
  // counts as already set up, so an update never opens setup on its own.
  await database.transaction('rw', database.settings, async () => {
    if (await getSetting<string | null>(database, 'firstUsedAt', null)) {
      if ((await getSetting<boolean | null>(database, 'setupDone', null)) === null) {
        await setSetting(database, 'setupDone', true)
      }
      return
    }
    await setSetting(database, 'firstUsedAt', new Date().toISOString())
    await setSetting(database, 'setupDone', false)
    await setSetting(database, 'tourPending.v1', true)
  })

  await database.transaction('rw', database.settings, database.categories, async () => {
    if (await getSetting(database, 'categoriesSeeded', false)) return
    const repos = createRepos(database)
    for (const name of DEFAULT_MISSION_CATEGORIES) await repos.categories.create({ name, type: 'mission' })
    await setSetting(database, 'categoriesSeeded', true)
  })

  await database.transaction('rw', database.settings, database.categories, async () => {
    if (await getSetting(database, 'skillCategoriesSeeded', false)) return
    const repos = createRepos(database)
    for (const name of DEFAULT_SKILL_CATEGORIES) await repos.categories.create({ name, type: 'skill' })
    await setSetting(database, 'skillCategoriesSeeded', true)
  })

  await database.transaction('rw', database.settings, database.categories, async () => {
    if (await getSetting(database, 'resourceCategoriesSeeded', false)) return
    const repos = createRepos(database)
    for (const name of DEFAULT_MISSION_CATEGORIES) await repos.categories.create({ name, type: 'resource' })
    await setSetting(database, 'resourceCategoriesSeeded', true)
  })

  await database.transaction('rw', database.settings, database.categories, async () => {
    if (await getSetting(database, 'financeCategoriesSeeded', false)) return
    const repos = createRepos(database)
    for (const name of EXPENSE_CATEGORIES) await repos.categories.create({ name, type: 'expense' })
    for (const name of INCOME_CATEGORIES) await repos.categories.create({ name, type: 'income' })
    await setSetting(database, 'financeCategoriesSeeded', true)
  })

  let persisted = false
  try {
    persisted = (await navigator.storage?.persisted?.()) ?? false
    if (!persisted) persisted = (await navigator.storage?.persist?.()) ?? false
  } catch {
    persisted = false
  }
  await setSetting(database, 'storagePersisted', persisted)

  await ensureRecurringInstances(database, todayIn(await getSetting(database, 'timezone', 'Asia/Kolkata')), 7)

  const theme = await getSetting<'dark' | 'light'>(database, 'theme', 'light')
  return { theme, persisted }
}
