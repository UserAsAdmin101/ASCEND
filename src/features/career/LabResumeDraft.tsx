import { useRef, useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'

export function LabResumeDraft({ title }: { title: string }) {
  const [reviewed, setReviewed] = useState(false)
  const [message, setMessage] = useState('')
  const draftRef = useRef<HTMLTextAreaElement>(null)
  const draft = `Networking lab practice (offline simulation): Passed the knowledge check for “${title}” using a fictional scenario.`

  async function copy() {
    if (!reviewed) return
    try {
      await navigator.clipboard.writeText(draft)
      setMessage('Résumé bullet copied.')
    } catch {
      draftRef.current?.focus()
      draftRef.current?.select()
      setMessage('Automatic copy is unavailable. Copy the selected draft manually.')
    }
  }

  return (
    <Disclosure title="Review résumé bullet" summary="Practice only · not work experience" compact>
      <div className="grid gap-3">
        <p className="text-sm text-muted">
          Use this under Projects or Training. Your saved notes, workplace details, and personal data are not included.
        </p>
        <label className="grid gap-1 text-sm">
          <span>Résumé draft (offline simulation)</span>
          <textarea className={inputClass} ref={draftRef} readOnly rows={3} value={draft} />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(event) => {
              setReviewed(event.target.checked)
              setMessage('')
            }}
          />
          <span>I reviewed this draft and will label it as lab practice.</span>
        </label>
        <Button variant="secondary" disabled={!reviewed} onClick={() => void copy()}>
          Copy résumé bullet
        </Button>
        <p className="text-sm text-muted" role="status">
          {message}
        </p>
      </div>
    </Disclosure>
  )
}
