import { useState } from 'react'
import { Button, inputClass } from '../../components/ui/Button'
import { Disclosure } from '../../components/ui/Disclosure'
import { useSetting } from '../../hooks/useSetting'

export function BetaFeedback() {
  const [saved, save] = useSetting('betaFeedback.v1', '')
  const [draft, setDraft] = useState<string>()
  const [notice, setNotice] = useState('')
  const value = draft ?? saved
  return (
    <Disclosure title="Beta feedback" summary="Tell us what works and what needs improving." compact>
      <div className="grid gap-3 text-sm">
        <label className="grid gap-1">
          Your feedback
          <textarea
            className={inputClass}
            rows={4}
            maxLength={2000}
            value={value}
            onChange={(e) => {
              setDraft(e.target.value)
              setNotice('')
            }}
            placeholder="What did you try? What worked? What should change?"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={!value.trim()}
            onClick={async () => {
              try {
                await save(value)
                setNotice('Draft saved on this device.')
              } catch {
                setNotice('Could not save the draft.')
              }
            }}
          >
            Save feedback draft
          </Button>
          <Button
            variant="secondary"
            disabled={!value.trim()}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(value)
                setNotice('Copied. Share it with the developer when you are ready.')
              } catch {
                setNotice('Copy was unavailable. Select the text to copy it manually.')
              }
            }}
          >
            Copy feedback
          </Button>
        </div>
        <p className="text-xs text-muted">
          Your feedback stays on this device until you choose to share it. Do not include passwords or personal records.
          You can send copied feedback directly to the developer.
        </p>
        <p role="status">{notice}</p>
      </div>
    </Disclosure>
  )
}
