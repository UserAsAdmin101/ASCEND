import { useLiveQuery } from 'dexie-react-hooks'
import { Card, CardHeader } from '../../components/ui/Card'
import { db } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'

export function AboutSettings() {
  const stored = useLiveQuery(
    async () => ({
      schema: (await db.settings.get('schemaVersion'))?.value as number | undefined,
      app: (await db.settings.get('appVersion'))?.value as string | undefined,
    }),
    [],
  )
  return (
    <Card>
      <CardHeader title="About ASCEND" />
      <dl className="num grid grid-cols-[160px_1fr] gap-y-2">
        <dt className="text-muted">App version</dt>
        <dd>{__APP_VERSION__}</dd>
        <dt className="text-muted">Schema version</dt>
        <dd>{SCHEMA_VERSION}</dd>
        <dt className="text-muted">Database last opened by</dt>
        <dd>{stored?.app ? `${stored.app} (schema ${stored.schema})` : '—'}</dd>
      </dl>
      <p className="mt-4 text-muted">
        A local-first personal operating system for career, money, learning and growth. Your data stays in this browser.
      </p>
    </Card>
  )
}
