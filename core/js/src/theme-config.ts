/**
 * Every setting the theme switcher understands, with its default value. Each
 * key becomes a `data-bs-<key>` attribute on `<html>`, a `tabler-<key>`
 * localStorage entry and a `?<key>=` URL parameter, written only when the value
 * differs from the default. Adding a key here is all the JavaScript a new
 * setting needs; the switcher loops over this object.
 */
export const themeDefaults = {
  'theme': 'auto',
  'theme-base': 'neutral',
  'theme-border-width': '1',
  'theme-density': 'default',
  'theme-font': 'sans-serif',
  'theme-primary': 'blue',
  'theme-radius': '1',
  'theme-shadow': 'default',
  'layout': 'default',
  'navbar': 'default',
  'navbar-position': 'horizontal',
  'navbar-style': 'default',
  'navbar-theme': 'default',
  'offcanvas-style': 'default',
  'sidebar': 'default',
} as const

export type ThemeKey = keyof typeof themeDefaults

// `tabler-theme.js` and `tabler.js` are separate bundles. The first one leaves
// the color mode it started with here, before `auto` is resolved, so the second
// one can tell a page that follows the system from a page that is just light.
const INITIAL_THEME_KEY = Symbol.for('tabler.initial-theme')
const shared = globalThis as unknown as Record<symbol, string | undefined>

export const setInitialTheme = (theme: string): void => {
  shared[INITIAL_THEME_KEY] = theme
}

export const getInitialTheme = (): string | null => shared[INITIAL_THEME_KEY] ?? null
