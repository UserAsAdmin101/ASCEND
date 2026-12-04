import { create } from 'zustand'

export interface ToastAction {
  label: string
  run: () => void | Promise<void>
}
export interface Toast {
  id: number
  message: string
  tone: 'neutral' | 'success' | 'danger'
  action?: ToastAction
  ms: number
}

interface ToastState {
  toasts: Toast[]
  push: (message: string, opts?: { tone?: Toast['tone']; action?: ToastAction; ms?: number }) => void
  dismiss: (id: number) => void
}

let next = 1
export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (message, opts = {}) => {
    const id = next++
    const toast: Toast = {
      id,
      message,
      tone: opts.tone ?? 'neutral',
      action: opts.action,
      ms: opts.ms ?? (opts.action ? 6000 : 3200),
    }
    set((s) => ({ toasts: [...s.toasts.slice(-3), toast] }))
    setTimeout(() => get().dismiss(id), toast.ms)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

export const toast = (message: string, opts?: Parameters<ToastState['push']>[1]) =>
  useToasts.getState().push(message, opts)
