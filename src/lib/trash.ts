import { toast } from '../stores/toasts'

interface Trashable {
  softDelete(id: string): Promise<void>
  restore(id: string): Promise<void>
}

/** Soft-deletes a record and offers an immediate Undo. Nothing is ever physically removed. */
export async function trash(repo: Trashable, id: string, message = 'Moved to Trash'): Promise<void> {
  await repo.softDelete(id)
  toast(message, { action: { label: 'Undo', run: () => repo.restore(id) } })
}
