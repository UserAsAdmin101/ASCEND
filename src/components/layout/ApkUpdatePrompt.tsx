import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../database/db'
import { setSetting } from '../../database/settings'
import {
  UPDATE_KEYS,
  apkInstallMessage,
  apkPromptOffer,
  installApkUpdate,
  type AvailableApk,
  type LastResult,
} from '../../services/update'
import { loadAppIdentity } from '../../services/update/native'
import type { RunningApp } from '../../services/update/manifest'
import { Button } from '../ui/Button'

export function ApkUpdatePrompt() {
  const [running, setRunning] = useState<RunningApp | null>(null)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ versionCode: number; text: string } | null>(null)
  const state = useLiveQuery(async () => {
    const [apk, last, deferred, hidden] = await db.settings.bulkGet([
      UPDATE_KEYS.apk,
      UPDATE_KEYS.lastResult,
      UPDATE_KEYS.apkPromptDismissed,
      UPDATE_KEYS.hideBanner,
    ])
    return {
      hidden: hidden?.value === true,
      apk: (apk?.value ?? null) as AvailableApk | null,
      last: (last?.value ?? null) as LastResult | null,
      dismissed: typeof deferred?.value === 'number' ? deferred.value : null,
    }
  }, [])

  useEffect(() => {
    let active = true
    void loadAppIdentity()
      .then((identity) => {
        if (active) setRunning(identity)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const apk = state && apkPromptOffer(state.apk, state.last, running, Math.max(dismissed ?? 0, state.dismissed ?? 0))
  if (!apk || state?.hidden) return null

  return (
    <section
      aria-label="Android update available"
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-[90] w-[min(440px,calc(100vw-32px))] -translate-x-1/2 border border-line2 bg-surface px-4 py-3 shadow-[4px_4px_0_0_var(--c-line2)]"
    >
      <div aria-live="polite">
        <h2 className="font-semibold">New update available</h2>
        <p className="mt-1 text-[12.5px] leading-snug">
          ASCEND {apk.version} is ready to download. Android will ask before installing it.
        </p>
        {status?.versionCode === apk.versionCode ? (
          <p role="status" className="mt-2 text-xs text-muted">
            {status.text}
          </p>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            void setSetting(db, UPDATE_KEYS.apkPromptDismissed, apk.versionCode)
              .then(() => setDismissed(apk.versionCode))
              .catch(() =>
                setStatus({ versionCode: apk.versionCode, text: 'Could not save your choice. Please try again.' }),
              )
              .finally(() => setBusy(false))
          }}
        >
          Later
        </Button>
        <Button
          variant="primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setStatus({ versionCode: apk.versionCode, text: 'Downloading and verifying the update…' })
            try {
              const result = await installApkUpdate(db, apk)
              setStatus({ versionCode: apk.versionCode, text: apkInstallMessage(result) })
            } catch {
              setStatus({ versionCode: apk.versionCode, text: apkInstallMessage('failed') })
            } finally {
              setBusy(false)
            }
          }}
        >
          Download update
        </Button>
      </div>
    </section>
  )
}
