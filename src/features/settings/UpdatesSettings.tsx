import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { db } from '../../database/db'
import { SCHEMA_VERSION } from '../../database/migrations'
import { useSetting } from '../../hooks/useSetting'
import { isNativeApp } from '../../lib/platform'
import { restoreBackup, validateBackup } from '../../services/backup/backup'
import {
  UPDATE_KEYS,
  apkInstallMessage,
  apkPromptOffer,
  applyPendingUpdate,
  clearSkippedVersion,
  defaultManifestUrl,
  installApkUpdate,
  runUpdateCheck,
  type AvailableApk,
  type LastResult,
  type PendingBundle,
  type SkippedVersion,
  type UpdateOutcome,
} from '../../services/update'
import { deleteSnapshot, listSnapshots, readSnapshot } from '../../services/update/snapshot'
import {
  APK_NOTIFICATIONS_KEY,
  maybePostApkNotification,
  requestApkNotificationPermission,
} from '../../services/update/apkNotifications'
import { loadAppIdentity } from '../../services/update/native'

/**
 * Settings → Updates. The only place the update system is visible: the check
 * itself is silent, and the toast says when a bundle is ready.
 */

const STATUS_TEXT: Record<LastResult['status'], string> = {
  'up-to-date': 'ASCEND is up to date.',
  ready: 'An update is downloaded and will apply the next time you open ASCEND.',
  'needs-apk': 'This release needs a newer Android app. Install the full APK below.',
  refused: 'This release would lower the database version, so it was refused.',
  skipped: 'This release is skipped because it did not start after an update.',
  failed: 'The last check did not finish. Nothing was changed.',
}

function describe(outcome: UpdateOutcome | null, last: LastResult | null): string {
  if (outcome) {
    switch (outcome.status) {
      case 'unsupported':
        return 'Updates apply to the Android app. This browser copy updates by reloading the page.'
      case 'no-source':
        return 'No release address is set yet, so ASCEND cannot look for updates.'
      case 'disabled':
        return 'Automatic updates are off. Use "Check now" to look for one.'
      case 'throttled':
        return `Checked recently. The next automatic check is after ${new Date(outcome.nextAt).toLocaleString()}.`
      case 'waiting-for-network':
        return 'Waiting for Wi-Fi. The update will download on a Wi-Fi network.'
      case 'up-to-date':
        return `ASCEND is up to date (${outcome.version}).`
      case 'ready':
        return `Version ${outcome.version} is downloaded. It applies the next time you open ASCEND.`
      case 'needs-apk':
        return `Version ${outcome.version} needs a newer Android app. Install the full APK below.`
      case 'refused':
        return `Version ${outcome.version} uses an older database than this app, so it was refused.`
      case 'skipped':
        return `Version ${outcome.version} is skipped: it did not start after an update. A newer release will be offered.`
      case 'failed':
        return outcome.message
    }
  }
  if (last) {
    const suffix = last.version ? ` (${last.version})` : ''
    return `${STATUS_TEXT[last.status]}${suffix}${last.message ? ` ${last.message}` : ''} Checked ${new Date(last.at).toLocaleString()}.`
  }
  return 'ASCEND has not checked for updates on this device yet.'
}

export function UpdatesSettings() {
  const [manifestUrl, setManifestUrl] = useSetting<string>(UPDATE_KEYS.url, defaultManifestUrl())
  const [auto, setAuto] = useSetting<boolean>(UPDATE_KEYS.auto, true)
  const [wifiOnly, setWifiOnly] = useSetting<boolean>(UPDATE_KEYS.wifiOnly, true)
  const [hidden, setHidden] = useSetting(UPDATE_KEYS.hideBanner, false)
  const [apkNotifications, setApkNotifications] = useSetting(APK_NOTIFICATIONS_KEY, false)
  const [changingNotifications, setChangingNotifications] = useState(false)
  // The typed address is a draft until Save: no effect copies the stored value
  // back into state, so the field cannot fight the user.
  const [urlDraft, setUrlDraft] = useState<string | null>(null)
  const shownUrl = urlDraft ?? manifestUrl
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<UpdateOutcome | null>(null)
  const [message, setMessage] = useState('')
  const [snapshots, setSnapshots] = useState<string[]>([])
  const [restoreTarget, setRestoreTarget] = useState<string | null>(null)

  const pending = useLiveQuery(
    async () => ((await db.settings.get(UPDATE_KEYS.ready))?.value ?? null) as PendingBundle | null,
    [],
    null,
  )
  const apk = useLiveQuery(
    async () => ((await db.settings.get(UPDATE_KEYS.apk))?.value ?? null) as AvailableApk | null,
    [],
    null,
  )
  const last = useLiveQuery(
    async () => ((await db.settings.get(UPDATE_KEYS.lastResult))?.value ?? null) as LastResult | null,
    [],
    null,
  )
  const lastCheckedAt = useLiveQuery(
    async () => ((await db.settings.get(UPDATE_KEYS.lastCheckedAt))?.value ?? null) as string | null,
    [],
    null,
  )
  const skipped = useLiveQuery(
    async () => ((await db.settings.get(UPDATE_KEYS.skipped))?.value ?? null) as SkippedVersion | null,
    [],
    null,
  )

  useEffect(() => {
    void listSnapshots().then(setSnapshots)
  }, [pending])

  async function check() {
    setBusy(true)
    setMessage('')
    try {
      setOutcome(await runUpdateCheck({ force: true }))
    } finally {
      setBusy(false)
    }
  }

  async function clearSkip() {
    setOutcome(null)
    await clearSkippedVersion()
    setMessage('The skipped version will be offered again on the next check.')
  }

  async function restart() {
    setMessage('')
    const applied = await applyPendingUpdate()
    if (!applied) setMessage('The update is still waiting. Close ASCEND and open it again to apply it.')
  }

  async function installApk() {
    setBusy(true)
    setMessage('')
    try {
      setMessage(apkInstallMessage(await installApkUpdate(db, apk ?? undefined)))
    } finally {
      setBusy(false)
    }
  }

  async function toggleApkNotifications() {
    setChangingNotifications(true)
    setMessage('')
    try {
      if (apkNotifications) {
        await setApkNotifications(false)
        setMessage('Android update notifications are off.')
        return
      }
      const permission = await requestApkNotificationPermission()
      if (permission !== 'allowed') {
        setMessage(
          permission === 'unsupported'
            ? 'Android notification support needs a newer app build.'
            : 'Notification permission is off. You can allow it in Android Settings.',
        )
        return
      }
      await setApkNotifications(true)
      setMessage('Android update notifications are on.')
      const offer = apkPromptOffer(apk, last, await loadAppIdentity().catch(() => null), null)
      if (offer) await maybePostApkNotification(db, offer)
    } catch {
      setMessage('The notification preference could not be saved.')
    } finally {
      setChangingNotifications(false)
    }
  }

  async function restore() {
    if (!restoreTarget) return
    setMessage('')
    try {
      const snapshot = await readSnapshot(restoreTarget)
      if (!snapshot) throw new Error('The saved copy could not be read.')
      const result = await validateBackup(snapshot, db)
      if (!result.ok) throw new Error(result.errors[0] ?? 'The saved copy is not valid.')
      await restoreBackup(db, result.backup)
      setMessage('The data saved before that update is back. Reload the app to see it.')
      setSnapshots(await listSnapshots())
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The saved copy could not be restored.')
    } finally {
      setRestoreTarget(null)
    }
  }

  return (
    <>
      <Card>
        <CardHeader title="Updates" />
        <dl className="num grid grid-cols-[160px_1fr] gap-y-2">
          <dt className="text-muted">App version</dt>
          <dd>{__APP_VERSION__}</dd>
          <dt className="text-muted">Database schema</dt>
          <dd>{SCHEMA_VERSION}</dd>
          <dt className="text-muted">Last check</dt>
          <dd>{lastCheckedAt ? new Date(lastCheckedAt).toLocaleString() : 'Never'}</dd>
        </dl>

        <p role="status" className="mt-4 border border-line bg-bg p-3 text-[13px]">
          {describe(outcome, last)}
        </p>

        {skipped ? (
          <div className="mt-3 border border-line p-3">
            <p className="text-[13px]">
              Version <span className="mono">{skipped.version}</span> did not start after an update, so ASCEND went back
              to the previous version and skips this one. It will not be downloaded again until a newer release appears.
            </p>
            <p className="mt-1 text-xs text-muted">Skipped {new Date(skipped.at).toLocaleString()}.</p>
            <Button variant="ghost" className="mt-2" disabled={busy} onClick={() => void clearSkip()}>
              Clear
            </Button>
          </div>
        ) : null}

        {pending?.notes.length ? (
          <div className="mt-3">
            <p className="label mb-1.5 block">What changed in {pending.version}</p>
            <ul className="list-disc space-y-1 pl-5 text-[13px]">
              {pending.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {apk?.notes.length ? (
          <div className="mt-3">
            <p className="label mb-1.5 block">What changed in {apk.version}</p>
            <ul className="list-disc space-y-1 pl-5 text-[13px]">
              {apk.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" disabled={busy} onClick={() => void check()}>
            {busy ? 'Checking…' : 'Check now'}
          </Button>
          {pending ? (
            <Button disabled={busy} onClick={() => void restart()}>
              Restart now
            </Button>
          ) : null}
          {apk && isNativeApp() ? (
            <Button variant="primary" disabled={busy} onClick={() => void installApk()}>
              Install {apk.version}
            </Button>
          ) : null}
        </div>

        {message ? (
          <p role="status" className="mt-3 text-[13px] text-accent-text">
            {message}
          </p>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Update settings" />
        {isNativeApp() ? (
          <div className="mb-4 border border-line p-3">
            <label className="flex gap-2 items-center font-medium">
              <input
                type="checkbox"
                checked={hidden}
                onChange={(e) =>
                  void setHidden(e.target.checked).catch(() => setMessage('Could not save this preference.'))
                }
              />
              Hide in-app APK update banner
            </label>
            <p className="mt-1 mb-4 text-xs text-muted">
              Updates remain available here. Android installation and Play Protect prompts are controlled by your phone.
            </p>
            <p className="font-medium">Android update notifications</p>
            <p className="mt-1 text-xs text-muted">
              Show an Android notification when ASCEND finds a new APK. Nothing downloads until you choose it.
            </p>
            <Button className="mt-2" disabled={changingNotifications} onClick={() => void toggleApkNotifications()}>
              {apkNotifications ? 'Turn off Android update notifications' : 'Enable Android update notifications'}
            </Button>
          </div>
        ) : null}
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-0.5" checked={auto} onChange={(e) => void setAuto(e.target.checked)} />
          <span>
            <span className="font-medium">Update automatically</span>
            <span className="block text-xs text-muted">
              Checks when ASCEND starts and when it comes back to the front, at most once every six hours. A downloaded
              update applies the next time the app is opened, never in the middle of a task.
            </span>
          </span>
        </label>
        <label className="mt-3 flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={wifiOnly}
            onChange={(e) => void setWifiOnly(e.target.checked)}
          />
          <span>
            <span className="font-medium">Download on Wi-Fi only</span>
            <span className="block text-xs text-muted">
              When the connection says it is metered, the check still runs but the download waits.
            </span>
          </span>
        </label>

        <div className="mt-4">
          <label className="block max-w-xl">
            <span className="label mb-1.5 block">Release address</span>
            <input
              className={inputClass}
              type="url"
              inputMode="url"
              spellCheck={false}
              value={shownUrl}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://github.com/<you>/ascend-releases/releases/latest/download/latest.json"
            />
          </label>
          <p className="mt-1.5 text-xs text-muted">
            The public releases repository, not the Vercel site: the site is behind a login and the app cannot read it.
          </p>
          <Button
            className="mt-2"
            onClick={() => {
              const next = (urlDraft ?? manifestUrl).trim()
              void setManifestUrl(next.startsWith('https://') ? next : '')
              setUrlDraft(null)
              setMessage(next.startsWith('https://') ? 'Release address saved.' : 'Use an https address.')
            }}
          >
            Save address
          </Button>
        </div>
      </Card>

      {snapshots.length ? (
        <Card>
          <CardHeader title="Data saved before an update" />
          <p className="text-muted">
            A copy is taken before an update raises the database version. Keep the last two, in case a migration needs
            undoing.
          </p>
          <ul className="mt-3 space-y-2">
            {snapshots.map((name) => (
              <li key={name} className="flex flex-wrap items-center justify-between gap-2 border border-line p-2">
                <span className="mono text-[11px]">{name}</span>
                <span className="flex gap-2">
                  <Button onClick={() => setRestoreTarget(name)}>Restore</Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      void deleteSnapshot(name).then(() => listSnapshots().then(setSnapshots))
                    }}
                  >
                    Delete
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Privacy" />
        <p className="text-muted">
          The update check is the only network request ASCEND makes. It sends no name, no device identifier, no data and
          no custom headers; it only reads the release file. Everything else stays on this device.
        </p>
      </Card>

      <ConfirmDialog
        open={restoreTarget !== null}
        title="Replace current data with the saved copy?"
        confirmLabel="Restore"
        danger
        onCancel={() => setRestoreTarget(null)}
        onConfirm={restore}
      >
        Everything in ASCEND is replaced by the copy saved before the last update. Make sure you have a recent backup of
        anything you added since.
      </ConfirmDialog>
    </>
  )
}
