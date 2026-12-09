/**
 * An update must never replace the page under someone mid-task. A mission timer
 * lives in settings and is checked there; the Journal's unsaved text lives in a
 * ref, so it reports itself here instead of being read from the database.
 */

let journalUnsaved = false

export function setJournalUnsaved(value: boolean): void {
  journalUnsaved = value
}

export function isJournalUnsaved(): boolean {
  return journalUnsaved
}
