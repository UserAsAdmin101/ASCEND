import { useEffect, useState } from 'react'
import { todayIn } from '../lib/dates'

/** Refresh the day even if Today stays open overnight or the device wakes from sleep. */
export function useLocalDay(timeZone: string): string {
  const [, setClock] = useState(0)
  useEffect(() => {
    const refresh = () => setClock((n) => n + 1)
    const timer = window.setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return todayIn(timeZone)
}
