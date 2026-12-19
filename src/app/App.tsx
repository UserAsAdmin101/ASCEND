import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { useSetting } from '../hooks/useSetting'
import { router } from './router'
import { DEMO_PREVIEW } from '../database/db'

export function App() {
  const [theme] = useSetting<'dark' | 'light'>('theme', 'light')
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
