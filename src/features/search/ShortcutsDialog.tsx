import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { IconButton } from '../../components/ui/Button'
import { useUi } from '../../stores/ui'

const KEYS: [string, string][] = [
  ['Search and commands', '/ or Ctrl K'],
  ['Add a mission', 'N'],
  ['Go to a section', '1 to 8'],
  ['Show these shortcuts', '?'],
  ['Close any panel', 'Esc'],
]

export function ShortcutsDialog() {
  const open = useUi((s) => s.shortcutsOpen)
  const close = useUi((s) => s.closeShortcuts)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={close}
      aria-labelledby="keys-title"
      className="modal m-auto w-[min(420px,calc(100vw-28px))]"
    >
      <div className="modal-head">
        <span id="keys-title">Keyboard shortcuts</span>
        <IconButton aria-label="Close" onClick={close}>
          <X size={14} />
        </IconButton>
      </div>
      <ul className="px-[22px] pb-5 pt-3">
        {KEYS.map(([label, keys]) => (
          <li
            key={label}
            className="flex items-center justify-between gap-4 border-b border-dashed border-line py-2.5 text-[12.5px]"
          >
            <span>{label}</span>
            <kbd className="mono border border-line2 bg-elevated px-2 py-0.5 text-[10px]">{keys}</kbd>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
