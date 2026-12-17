import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button, IconButton } from './Button'

interface Props {
  open: boolean
  title: string
  submitLabel: string
  onClose: () => void
  /** Return an error message to keep the dialog open, or nothing to close it. */
  onSubmit: () => Promise<string | void> | string | void
  children: ReactNode
}

export function FormDialog({ open, title, submitLabel, onClose, onSubmit, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setError('')
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className="modal m-auto max-h-[calc(100vh-40px)] w-[min(560px,calc(100vw-28px))]"
    >
      <div className="modal-head">
        <span id={titleId}>{title}</span>
        <IconButton aria-label="Close" onClick={onClose}>
          <X size={14} />
        </IconButton>
      </div>
      <form
        className="modal-body flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          try {
            const message = await onSubmit()
            if (message) setError(message)
            else onClose()
          } finally {
            setBusy(false)
          }
        }}
      >
        {children}
        {error ? (
          <p role="alert" className="text-[12.5px] text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      {children}
    </label>
  )
}
