import Dexie, { type Table } from 'dexie'
import { db } from '../database/db'
import { newId } from '../lib/ids'

export type Reading = {
  id: string
  title: string
  type: 'pdf'
  bytes: number
  pages: number
  page: number
  bookmarks: number[]
  notes: Record<number, string>
  track: string
  updatedAt: string
}
// Separate from the JSON backup and Trash. Listing titles never loads PDF bytes.
export class Library extends Dexie {
  books!: Table<Reading, string>
  copies!: Table<Blob, string>
  constructor(name: string) {
    super(name)
    this.version(1).stores({ books: 'id,updatedAt', copies: '' })
  }
  addCopy(file: File, pages: number) {
    const id = newId()
    return this.transaction('rw', this.books, this.copies, async () => {
      await this.copies.add(file.slice(0, file.size, 'application/pdf'), id)
      await this.books.add({
        id,
        title: file.name.replace(/\.pdf$/i, '') || 'Untitled',
        type: 'pdf',
        bytes: file.size,
        pages,
        page: 1,
        notes: {},
        bookmarks: [],
        track: '',
        updatedAt: new Date().toISOString(),
      })
      return id
    })
  }
  change(id: string, apply: (book: Reading) => void) {
    return this.transaction('rw', this.books, async () => {
      const book = await this.books.get(id)
      if (!book) throw Error('Removed')
      apply(book)
      book.updatedAt = new Date().toISOString()
      await this.books.put(book)
    })
  }
  removeCopy(id: string) {
    return this.transaction('rw', this.books, this.copies, async () => {
      await this.books.delete(id)
      await this.copies.delete(id)
    })
  }
}
export const library = new Library(db.name + '-reading')
