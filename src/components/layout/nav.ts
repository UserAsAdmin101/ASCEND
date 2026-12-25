import {
  BarChart3,
  BookOpen,
  Briefcase,
  Dumbbell,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  release: string
  index: string
  kicker: string
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Command Centre', to: '/dashboard', icon: LayoutDashboard, release: 'V0.1', index: 'I', kicker: 'Desk' },
  { label: 'Career', to: '/career', icon: Briefcase, release: 'V0.2', index: 'II', kicker: 'Path' },
  { label: 'Missions', to: '/missions', icon: ListChecks, release: 'V0.3', index: 'III', kicker: 'Daily' },
  { label: 'Knowledge', to: '/knowledge', icon: BookOpen, release: 'V0.4', index: 'IV', kicker: 'Library' },
  { label: 'Finance', to: '/finance', icon: Wallet, release: 'V0.5', index: 'V', kicker: 'Ledger' },
  { label: 'Analytics', to: '/analytics', icon: BarChart3, release: 'V0.6', index: 'VI', kicker: 'Record' },
  { label: 'Journal', to: '/journal', icon: NotebookPen, release: 'V0.6', index: 'VII', kicker: 'Notes' },
  { label: 'Training', to: '/training', icon: Dumbbell, release: 'LOCAL', index: 'IX', kicker: 'Training log' },
  { label: 'Settings', to: '/settings', icon: Settings, release: 'V0.1', index: 'VIII', kicker: 'System' },
]
