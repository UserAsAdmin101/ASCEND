import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Archive } from 'lucide-react'
import { Button } from '../ui/Button'
import { db } from '../../database/db'
import { countRecords } from '../../database/records'
import { useSetting } from '../../hooks/useSetting'
import { backupReminder, nextSnoozeEnd, reminderMessage } from '../../services/backup/reminder'

/**
 * Plan task A20: a quiet nudge when the last backup is old, or when enough new
 * records have piled up. Stays off the Backup page itself (where the action is)
 * and hides for a week after "Remind me later".
 */
export function BackupNudge() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [lastBackupAt] = useSetting<string | null>('lastBackupAt', null)
  const [firstUsedAt] = useSetting<string | null>('firstUsedAt', null)
  const [snoozedUntil, setSnoozedUntil] = useSetting<string | null>('backupNudgeSnoozedUntil', null)
  const [recordsAtLastBackup] = useSetting<number>('recordsAtLastBackup', 0)
  const [records, setRecords] = useState<number | null>(null)

  // Counting is cheap in IndexedDB but not free, so it happens once per mount and after each backup.
  useEffect(() => {
    void countRecords(db).then(setRecords)
  }, [lastBackupAt])

  if (records === null || pathname === '/settings/backup') return null

  const decision = backupReminder({
    now: new Date(),
    firstUsedAt,
    lastBackupAt,
    snoozedUntil,
    records,
    recordsAtLastBackup,
  })
  if (!decision.show) return null

  return (
    <aside
      aria-label="Backup reminder"
      className="mb-6 flex flex-col gap-3 border border-line bg-surface p-4 sm:flex-row sm:items-center sm:gap-x-4"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <Archive size={18} aria-hidden className="mt-0.5 shrink-0 text-accent-text sm:mt-0" />
        <p className="text-sm">{reminderMessage(decision)}</p>
      </div>
      <div className="flex flex-wrap gap-2 sm:shrink-0">
        <Button variant="primary" onClick={() => navigate('/settings/backup')}>
          Back up now
        </Button>
        <Button variant="ghost" onClick={() => void setSnoozedUntil(nextSnoozeEnd(new Date()))}>
          Remind me later
        </Button>
      </div>
    </aside>
  )
}
