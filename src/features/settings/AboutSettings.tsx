import { useLiveQuery } from 'dexie-react-hooks'
import { buttonClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { db } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'
import { isNativeApp } from '../../lib/platform'
import { ALL_RELEASES_URL, androidApkUrl } from '../../lib/releases'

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
      {!isNativeApp() ? (
        <div className="mt-4 border-t border-line pt-4">
          <p className="font-medium">ASCEND for Android</p>
          <p className="mt-1 text-muted">
            The same app as an installable file. It keeps its own database on the phone and needs no account.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className={buttonClass('primary')} href={androidApkUrl(__APP_VERSION__)}>
              Download {__APP_VERSION__}
            </a>
            <a className={buttonClass('ghost')} href={ALL_RELEASES_URL} target="_blank" rel="noreferrer">
              All releases
            </a>
          </div>
          <p className="mt-2 text-xs text-muted">
            Android asks you to allow installs from this browser the first time. The file is signed by ASCEND and does
            not come from the Play Store.
          </p>
        </div>
      ) : null}
    </Card>
  )
}
