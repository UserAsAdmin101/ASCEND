import { useEffect, useState } from 'react'
import { loadSubject, type Subject } from '../content'

/**
 * Loads one subject's lessons on demand. `undefined` means still loading,
 * `null` means no subject has that id. Cached modules resolve on the next tick.
 */
export function useSubject(id: string): Subject | null | undefined {
  const [state, setState] = useState<{ id: string; subject: Subject | null }>()
  useEffect(() => {
    let live = true

    void loadSubject(id).then((subject) => {
      if (live) setState({ id, subject: subject ?? null })
    })
    return () => {
      live = false
    }
  }, [id])
  return state?.id === id ? state.subject : undefined
}
