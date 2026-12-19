import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button, IconButton, inputClass } from './Button'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  danger?: boolean
  /** When set, the user must type this word before the confirm button enables. */
  requireTyped?: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger,
  requireTyped,
  onConfirm,
  onCancel,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const blocked = requireTyped !== undefined && typed !== requireTyped

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setTyped('')
        onCancel()
      }}
      aria-labelledby="confirm-title"
      className="modal m-auto w-[min(460px,calc(100vw-28px))]"
    >
      <div className="modal-head">
        <span id="confirm-title">{title}</span>
        <IconButton aria-label="Close" onClick={onCancel}>
          <X size={14} />
        </IconButton>
      </div>
      <div className="modal-body">
        <div className="text-muted">{children}</div>
        {requireTyped !== undefined ? (
          <label className="mt-4 block">
            <span className="label mb-1 block">Type {requireTyped} to continue</span>
            <input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </label>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            disabled={blocked || busy}
            onClick={async () => {
              setBusy(true)
              try {
                await onConfirm()
              } finally {
                setBusy(false)
              }
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
