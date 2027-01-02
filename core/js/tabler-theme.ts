/**
 * demo-theme is specifically loaded right after the body and not deferred
 * to ensure we switch to the chosen dark/light theme as fast as possible.
 * This will prevent any flashes of the light theme (default) before switching.
 */
import { setInitialTheme, themeDefaults, type ThemeKey } from './src/theme-config'

const params = new URLSearchParams(window.location.search)

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')

// A setting value is a short token: it ends up as a `data-bs-*` attribute on
// <html> and in localStorage, so anything else from the URL is ignored.
const VALUE_PATTERN = /^[a-z0-9.-]{1,32}$/

// Accessing localStorage throws when site data is blocked (Chrome "block all
// cookies", Safari with storage disabled, partitioned third-party frames), so
// every access is guarded and the switcher falls back to the page defaults.
const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch {
      // ignore: the choice applies to this page only
    }
  },
}

// The color mode chosen on load, before `auto` is resolved: it also covers a
// server-rendered attribute and a URL choice that storage could not keep.
let initialTheme: string = themeDefaults.theme

for (const key in themeDefaults) {
  const param = params.get(key)
  let selectedValue: string

  if (param && VALUE_PATTERN.test(param)) {
    storage.set('tabler-' + key, param)
    selectedValue = param
  } else {
    // A stored choice wins; otherwise a server-rendered attribute is the starting value.
    const storedTheme = storage.get('tabler-' + key)
    const serverValue = document.documentElement.getAttribute('data-bs-' + key)
    selectedValue = storedTheme ?? serverValue ?? themeDefaults[key as ThemeKey]
  }

  if (key === 'theme') {
    initialTheme = selectedValue
  }

  if (key === 'theme' && selectedValue === 'auto') {
    selectedValue = prefersDark.matches ? 'dark' : 'light'
  }

  if (selectedValue !== themeDefaults[key as ThemeKey]) {
    document.documentElement.setAttribute('data-bs-' + key, selectedValue)
  } else {
    document.documentElement.removeAttribute('data-bs-' + key)
  }
}

setInitialTheme(initialTheme)

// Banners the visitor closed (tabler.js keeps the list) are hidden before they
// render. A constructed stylesheet is used because it needs no CSP exception.
const closedBanners = (storage.get('tabler-banner') ?? '').split(' ').filter((id) => VALUE_PATTERN.test(id))
if (closedBanners.length) {
  try {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(closedBanners.map((id) => `[data-bs-banner-id="${id}"],[data-tblr-banner-id="${id}"]`).join() + '{display:none!important}')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  } catch {
    // ignore: tabler.js removes the banners once it loads
  }
}

prefersDark.addEventListener('change', (event) => {
  // A stored choice wins; without one, the page follows the system only when it
  // started in auto mode.
  if ((storage.get('tabler-theme') ?? initialTheme) === 'auto') {
    if (event.matches) {
      document.documentElement.setAttribute('data-bs-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-bs-theme')
    }
  }
})
