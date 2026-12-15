import { useEffect, useState } from 'react'
import { loadSubject, type Subject } from '../content'

/**
 * Loads one subject's lessons on demand. `undefined` means still loading,
 * `null` means no subject has that id. Cached modules resolve on the next tick.
 */
export function useSubject(id: string): Subject | null | undefined {
  const [state, setState] = useState<Subject | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    setState(undefined)
    void loadSubject(id).then((subject) => {
      if (live) setState(subject ?? null)
    })
    return () => {
      live = false
    }
  }, [id])
  return state
}
