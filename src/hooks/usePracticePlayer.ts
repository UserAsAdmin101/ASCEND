import { useEffect, useRef, useState } from 'react'
import { demonstration, PracticeAudio } from '../services/music'
type Kind = 'click' | 'drone' | 'demo'
export function usePracticePlayer() {
  const player = useRef<PracticeAudio | null>(null)
  const [beat, setBeat] = useState(-1)
  const [error, setError] = useState('')
  function stop() {
    player.current?.stop()
    player.current = null
    setBeat(-1)
  }
  useEffect(
    () => () => {
      player.current?.stop()
      player.current = null
    },
    [],
  )
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  async function start(kind: Kind, id: string, sa: number, bpm: number, meter: number, echo: boolean, volume: number) {
    stop()
    setError('')
    let instance: PracticeAudio | undefined
    try {
      instance = new PracticeAudio(volume)
      player.current = instance
      setBeat(0)
      await instance.play(kind, demonstration(id, sa), sa, bpm, meter, echo, setBeat, stop)
    } catch {
      if (instance && player.current !== instance) return
      stop()
      setError('Audio could not start. Check media playback and try again.')
    }
  }
  return { start, stop, beat, active: beat >= 0, error, volume: (level: number) => player.current?.volume(level) }
}
