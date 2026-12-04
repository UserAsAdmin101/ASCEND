import { create } from 'zustand'

/** Transient UI state only. Records live in the database, never here. */
interface UiState {
  quickAddOpen: boolean
  openQuickAdd: () => void
  closeQuickAdd: () => void
  shortcutsOpen: boolean
  openShortcuts: () => void
  closeShortcuts: () => void
  searchOpen: boolean
  openSearch: () => void
  closeSearch: () => void
}

export const useUi = create<UiState>((set) => ({
  quickAddOpen: false,
  openQuickAdd: () => set({ quickAddOpen: true }),
  closeQuickAdd: () => set({ quickAddOpen: false }),
  shortcutsOpen: false,
  openShortcuts: () => set({ shortcutsOpen: true }),
  closeShortcuts: () => set({ shortcutsOpen: false }),
  searchOpen: false,
  openSearch: () => set({ searchOpen: true }),
  closeSearch: () => set({ searchOpen: false }),
}))
