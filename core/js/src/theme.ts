/**
 * --------------------------------------------------------------------------
 * Tabler theme.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import { onDOMContentLoaded } from './bootstrap/util/index'
import { getInitialTheme, themeDefaults } from './theme-config'
import Manipulator from './bootstrap/dom/manipulator'

const STORAGE_KEY = 'tabler-theme'
const ATTRIBUTE = 'data-bs-theme'
const EVENT_CHANGE = 'tabler:theme-change'
const SELECTOR_VALUE = Manipulator.dataSelector('theme-value')
const VALUE_PATTERN = /^[a-z0-9-]{1,32}$/

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')

let current: string | null = null

const readStorage = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

const resolveTheme = (theme: string): string => (theme === 'auto' ? (prefersDark.matches ? 'dark' : 'light') : theme)

const toggleValue = (toggle: Element): string | null => Manipulator.getAttribute(toggle, 'theme-value')

const syncToggles = (theme: string): void => {
  for (const toggle of document.querySelectorAll(SELECTOR_VALUE)) {
    const active = toggleValue(toggle) === theme
    toggle.classList.toggle('active', active)

    if (toggle.matches('button, [role="button"]')) {
      toggle.setAttribute('aria-pressed', String(active))
    } else if (active) {
      toggle.setAttribute('aria-current', 'true')
    } else {
      toggle.removeAttribute('aria-current')
    }
  }
}

const applyTheme = (theme: string): void => {
  const resolved = resolveTheme(theme)

  document.documentElement.setAttribute(ATTRIBUTE, resolved)
  syncToggles(theme)
  document.dispatchEvent(new CustomEvent(EVENT_CHANGE, { detail: { theme, resolved } }))
}

// js-docs-start theme-api
/**
 * Returns the chosen color mode: `light`, `dark` or `auto`. This is the
 * choice, not the mode on screen: for `auto` read `data-bs-theme` on `<html>`.
 */
export const getTheme = (): string => current ?? readStorage() ?? getInitialTheme() ?? document.documentElement.getAttribute(ATTRIBUTE) ?? themeDefaults.theme

/**
 * Switches the color mode without a page reload, saves the choice for the next
 * visit and fires `tabler:theme-change` on the document.
 */
export const setTheme = (theme: string): void => {
  if (!VALUE_PATTERN.test(theme)) {
    return
  }

  current = theme

  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // ignore: the choice applies to this page only
  }

  // A `?theme=` left in the address would win over the new choice on reload.
  const url = new URL(window.location.href)
  if (url.searchParams.has('theme')) {
    url.searchParams.delete('theme')
    window.history.replaceState(window.history.state, '', url)
  }

  applyTheme(theme)
}
// js-docs-end theme-api

document.addEventListener('click', (event: MouseEvent) => {
  const toggle = event.target instanceof Element ? event.target.closest(SELECTOR_VALUE) : null
  const value = toggle ? toggleValue(toggle) : null

  // A modified click on a link opens it in a new tab, where `?theme=` applies.
  if (!value || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return
  }

  event.preventDefault()
  setTheme(value)
})

// Only a page that is in auto mode follows the system: `setTheme('auto')` was
// called, or `tabler-theme.js` started the page that way. Any other page keeps
// the mode its markup asks for, with or without a `data-bs-theme` attribute.
const followsSystem = (): boolean => (current ?? (getInitialTheme() === null ? null : getTheme())) === 'auto'

prefersDark.addEventListener('change', () => {
  if (followsSystem()) {
    applyTheme('auto')
  }
})

onDOMContentLoaded(() => syncToggles(getTheme()))
