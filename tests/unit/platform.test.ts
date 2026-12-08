import { afterEach, describe, expect, it } from 'vitest'
import { backAction, isNativeApp, platformVerb } from '../../src/lib/platform'

function setCapacitor(value: unknown) {
  Object.defineProperty(globalThis, 'Capacitor', { value, configurable: true, writable: true })
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'Capacitor')
})

describe('platform detection', () => {
  it('reports the web when the Capacitor bridge is absent', () => {
    expect(isNativeApp()).toBe(false)
    expect(platformVerb()).toBe('Download')
  })

  it('reports the Android app when the bridge says it is native', () => {
    setCapacitor({ isNativePlatform: () => true })
    expect(isNativeApp()).toBe(true)
    expect(platformVerb()).toBe('Save')
  })

  it('does not treat a bridge that reports web as native', () => {
    setCapacitor({ isNativePlatform: () => false })
    expect(isNativeApp()).toBe(false)
  })

  it('survives a bridge without isNativePlatform', () => {
    setCapacitor({})
    expect(isNativeApp()).toBe(false)
  })
})

describe('the Android back button', () => {
  it('closes the open drawer first', () => {
    expect(backAction({ menuOpen: true, canGoBack: true })).toBe('close-menu')
    expect(backAction({ menuOpen: true, canGoBack: false })).toBe('close-menu')
  })

  it('goes back a page when the drawer is closed', () => {
    expect(backAction({ menuOpen: false, canGoBack: true })).toBe('go-back')
  })

  it('exits the app at a root page', () => {
    expect(backAction({ menuOpen: false, canGoBack: false })).toBe('exit')
  })
})
