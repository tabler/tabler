import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { getTheme, setTheme } from '../../src/theme'
import { clearFixture, getFixture } from '../helpers/fixture'

const html = document.documentElement
const systemTheme = (): string => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

const togglesHTML = ['<a href="?theme=light" data-bs-theme-value="light">Light</a>', '<a href="?theme=dark" data-bs-theme-value="dark"><span>Dark</span></a>', '<button type="button" data-tblr-theme-value="auto">Auto</button>'].join('')

describe('theme', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    fixtureEl.innerHTML = togglesHTML
  })

  afterEach(() => {
    clearFixture()
    localStorage.clear()
    html.removeAttribute('data-bs-theme')
    history.replaceState(null, '', window.location.pathname)
  })

  describe('setTheme', () => {
    it('applies the theme, stores it and returns it from getTheme', () => {
      setTheme('dark')

      expect(html.getAttribute('data-bs-theme')).toBe('dark')
      expect(localStorage.getItem('tabler-theme')).toBe('dark')
      expect(getTheme()).toBe('dark')
    })

    it('resolves auto to the system color scheme and keeps auto as the choice', () => {
      setTheme('auto')

      expect(html.getAttribute('data-bs-theme')).toBe(systemTheme())
      expect(localStorage.getItem('tabler-theme')).toBe('auto')
      expect(getTheme()).toBe('auto')
    })

    it('fires tabler:theme-change with the choice and the resolved theme', () => {
      const listener = vi.fn()
      document.addEventListener('tabler:theme-change', listener)

      setTheme('auto')

      document.removeEventListener('tabler:theme-change', listener)
      expect(listener).toHaveBeenCalledTimes(1)
      expect((listener.mock.calls[0]![0] as CustomEvent).detail).toEqual({ theme: 'auto', resolved: systemTheme() })
    })

    it('ignores a value that is not a short token', () => {
      setTheme('light')
      setTheme('"><script>')

      expect(getTheme()).toBe('light')
      expect(html.getAttribute('data-bs-theme')).toBe('light')
    })

    it('removes a theme parameter from the address and keeps the others', () => {
      history.replaceState(null, '', '?theme=light&layout=boxed')

      setTheme('dark')

      expect(window.location.search).toBe('?layout=boxed')
    })

    it('marks the toggle of the chosen theme as active', () => {
      const [light, dark, auto] = [...fixtureEl.children] as [Element, Element, Element]

      setTheme('dark')

      expect(light.classList.contains('active')).toBe(false)
      expect(light.hasAttribute('aria-current')).toBe(false)
      expect(dark.classList.contains('active')).toBe(true)
      expect(dark.getAttribute('aria-current')).toBe('true')
      expect(auto.getAttribute('aria-pressed')).toBe('false')

      setTheme('auto')

      expect(dark.classList.contains('active')).toBe(false)
      expect(dark.hasAttribute('aria-current')).toBe(false)
      expect(auto.classList.contains('active')).toBe(true)
      expect(auto.getAttribute('aria-pressed')).toBe('true')
    })
  })

  describe('data API', () => {
    // Returns whether the theme module cancelled the click. The link must not
    // be followed either way: a navigation would reload the test page.
    const click = (element: Element, init: MouseEventInit = {}): boolean => {
      let cancelled = false
      const guard = (event: Event): void => {
        cancelled = event.defaultPrevented
        event.preventDefault()
      }

      window.addEventListener('click', guard, { once: true })
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
      return cancelled
    }

    it('switches the theme on a click inside a toggle and cancels the navigation', () => {
      const cancelled = click(fixtureEl.querySelector('span')!)

      expect(cancelled).toBe(true)
      expect(getTheme()).toBe('dark')
      expect(html.getAttribute('data-bs-theme')).toBe('dark')
    })

    it('reads the data-tblr- attribute too', () => {
      click(fixtureEl.querySelector('button')!)

      expect(getTheme()).toBe('auto')
    })

    it('leaves a click with a modifier key to the browser', () => {
      setTheme('light')

      const cancelled = click(fixtureEl.querySelector('[data-bs-theme-value="dark"]')!, { metaKey: true })

      expect(cancelled).toBe(false)
      expect(getTheme()).toBe('light')
    })
  })
})
