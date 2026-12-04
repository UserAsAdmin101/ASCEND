import { useEffect, useState } from 'react'
import { db } from '../database/db'
import { setSetting } from '../database/settings'
import { elapsedSec, pauseTimer, resumeTimer, startTimer, type TimerState } from '../services/calculations/missions'
import { TIMER_KEY } from '../services/missionActions'
import { useSetting } from './useSetting'

/** The running timer lives in settings, so it survives reloads and closing the browser. */
export function useTimer() {
  const [timer] = useSetting<TimerState | null>(TIMER_KEY, null)
  const [now, setNow] = useState(() => new Date())
  const running = timer?.runningSince != null

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [running])

  const save = (t: TimerState | null) => setSetting(db, TIMER_KEY, t)
  return {
    timer,
    running,
    seconds: timer ? elapsedSec(timer, now) : 0,
    start: (missionId: string) => save(startTimer(missionId)),
    pause: () => timer && save(pauseTimer(timer)),
    resume: () => timer && save(resumeTimer(timer)),
    discard: () => save(null),
  }
}
