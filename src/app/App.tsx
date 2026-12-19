import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { useSetting } from '../hooks/useSetting'
import { router } from './router'
import { DEMO_PREVIEW } from '../database/db'
import { useLocalDay } from '../hooks/useLocalDay'
import { COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE, ensureCoursePracticeMissions } from '../services/coursePractice'

export function App() {
  const [theme] = useSetting<'dark' | 'light'>('theme', 'light')
  const [timezone] = useSetting('timezone', 'Asia/Kolkata')
  const [practice] = useSetting(COURSE_PRACTICE_KEY, NO_COURSE_PRACTICE)
  const today = useLocalDay(timezone)
  const dailyPracticeOn = practice.length > 0
  useEffect(() => {
    if (dailyPracticeOn) void ensureCoursePracticeMissions(today).catch(() => {})
  }, [today, dailyPracticeOn])
  const [density] = useSetting<'comfortable' | 'compact'>('density', 'comfortable')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.body.classList.toggle('compact', density === 'compact')
  }, [density])
  return (
    <>
      {DEMO_PREVIEW ? (
        <div className="border-b border-line bg-elevated px-4 py-2 text-center text-sm font-medium">
          Demo preview · Fictional records · Separate from your ASCEND data
        </div>
      ) : null}
      <RouterProvider router={router} />
    </>
  )
}
