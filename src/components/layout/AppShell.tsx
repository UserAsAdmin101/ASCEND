import { Suspense, lazy, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { BackupNudge } from './BackupNudge'
import { ParticleField } from '../particles/ParticleField'
import { useUi } from '../../stores/ui'
import { backAction, isNativeApp } from '../../lib/platform'
import { Toaster } from '../ui/Toaster'
import { NAV_ITEMS } from './nav'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { UpdatePrompt } from './UpdatePrompt'

// Overlays, not part of the first paint: they pull in react-hook-form, zod and
// the whole search service, so they load on first use.
const ApkUpdatePrompt = lazy(() => import('./ApkUpdatePrompt').then((m) => ({ default: m.ApkUpdatePrompt })))
const QuickAddDialog = lazy(() =>
  import('../../features/missions/QuickAddDialog').then((m) => ({ default: m.QuickAddDialog })),
)
const CommandPalette = lazy(() =>
  import('../../features/search/CommandPalette').then((m) => ({ default: m.CommandPalette })),
)
const ShortcutsDialog = lazy(() =>
  import('../../features/search/ShortcutsDialog').then((m) => ({ default: m.ShortcutsDialog })),
)

function RouteFallback() {
  return (
    <p className="label" role="status">
      Loading…
    </p>
  )
}

const EDGE_ZONE_PX = 72

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable
}

export function AppShell() {
  const openSearch = useUi((s) => s.openSearch)
  const openQuickAdd = useUi((s) => s.openQuickAdd)
  const openShortcuts = useUi((s) => s.openShortcuts)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [raised, setRaised] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // Thumb gesture: a slide to the right from the screen edge opens the menu.
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  // The listener is registered once, so it reads the drawer state through a ref.
  const menuOpenRef = useRef(menuOpen)
  useEffect(() => {
    menuOpenRef.current = menuOpen
  }, [menuOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearch()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('dialog[open]')) return
      if (e.key === '/') {
        e.preventDefault()
        openSearch()
      } else if (e.key === 'n') {
        e.preventDefault()
        openQuickAdd()
      } else if (e.key === '?') {
        e.preventDefault()
        openShortcuts()
      } else if (/^[1-8]$/.test(e.key))
        navigate(NAV_ITEMS.filter((item) => item.to !== '/training')[Number(e.key) - 1]!.to)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openSearch, openQuickAdd, openShortcuts, navigate])

  // The shell is on screen: the update bundle is only called healthy after this.
  useEffect(() => {
    void import('../../services/update').then((update) => update.bootStage('rendered')).catch(() => {})
  }, [])

  // In the Android app the back button is the only way out of a route.
  useEffect(() => {
    if (!isNativeApp()) return
    let remove: (() => void) | undefined
    void (async () => {
      const { App: CapacitorApp } = await import('@capacitor/app')
      const listener = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
        switch (backAction({ menuOpen: menuOpenRef.current, canGoBack })) {
          case 'close-menu':
            setMenuOpen(false)
            break
          case 'go-back':
            navigate(-1)
            break
          default:
            void CapacitorApp.exitApp()
        }
      })
      remove = () => void listener.remove()
    })()
    return () => remove?.()
  }, [navigate])

  const onTouchStart = (e: ReactTouchEvent) => {
    touchStart.current = null
    // The drawer only exists below md; on a desktop the rail is always visible.
    if (!window.matchMedia('(max-width: 767px)').matches) return
    if (document.querySelector('dialog[open]')) return
    const t = e.touches[0]
    if (!t) return
    // Opening needs a start near the left edge, so a sideways scroll of a chart
    // or a table never pulls the menu out by accident. Not the first few pixels
    // though: Android reserves that strip for its own back gesture, and a swipe
    // that starts there leaves the app instead of opening the menu (seen on the
    // emulator). At 72 px every thumb still reaches it.
    if (!menuOpen && t.clientX > EDGE_ZONE_PX) return
    touchStart.current = { x: t.clientX, y: t.clientY }
  }

  const onTouchEnd = (e: ReactTouchEvent) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const t = e.changedTouches[0]
    if (!t) return
    const dx = t.clientX - start.x
    const dy = Math.abs(t.clientY - start.y)
    if (dy > 60 || Math.abs(dx) < 56) return
    if (menuOpen && dx < 0) setMenuOpen(false)
    else if (!menuOpen && dx > 0) setMenuOpen(true)
  }

  useEffect(() => {
    if (!isNativeApp()) return
    let active = true
    let remove: (() => Promise<void>) | undefined
    void import('@capacitor/app')
      .then(async ({ App }) => {
        if (!active) return
        const showUpdates = (url?: string) => {
          if (active && url === 'ascend://updates') navigate('/settings/updates')
        }
        const listener = await App.addListener('appUrlOpen', ({ url }) => showUpdates(url))
        if (!active) {
          void listener.remove()
          return
        }
        remove = () => listener.remove()
        showUpdates((await App.getLaunchUrl())?.url)
      })
      .catch(() => {})
    return () => {
      active = false
      if (remove) void remove()
    }
  }, [navigate])

  return (
    <div className="isolate flex h-full" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          maskImage: 'linear-gradient(to bottom, #000 0%, #000 58%, rgb(0 0 0 / 0.3) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 58%, rgb(0 0 0 / 0.3) 100%)',
        }}
      >
        <ParticleField gap={30} radius={150} opacity={0.2} />
      </div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:bg-fg focus:px-4 focus:py-2.5 focus:text-bg"
      >
        Skip to content
      </a>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar raised={raised} onOpenMenu={() => setMenuOpen(true)} />
        <main
          id="main"
          tabIndex={-1}
          className="flex-1 overflow-y-auto outline-none"
          onScroll={(e) => setRaised(e.currentTarget.scrollTop > 4)}
        >
          <div
            key={pathname.split('/')[1]}
            className="view rise mx-auto w-full max-w-[1460px] px-4 pb-24 pt-5 sm:px-6 lg:px-9 lg:pb-[90px] lg:pt-7"
          >
            <BackupNudge />
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <Suspense fallback={null}>
        <QuickAddDialog />
        <CommandPalette />
        <ShortcutsDialog />
      </Suspense>
      <Toaster />
      {isNativeApp() ? (
        <Suspense fallback={null}>
          <ApkUpdatePrompt />
        </Suspense>
      ) : (
        <UpdatePrompt />
      )}
    </div>
  )
}
