import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { db } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'
import { setSetting } from '../../database/settings'

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`

/** What the browser actually said, not what we asked for. */
type Persistence = 'checking' | 'granted' | 'refused' | 'unsupported'

const EXPLANATION: Record<Exclude<Persistence, 'checking'>, string> = {
  granted:
    'The browser has granted it, so this data will not be cleared to free up space. Backups are still the only protection against a cleared profile or a lost device.',
  refused:
    'The browser has not granted it, so it may clear this data when the device runs low on space. It decides by itself, usually after an app is installed or used regularly; asking again is a request, not a guarantee.',
  unsupported: 'This browser does not report persistent storage, so ASCEND cannot tell. Keep regular backups.',
}

export function StorageSettings() {
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null)
  const [persistence, setPersistence] = useState<Persistence>('checking')
  const [asked, setAsked] = useState(false)
  const counts = useLiveQuery(async () => {
    const entries = await Promise.all(db.tables.map(async (t) => [t.name, await t.count()] as const))
    return entries.filter(([, n]) => n > 0)
  }, [])

  /** What the browser says right now; a failure to answer is not a grant. */
  async function readPersistence(): Promise<Persistence> {
    try {
      return (await navigator.storage.persisted()) ? 'granted' : 'refused'
    } catch {
      return 'unsupported'
    }
  }

  async function checkPersistence() {
    setPersistence(await readPersistence())
  }

  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => setUsage({ used: e.usage ?? 0, quota: e.quota ?? 0 }))
    void (async () => {
      try {
        setPersistence((await navigator.storage.persisted()) ? 'granted' : 'refused')
      } catch {
        setPersistence('unsupported')
      }
    })()
  }, [])

  async function requestPersist() {
    setAsked(true)
    let granted = false
    try {
      granted = (await navigator.storage?.persist?.()) ?? false
    } catch {
      granted = false
    }
    setPersistence(granted ? 'granted' : 'refused')
    await setSetting(db, 'storagePersisted', granted)
  }

  return (
    <>
      <Card>
        <CardHeader title="Browser storage" />
        <dl className="num grid grid-cols-[160px_1fr] gap-y-2">
          <dt className="text-muted">Used</dt>
          <dd>{usage ? `${mb(usage.used)} of ${mb(usage.quota)} available` : 'Unavailable'}</dd>
          <dt className="text-muted">Granted by the browser</dt>
          <dd>
            {persistence === 'checking'
              ? 'Checking…'
              : persistence === 'granted'
                ? 'Yes'
                : persistence === 'refused'
                  ? 'No'
                  : 'Cannot be reported'}
          </dd>
        </dl>

        <p className={`mt-3 ${persistence === 'refused' ? 'text-warning' : 'text-muted'}`}>
          {persistence === 'checking' ? '' : EXPLANATION[persistence]}
        </p>

        {asked && persistence === 'refused' ? (
          <p role="status" className="mt-2 text-xs text-muted">
            The browser declined the request. Installing ASCEND as an app and using it for a while usually changes that
            answer.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {persistence === 'refused' ? (
            <Button variant="primary" onClick={() => void requestPersist()}>
              {asked ? 'Ask the browser again' : 'Ask browser to protect data'}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => void checkPersistence()}>
            Check again
          </Button>
        </div>

        <p className="mt-4 text-muted">
          Data in the browser is not encrypted. Anyone using this Windows account and browser profile can read it.
          Backups can be password-protected from Backup and restore.
        </p>
      </Card>
      <Card>
        <CardHeader title="Records" />
        {counts ? (
          counts.length ? (
            <ul className="num grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3">
              {counts.map(([name, n]) => (
                <li key={name} className="flex justify-between">
                  <span className="text-muted">{name}</span>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No records yet.</p>
          )
        ) : null}
        <p className="mt-3 text-xs text-muted">Counts include items in Trash. Schema version {SCHEMA_VERSION}.</p>
      </Card>
    </>
  )
}
