import { useEffect, useState } from 'react'
import { Button } from '../ui/Button'
import { applyUpdate, isUpdateReady, subscribeToUpdate } from '../../pwa/serviceWorker'

/** Plan task A18: a cached shell gets out of the way before a migration runs under it. */
export function UpdatePrompt() {
  const [ready, setReady] = useState(isUpdateReady)

  useEffect(() => subscribeToUpdate(() => setReady(isUpdateReady())), [])

  if (!ready) return null

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[90] flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-3 border border-line2 bg-surface px-4 py-3 shadow-[4px_4px_0_0_var(--c-line2)]"
    >
      <p className="text-[12.5px] leading-snug">A new version of ASCEND is ready. Reload to finish updating.</p>
      <Button variant="primary" onClick={applyUpdate}>
        Reload
      </Button>
    </div>
  )
}
