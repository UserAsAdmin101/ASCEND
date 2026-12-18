import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { RotateCcw } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { toast } from '../../stores/toasts'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { db, softDeleteTables } from '../../database/db'
import { restoreChecked } from '../../database/integrity'
import type { BaseRecord } from '../../database/schema'

interface TrashItem {
  table: string
  record: BaseRecord & Record<string, unknown>
}

const label = (r: Record<string, unknown>): string =>
  String(
    r.title ??
      r.name ??
      r.displayName ??
      (r.strategicGoalId
        ? 'Life goal link'
        : r.milestoneId && r.projectId
          ? 'Project–milestone link'
          : r.skillId && r.projectId
            ? 'Project–skill link'
            : r.lessonId
              ? `${r.lessonId} · check ${r.checkId}`
              : typeof r.amount === 'number' && typeof r.reason === 'string'
                ? `XP ${r.amount > 0 ? '+' : ''}${r.amount} · ${r.reason}`
                : r.id),
  )

export function TrashSettings() {
  const items = useLiveQuery(async (): Promise<TrashItem[]> => {
    const out: TrashItem[] = []
    for (const table of softDeleteTables(db)) {
      for (const record of await table.toArray()) {
        if (record.deletedAt !== null) out.push({ table: table.name, record: record as TrashItem['record'] })
      }
    }
    return out.sort((a, b) => b.record.deletedAt!.localeCompare(a.record.deletedAt!))
  }, [])
  const [purging, setPurging] = useState<TrashItem | null>(null)

  return (
    <Card>
      <CardHeader title="Trash" />
      <p className="mb-4 text-muted">
        Deleted items stay here and in your backups until you remove them permanently. Nothing is lost by deleting.
      </p>
      {!items ? null : items.length === 0 ? (
        <EmptyState title="Trash is empty">
          Deleted missions and other items will appear here so you can restore them.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.table + item.record.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate">{label(item.record)}</p>
                <p className="text-xs text-muted">
                  {item.table} · deleted {formatDistanceToNow(parseISO(item.record.deletedAt!), { addSuffix: true })}
                </p>
              </div>
              <Button
                onClick={() =>
                  void restoreChecked(db, item.table, item.record.id).then(() => toast('Restored', { tone: 'success' }))
                }
              >
                <RotateCcw size={15} aria-hidden /> Restore
              </Button>
              <Button variant="ghost" onClick={() => setPurging(item)}>
                Delete permanently
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={purging !== null}
        title="Delete permanently?"
        confirmLabel="Delete permanently"
        danger
        requireTyped="DELETE"
        onCancel={() => setPurging(null)}
        onConfirm={async () => {
          if (purging) await db.table(purging.table).delete(purging.record.id)
          setPurging(null)
        }}
      >
        “{purging ? label(purging.record) : ''}” is removed for good and cannot be restored, unless it is in an earlier
        backup file.
      </ConfirmDialog>
    </Card>
  )
}
