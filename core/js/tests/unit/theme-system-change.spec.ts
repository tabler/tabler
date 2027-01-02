import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'

// Both theme scripts do their work at import time, so each case arranges the
// page first and then imports fresh copies: the query string forces that.
type ThemeModule = typeof import('../../src/theme')

const INITIAL_THEME = Symbol.for('tabler.initial-theme')
const html = document.documentElement
const shared = globalThis as unknown as Record<symbol, unknown>

let run = 0
let systemIsDark = false
let listeners: ((event: { matches: boolean }) => void)[] = []

const loadThemeScript = async (): Promise<void> => {
  await import(/* @vite-ignore */ `../../tabler-theme.ts?system=${++run}`)
}
const loadTheme = async (): Promise<ThemeModule> => (await import(/* @vite-ignore */ `../../src/theme.ts?system=${++run}`)) as ThemeModule

const switchSystem = (dark: boolean): void => {
  systemIsDark = dark
  for (const listener of listeners) {
    listener({ matches: dark })
  }
}

const reset = (): void => {
  delete shared[INITIAL_THEME]
  localStorage.clear()
  html.removeAttribute('data-bs-theme')
}

describe('system color scheme change', () => {
  beforeEach(() => {
    reset()
    listeners = []
    systemIsDark = false
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      get matches() {
        return systemIsDark
      },
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => listeners.push(listener),
    } as unknown as MediaQueryList)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    reset()
  })

  for (const theme of ['light', 'dark']) {
    for (const withScript of [false, true]) {
      it(`keeps a server-rendered ${theme} page ${withScript ? 'with' : 'without'} tabler-theme.js`, async () => {
        html.setAttribute('data-bs-theme', theme)
        if (withScript) {
          await loadThemeScript()
        }
        const { getTheme } = await loadTheme()
        const listener = vi.fn()
        document.addEventListener('tabler:theme-change', listener)

        switchSystem(true)
        switchSystem(false)

        document.removeEventListener('tabler:theme-change', listener)
        expect(html.getAttribute('data-bs-theme')).toBe(theme)
        expect(getTheme()).toBe(theme)
        expect(listener).not.toHaveBeenCalled()
      })
    }
  }

  it('leaves a page with no attribute and no tabler-theme.js alone', async () => {
    await loadTheme()

    switchSystem(true)

    expect(html.hasAttribute('data-bs-theme')).toBe(false)
  })

  it('leaves a page without tabler-theme.js alone when auto is stored', async () => {
    localStorage.setItem('tabler-theme', 'auto')
    html.setAttribute('data-bs-theme', 'light')
    await loadTheme()

    switchSystem(true)

    expect(html.getAttribute('data-bs-theme')).toBe('light')
  })

  it('follows the system and fires the event when tabler-theme.js started in auto', async () => {
    await loadThemeScript()
    const { getTheme } = await loadTheme()
    const listener = vi.fn()
    document.addEventListener('tabler:theme-change', listener)

    switchSystem(true)

    document.removeEventListener('tabler:theme-change', listener)
    expect(html.getAttribute('data-bs-theme')).toBe('dark')
    expect(getTheme()).toBe('auto')
    expect((listener.mock.calls[0]![0] as CustomEvent).detail).toEqual({ theme: 'auto', resolved: 'dark' })
  })

  it('follows the system after setTheme("auto"), and stops after a fixed choice', async () => {
    html.setAttribute('data-bs-theme', 'light')
    const { setTheme } = await loadTheme()

    setTheme('auto')
    switchSystem(true)
    expect(html.getAttribute('data-bs-theme')).toBe('dark')

    setTheme('light')
    switchSystem(false)
    switchSystem(true)
    expect(html.getAttribute('data-bs-theme')).toBe('light')
  })
})
