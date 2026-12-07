import { DeleteBlockedError } from '../database/integrity'
import { toast } from '../stores/toasts'

interface Trashable {
  softDelete(id: string): Promise<void>
  restore(id: string): Promise<void>
}

/**
 * Soft-deletes a record and offers an immediate Undo. Nothing is ever physically removed.
 * A delete the integrity rules refuse (an account with records, a quarter with milestones)
 * explains why in place of the toast, instead of failing silently.
 */
export async function trash(repo: Trashable, id: string, message = 'Moved to Trash'): Promise<void> {
  try {
    await repo.softDelete(id)
  } catch (e) {
    if (e instanceof DeleteBlockedError) {
      toast(e.message, { tone: 'danger', ms: 7000 })
      return
    }
    throw e
  }
  toast(message, { action: { label: 'Undo', run: () => repo.restore(id) } })
}
