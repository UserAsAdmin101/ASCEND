import { Moon, Sun } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { useSetting } from '../../hooks/useSetting'

export function AppearanceSettings() {
  const [theme, setTheme] = useSetting<'dark' | 'light'>('theme', 'light')
  return (
    <Card>
      <CardHeader title="Theme" />
      <div className="flex gap-2" role="group" aria-label="Theme">
        <Button
          variant={theme === 'dark' ? 'primary' : 'secondary'}
          aria-pressed={theme === 'dark'}
          onClick={() => void setTheme('dark')}
        >
          <Moon size={16} aria-hidden /> Dark
        </Button>
        <Button
          variant={theme === 'light' ? 'primary' : 'secondary'}
          aria-pressed={theme === 'light'}
          onClick={() => void setTheme('light')}
        >
          <Sun size={16} aria-hidden /> Light
        </Button>
      </div>
    </Card>
  )
}
