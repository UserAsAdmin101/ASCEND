import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { useSetting } from '../hooks/useSetting'
import { router } from './router'

export function App() {
  const [theme] = useSetting<'dark' | 'light'>('theme', 'light')
  const [density] = useSetting<'comfortable' | 'compact'>('density', 'comfortable')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.body.classList.toggle('compact', density === 'compact')
  }, [density])
  return <RouterProvider router={router} />
}
