import { useState } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button } from '../ui/Button'
import { toast } from '../../stores/toasts'

/**
 * Per-section error boundary, wired as `errorElement` in src/app/router.tsx.
 * One bad record should cost one section, not the whole app: the sidebar and
 * navigation stay usable, and the root route renders this too if the shell
 * itself fails. Nothing here touches stored data beyond reading it for a backup.
 */
export function RouteError() {
  const error = useRouteError()
  const [busy, setBusy] = useState(false)
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error ?? 'Unknown error')

  async function save() {
    setBusy(true)
    try {
      // Loaded on click: the backup service pulls in zod and has no business in the entry chunk.
      const [{ db }, backup] = await Promise.all([import('../../database/db'), import('../../services/backup/backup')])
      const handoff = await backup.downloadBackup(await backup.createBackup(db))
      if (!backup.isBackupDelivered(handoff)) {
        toast('Nothing was saved, so no backup was recorded.', { tone: 'danger', ms: 6000 })
        return
      }
      await backup.recordBackupMade(db)
      toast('Backup saved', { tone: 'success' })
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not make a backup.', { tone: 'danger', ms: 6000 })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section role="alert" className="mx-auto max-w-2xl border border-line bg-surface p-6">
      <p className="label text-accent-text">Something went wrong</p>
      <h2 className="serif mt-2 text-[26px] leading-tight">This section stopped working</h2>
      <p className="mt-2 text-[13px] text-muted">
        Your records are still on this device and nothing was removed. Download a backup before you try anything else,
        then open the dashboard and come back to this section.
      </p>
      <pre className="mono mt-4 max-h-40 overflow-auto whitespace-pre-wrap border border-line bg-elevated p-3 text-[11px] text-muted">
        {detail}
      </pre>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="primary" onClick={save} disabled={busy}>
          {busy ? 'Preparing backup…' : 'Download a backup'}
        </Button>
        <Button
          onClick={() => {
            window.location.href = '/dashboard'
          }}
        >
          Back to dashboard
        </Button>
        <Button variant="ghost" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    </section>
  )
}
