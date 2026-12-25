import { useRef, useState } from 'react'
import { Download, Lock, Upload } from 'lucide-react'
import { Button, inputClass } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { db } from '../../database/db'
import { useSetting } from '../../hooks/useSetting'
import { platformVerb } from '../../lib/platform'
import {
  createBackup,
  downloadBackup,
  isBackupDelivered,
  recordBackupMade,
  restoreBackup,
  validateBackup,
  type BackupFile,
  type BackupHandoff,
} from '../../services/backup/backup'
import {
  BackupCryptoError,
  MIN_PASSWORD_LENGTH,
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
  type EncryptedBackupFile,
} from '../../services/backup/encryption'

export function BackupSettings() {
  const [lastBackupAt] = useSetting<string | null>('lastBackupAt', null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [encryptOn, setEncryptOn] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [locked, setLocked] = useState<EncryptedBackupFile | null>(null)
  const [unlockPassword, setUnlockPassword] = useState('')
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [safetyPassword, setSafetyPassword] = useState('')
  const [safetyError, setSafetyError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [handoff, setHandoff] = useState<'cancelled' | 'unconfirmed' | null>(null)

  /**
   * A backup only counts once the file actually left the app. Android's share
   * sheet reports the app it handed the file to, rejects when the sheet is
   * dismissed, and sometimes says nothing at all, so the page names the case.
   */
  async function finishExport(result: BackupHandoff, note: string): Promise<boolean> {
    if (isBackupDelivered(result)) {
      await recordBackupMade(db)
      setHandoff(null)
      setMessage(`Backup saved. ${note}`)
      return true
    }
    setMessage('')
    setHandoff(result.status === 'cancelled' ? 'cancelled' : 'unconfirmed')
    return false
  }

  async function confirmSaved() {
    await recordBackupMade(db)
    setHandoff(null)
    setMessage('Backup recorded. The reminder starts again from today.')
  }

  async function exportNow() {
    setPasswordError('')
    setMessage('')
    setHandoff(null)
    const backup = await createBackup(db)

    if (!encryptOn) {
      await finishExport(
        await downloadBackup(backup),
        'It is not encrypted, so keep it somewhere only you can read it.',
      )
      return
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (password !== confirm) {
      setPasswordError('The two passwords do not match.')
      return
    }

    let result: BackupHandoff | undefined
    try {
      result = await downloadBackup(await encryptBackup(backup, password))
    } catch (error) {
      setPasswordError(
        error instanceof BackupCryptoError
          ? error.message
          : 'The backup could not be encrypted, so nothing was downloaded.',
      )
      return
    }
    if (!result) return
    const saved = await finishExport(
      result,
      'Encrypted with your password: without it this file cannot be opened, and there is no reset.',
    )
    if (saved) {
      setPassword('')
      setConfirm('')
    }
  }

  function reset() {
    setMessage('')
    setErrors([])
    setPending(null)
    setSafetyPassword('')
    setSafetyError('')
    setLocked(null)
    setUnlockPassword('')
  }

  async function acceptBackup(raw: unknown) {
    if (isEncryptedBackup(raw)) {
      setLocked(raw)
      setUnlockPassword('')
      return
    }
    const result = await validateBackup(raw, db)
    if (result.ok) setPending(result.backup)
    else setErrors(result.errors)
  }

  async function pickFile(file: File | undefined) {
    reset()
    if (!file) return
    let raw: unknown
    try {
      raw = JSON.parse(await file.text())
    } catch {
      setErrors(['That file is not valid JSON.'])
      return
    }
    await acceptBackup(raw)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function unlock() {
    if (!locked) return
    setErrors([])
    try {
      const backup = await decryptBackup(locked, unlockPassword)
      const result = await validateBackup(backup, db)
      if (!result.ok) {
        setErrors(result.errors)
        return
      }
      setPending(result.backup)
      // The password just typed also protects the safety copy, so it never lands in Downloads readable.
      setSafetyPassword(unlockPassword)
      setLocked(null)
      setUnlockPassword('')
    } catch (error) {
      setErrors([error instanceof BackupCryptoError ? error.message : 'This backup could not be opened.'])
    }
  }

  /** The safety copy is encrypted, so a restore never leaves a readable dump of everything in Downloads. */
  function checkSafetyPassword(): boolean {
    if (safetyPassword.length >= MIN_PASSWORD_LENGTH) {
      setSafetyError('')
      return true
    }
    setSafetyError(`Use at least ${MIN_PASSWORD_LENGTH} characters for the safety copy.`)
    return false
  }

  async function confirmRestore() {
    if (!pending) return
    setSafetyError('')
    let handoff: BackupHandoff | undefined
    try {
      handoff = await downloadBackup(await encryptBackup(await createBackup(db), safetyPassword))
    } catch (error) {
      setSafetyError(
        error instanceof BackupCryptoError
          ? error.message
          : 'The safety copy could not be encrypted, so nothing was changed.',
      )
      setConfirmOpen(false)
      return
    }
    // Restoring without a safety copy that reached somewhere safe would lose data silently.
    if (!handoff || !isBackupDelivered(handoff)) {
      setSafetyError(
        handoff?.status === 'cancelled'
          ? 'The safety copy was not saved, so nothing was replaced. Save the copy, then restore again.'
          : 'Android did not confirm that the safety copy was saved, so nothing was replaced. Check that the file is safe, then restore again.',
      )
      setConfirmOpen(false)
      return
    }
    await restoreBackup(db, pending)
    setPending(null)
    setSafetyPassword('')
    setMessage('Backup restored. A copy of your previous data was saved first, protected by that password.')
    setConfirmOpen(false)
  }

  return (
    <>
      <Card>
        <CardHeader title="Create a backup" />
        <p className="mb-4 text-muted">
          Saves your records as JSON, including Trash. Reading Library files, notes, bookmarks and positions stay
          separate from backup and restore. Your data is stored only on this device, so keep copies somewhere else too.
          {lastBackupAt
            ? ` Last backup: ${new Date(lastBackupAt).toLocaleString()}.`
            : ' You have not made a backup yet.'}
        </p>

        <label className="mb-4 flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={encryptOn}
            onChange={(e) => {
              setEncryptOn(e.target.checked)
              setPasswordError('')
            }}
          />
          <span>
            <span className="font-medium">Protect it with a password</span>
            <span className="block text-xs text-muted">
              AES-256-GCM with a key derived from the password (PBKDF2-SHA-256, 600 000 iterations). The file is
              unreadable without it.
            </span>
          </span>
        </label>

        {encryptOn ? (
          <div className="mb-4 grid max-w-xl gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label mb-1.5 block">Backup password</span>
              <input
                className={inputClass}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setPasswordError('')
                }}
              />
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Confirm password</span>
              <input
                className={inputClass}
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value)
                  setPasswordError('')
                }}
              />
            </label>
            <p className="text-xs text-warning sm:col-span-2">
              If you forget this password the backup cannot be recovered. There is no reset, and ASCEND never stores it.
            </p>
          </div>
        ) : null}

        {passwordError ? (
          <p role="alert" className="mb-3 text-danger">
            {passwordError}
          </p>
        ) : null}

        <Button variant="primary" onClick={() => void exportNow()}>
          <Download size={16} aria-hidden /> {platformVerb()} {encryptOn ? 'encrypted backup' : 'backup'}
        </Button>

        {handoff ? (
          <div role="status" className="mt-4 border border-line bg-bg p-4">
            <p className="text-sm">
              {handoff === 'cancelled'
                ? 'The share sheet was closed, so nothing was saved and this is not counted as a backup. The reminder stays as it was.'
                : 'ASCEND could not confirm that Android saved the file, so this is not recorded as a backup. If you closed the share sheet, nothing was saved; if you did save it, confirm below.'}
            </p>
            {handoff === 'unconfirmed' ? (
              <Button className="mt-3" onClick={() => void confirmSaved()}>
                I saved the file
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="Restore from a backup" />
        <p className="mb-4 text-muted">
          Restoring replaces app records except the separate Reading Library. You see a preview first, and your current
          data is downloaded before anything changes.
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

        {locked ? (
          <form
            className="mt-4 border border-line bg-bg p-4"
            onSubmit={(e) => {
              e.preventDefault()
              void unlock()
            }}
          >
            <p className="flex items-center gap-2 font-medium">
              <Lock size={15} aria-hidden /> This backup is password-protected
            </p>
            <p className="mb-3 text-xs text-muted">
              Made {new Date(locked.createdAt).toLocaleString()}, schema {locked.schemaVersion}. Enter the password it
              was created with.
            </p>
            <label className="block max-w-xs">
              <span className="label mb-1.5 block">Password</span>
              <input
                className={inputClass}
                type="password"
                autoComplete="current-password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
              />
            </label>
            <div className="mt-3 flex gap-2">
              <Button type="submit" variant="primary">
                Unlock backup
              </Button>
              <Button variant="ghost" onClick={reset}>
                Cancel
              </Button>
            </div>
          </form>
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
            <div className="mt-4 max-w-sm">
              <label className="block">
                <span className="label mb-1.5 block">Password for the safety copy</span>
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="new-password"
                  value={safetyPassword}
                  onChange={(e) => {
                    setSafetyPassword(e.target.value)
                    setSafetyError('')
                  }}
                />
              </label>
              <p className="mt-1.5 text-xs text-muted">
                Your current data is downloaded first, encrypted with this password, so it never leaves a readable copy
                behind. Without the password that copy cannot be opened.
              </p>
              {safetyError ? (
                <p role="alert" className="mt-2 text-danger">
                  {safetyError}
                </p>
              ) : null}
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="danger" onClick={() => checkSafetyPassword() && setConfirmOpen(true)}>
                Restore this backup
              </Button>
              <Button variant="ghost" onClick={() => setPending(null)}>
                Discard
              </Button>
            </div>
            <ConfirmDialog
              open={confirmOpen}
              title="Replace all current data?"
              confirmLabel="Replace and restore"
              danger
              onCancel={() => setConfirmOpen(false)}
              onConfirm={confirmRestore}
            >
              The Reading Library stays intact. Other records are replaced. Your current data is downloaded first,
              encrypted with the password you entered.
            </ConfirmDialog>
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
