import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { themeDefaults, type ThemeKey } from '../../src/theme-config'

// tabler-theme does its work at import time, so each case arranges the URL,
// storage and attributes first and then imports a fresh instance of it. The
// browser caches a module per URL, so the query string is what forces a new
// evaluation — vi.resetModules() has no effect on the browser's registry.
let run = 0
async function runThemeScript(): Promise<void> {
  run += 1
  await import(/* @vite-ignore */ `../../tabler-theme.ts?run=${run}`)
}

const attribute = (key: ThemeKey): string | null => document.documentElement.getAttribute(`data-bs-${key}`)

// Site data blocked: every localStorage access throws
const blockStorage = (): (() => void) => {
  const original = Object.getOwnPropertyDescriptor(window, 'localStorage')!
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('blocked', 'SecurityError')
    },
  })
  return () => Object.defineProperty(window, 'localStorage', original)
}

describe('tabler-theme', () => {
  beforeEach(() => {
    localStorage.clear()
    for (const key of Object.keys(themeDefaults)) {
      document.documentElement.removeAttribute(`data-bs-${key}`)
    }
    history.replaceState(null, '', window.location.pathname)
  })

  afterEach(() => {
    localStorage.clear()
    for (const key of Object.keys(themeDefaults)) {
      document.documentElement.removeAttribute(`data-bs-${key}`)
    }
    history.replaceState(null, '', window.location.pathname)
  })

  it('writes no attribute for a default value', async () => {
    await runThemeScript()

    expect(attribute('navbar-position')).toBeNull()
    expect(attribute('layout')).toBeNull()
  })

  it('applies a stored value', async () => {
    localStorage.setItem('tabler-layout', 'boxed')

    await runThemeScript()

    expect(attribute('layout')).toBe('boxed')
  })

  it('applies a URL parameter and stores it', async () => {
    history.replaceState(null, '', '?navbar=sticky')

    await runThemeScript()

    expect(attribute('navbar')).toBe('sticky')
    expect(localStorage.getItem('tabler-navbar')).toBe('sticky')
  })

  it('prefers a URL parameter over a stored value', async () => {
    localStorage.setItem('tabler-layout', 'boxed')
    history.replaceState(null, '', '?layout=fluid')

    await runThemeScript()

    expect(attribute('layout')).toBe('fluid')
    expect(localStorage.getItem('tabler-layout')).toBe('fluid')
  })

  it('prefers a stored value over the attribute the page rendered', async () => {
    document.documentElement.setAttribute('data-bs-navbar-position', 'vertical')
    localStorage.setItem('tabler-navbar-position', 'horizontal')

    await runThemeScript()

    expect(attribute('navbar-position')).toBeNull()
  })

  it('keeps the attribute the page rendered when nothing is stored', async () => {
    document.documentElement.setAttribute('data-bs-navbar-position', 'vertical')

    await runThemeScript()

    expect(attribute('navbar-position')).toBe('vertical')
  })

  it('removes an attribute whose stored value is the default', async () => {
    document.documentElement.setAttribute('data-bs-sidebar', 'folded')
    localStorage.setItem('tabler-sidebar', 'default')

    await runThemeScript()

    expect(attribute('sidebar')).toBeNull()
  })

  it('resolves the auto color mode to a concrete value', async () => {
    localStorage.setItem('tabler-theme', 'auto')

    await runThemeScript()

    expect(['light', 'dark']).toContain(attribute('theme'))
  })

  describe('closed banners', () => {
    const isHidden = (id: string, attribute = 'data-bs-banner-id'): boolean => {
      const banner = document.createElement('div')
      banner.setAttribute(attribute, id)
      document.body.append(banner)
      const hidden = getComputedStyle(banner).display === 'none'
      banner.remove()
      return hidden
    }

    afterEach(() => {
      document.adoptedStyleSheets = []
    })

    it('hides a banner whose id is stored', async () => {
      localStorage.setItem('tabler-banner', 'trial release')

      await runThemeScript()

      expect(isHidden('release')).toBe(true)
      expect(isHidden('trial')).toBe(true)
      expect(isHidden('trial', 'data-tblr-banner-id')).toBe(true)
      expect(isHidden('other')).toBe(false)
    })

    it('ignores a stored id that is not a plain token', async () => {
      localStorage.setItem('tabler-banner', 'x"],body,[x=" release')

      await runThemeScript()

      expect(isHidden('release')).toBe(true)
      expect(getComputedStyle(document.body).display).not.toBe('none')
    })

    it('adds no stylesheet when nothing is stored', async () => {
      await runThemeScript()

      expect(document.adoptedStyleSheets).toHaveLength(0)
    })
  })

  describe('robustness', () => {
    it('ignores a URL parameter that is not a plain token', async () => {
      history.replaceState(null, '', '?layout=fluid%20%22onload%3D%22x&navbar=sticky')

      await runThemeScript()

      expect(attribute('layout')).toBeNull()
      expect(localStorage.getItem('tabler-layout')).toBeNull()
      expect(attribute('navbar')).toBe('sticky')
    })

    it('falls back to the server attribute when storage is blocked', async () => {
      document.documentElement.setAttribute('data-bs-layout', 'boxed')
      history.replaceState(null, '', '?navbar=sticky')
      const restore = blockStorage()

      try {
        await expect(runThemeScript()).resolves.toBeUndefined()
        expect(attribute('layout')).toBe('boxed')
        expect(attribute('navbar')).toBe('sticky')
      } finally {
        restore()
      }
    })
  })

  describe('system color mode changes', () => {
    // matchMedia hands out a new list on every call, so the script gets one the
    // test can dispatch on.
    const stubPrefersDark = (matches: boolean) => {
      const list = Object.assign(new EventTarget(), { matches, media: '(prefers-color-scheme: dark)' })
      vi.spyOn(window, 'matchMedia').mockReturnValue(list as unknown as MediaQueryList)
      return (next: boolean) => list.dispatchEvent(Object.assign(new Event('change'), { matches: next }))
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('follows the system when no color mode is stored', async () => {
      const change = stubPrefersDark(false)
      await runThemeScript()
      expect(attribute('theme')).toBe('light')

      change(true)
      expect(attribute('theme')).toBe('dark')

      change(false)
      expect(attribute('theme')).toBeNull()
    })

    it('follows the system when the stored color mode is auto', async () => {
      localStorage.setItem('tabler-theme', 'auto')
      const change = stubPrefersDark(true)
      await runThemeScript()
      expect(attribute('theme')).toBe('dark')

      change(false)
      expect(attribute('theme')).toBeNull()
    })

    it('keeps a server-rendered color mode when the system changes', async () => {
      document.documentElement.setAttribute('data-bs-theme', 'dark')
      const change = stubPrefersDark(true)
      await runThemeScript()

      change(false)
      expect(attribute('theme')).toBe('dark')
    })

    it('keeps a color mode from the URL when storage is blocked and the system changes', async () => {
      history.replaceState(null, '', '?theme=dark')
      const change = stubPrefersDark(false)
      const restore = blockStorage()

      try {
        await runThemeScript()
        expect(attribute('theme')).toBe('dark')

        change(true)
        change(false)
        expect(attribute('theme')).toBe('dark')
      } finally {
        restore()
      }
    })

    it('keeps a stored color mode when the system changes', async () => {
      localStorage.setItem('tabler-theme', 'dark')
      const change = stubPrefersDark(true)
      await runThemeScript()

      change(false)
      expect(attribute('theme')).toBe('dark')
    })
  })

  it('applies a fractional radius from the URL', async () => {
    history.replaceState(null, '', '?theme-radius=0.5')

    await runThemeScript()

    expect(attribute('theme-radius')).toBe('0.5')
    expect(localStorage.getItem('tabler-theme-radius')).toBe('0.5')
  })
})
