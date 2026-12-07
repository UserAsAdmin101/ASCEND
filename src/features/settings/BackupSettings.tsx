import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import {
  createBackup,
  downloadBackup,
  recordBackupMade,
  restoreBackup,
  validateBackup,
  type BackupFile,
} from '../../services/backup/backup'

export function BackupSettings() {
  const [lastBackupAt] = useSetting<string | null>('lastBackupAt', null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')

  async function exportNow() {
    downloadBackup(await createBackup(db))
    await recordBackupMade(db)
    setMessage('Backup downloaded.')
  }

  async function pickFile(file: File | undefined) {
    setMessage('')
    setErrors([])
    setPending(null)
    if (!file) return
    let raw: unknown
    try {
      raw = JSON.parse(await file.text())
    } catch {
      setErrors(['That file is not valid JSON.'])
      return
    }
    const result = await validateBackup(raw, db)
    if (result.ok) setPending(result.backup)
    else setErrors(result.errors)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function confirmRestore() {
    if (!pending) return
    // Safety net: download the current data first, so a restore can always be undone.
    downloadBackup(await createBackup(db))
    await restoreBackup(db, pending)
    setPending(null)
    setMessage('Backup restored. A copy of your previous data was downloaded first.')
  }

  return (
    <>
      <Card>
        <CardHeader title="Create a backup" />
        <p className="mb-4 text-muted">
          Downloads all your data as one JSON file, including items in Trash. Your data is stored only in this browser,
          so keep copies somewhere else too.
          {lastBackupAt
            ? ` Last backup: ${new Date(lastBackupAt).toLocaleString()}.`
            : ' You have not made a backup yet.'}
        </p>
        <Button variant="primary" onClick={() => void exportNow()}>
          <Download size={16} aria-hidden /> Download backup
        </Button>
      </Card>

      <Card>
        <CardHeader title="Restore from a backup" />
        <p className="mb-4 text-muted">
          Restoring replaces everything currently in ASCEND. You see a preview first, and your current data is
          downloaded before anything changes.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          id="restore-file"
          aria-label="Choose backup file"
          onChange={(e) => void pickFile(e.target.files?.[0])}
        />
        <Button onClick={() => fileRef.current?.click()}>
          <Upload size={16} aria-hidden /> Choose backup file
        </Button>

        {errors.length ? (
          <ul role="alert" className="mt-4 list-disc space-y-1 pl-5 text-danger">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}

        {pending ? (
          <div className="mt-4 rounded-lg border border-line bg-bg p-4">
            <p className="font-medium">Backup from {new Date(pending.createdAt).toLocaleString()}</p>
            <p className="text-xs text-muted">
              App version {pending.appVersion}, schema {pending.schemaVersion}
            </p>
            <ul className="num mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
              {Object.entries(pending.counts)
                .filter(([, n]) => n > 0)
                .map(([name, n]) => (
                  <li key={name} className="flex justify-between gap-2">
                    <span className="text-muted">{name}</span>
                    <span>{n}</span>
                  </li>
                ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <ConfirmTrigger onConfirm={confirmRestore} />
              <Button variant="ghost" onClick={() => setPending(null)}>
                Discard
              </Button>
            </div>
          </div>
        ) : null}

        {message ? (
          <p role="status" className="mt-4 text-accent-text">
            {message}
          </p>
        ) : null}
      </Card>
    </>
  )
}

function ConfirmTrigger({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Restore this backup
      </Button>
      <ConfirmDialog
        open={open}
        title="Replace all current data?"
        confirmLabel="Replace and restore"
        danger
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          await onConfirm()
          setOpen(false)
        }}
      >
        Everything in ASCEND is replaced by this backup. Your current data is downloaded first as a safety copy.
      </ConfirmDialog>
    </>
  )
}
