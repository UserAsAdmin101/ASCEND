import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { db } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'
import { setSetting } from '../../database/settings'

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`

export function StorageSettings() {
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const counts = useLiveQuery(async () => {
    const entries = await Promise.all(db.tables.map(async (t) => [t.name, await t.count()] as const))
    return entries.filter(([, n]) => n > 0)
  }, [])

  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => setUsage({ used: e.usage ?? 0, quota: e.quota ?? 0 }))
    void navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  async function requestPersist() {
    const ok = (await navigator.storage?.persist?.()) ?? false
    setPersisted(ok)
    await setSetting(db, 'storagePersisted', ok)
  }

  return (
    <>
      <Card>
        <CardHeader title="Browser storage" />
        <dl className="num grid grid-cols-[160px_1fr] gap-y-2">
          <dt className="text-muted">Used</dt>
          <dd>{usage ? `${mb(usage.used)} of ${mb(usage.quota)} available` : 'Unavailable'}</dd>
          <dt className="text-muted">Protected from clean-up</dt>
          <dd>{persisted === null ? 'Unknown' : persisted ? 'Yes' : 'No'}</dd>
        </dl>
        {persisted === false ? (
          <div className="mt-4">
            <p className="mb-3 text-warning">
              The browser may clear this data if the device runs low on space. Make regular backups, and ask the browser
              to protect it.
            </p>
            <Button onClick={() => void requestPersist()}>Ask browser to protect data</Button>
          </div>
        ) : null}
        <p className="mt-4 text-muted">
          Data in the browser is not encrypted. Anyone using this Windows account and browser profile can read it.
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
