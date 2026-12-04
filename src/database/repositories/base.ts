import type { Table, UpdateSpec } from 'dexie'
import { newId } from '../../lib/ids'
import type { BaseRecord, NewRecord } from '../schema'

interface ReadOptions {
  includeDeleted?: boolean
}
const now = () => new Date().toISOString()

export function createRepository<T extends BaseRecord>(table: Table<T, string>) {
  return {
    table,

    async create(data: NewRecord<T>): Promise<T> {
      const ts = now()
      const record = { ...data, id: newId(), createdAt: ts, updatedAt: ts, deletedAt: null } as unknown as T
      await table.add(record)
      return record
    },

    async update(id: string, patch: Partial<NewRecord<T>>): Promise<void> {
      await table.update(id, { ...patch, updatedAt: now() } as unknown as UpdateSpec<T>)
    },

    async get(id: string, { includeDeleted = false }: ReadOptions = {}): Promise<T | undefined> {
      const record = await table.get(id)
      if (!record) return undefined
      return includeDeleted || record.deletedAt === null ? record : undefined
    },

    async list({ includeDeleted = false }: ReadOptions = {}): Promise<T[]> {
      const all = await table.toArray()
      return includeDeleted ? all : all.filter((r) => r.deletedAt === null)
    },

    async listDeleted(): Promise<T[]> {
      return (await table.toArray()).filter((r) => r.deletedAt !== null)
    },

    /** Soft delete: the row stays in the database and in backups, and can be restored. */
    async softDelete(id: string): Promise<void> {
      const ts = now()
      await table.update(id, { deletedAt: ts, updatedAt: ts } as unknown as UpdateSpec<T>)
    },

    async restore(id: string): Promise<void> {
      await table.update(id, { deletedAt: null, updatedAt: now() } as unknown as UpdateSpec<T>)
    },

    /** Physical removal. Only reachable from the explicit, confirmed purge action in Trash. */
    async purge(id: string): Promise<void> {
      await table.delete(id)
    },
  }
}
