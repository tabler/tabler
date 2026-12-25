// The same file in the React, Vue and Svelte packages: keep the three copies equal.

/** The values that `tabler-themes.css` of core has a rule for, and the defaults. */
export const themeOptions = {
  primary: ['blue', 'azure', 'indigo', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'inverted'],
  base: ['slate', 'gray', 'zinc', 'neutral', 'stone', 'mist'],
  font: ['sans-serif', 'serif', 'monospace', 'comic'],
  radius: [0, 0.5, 1, 1.5, 2],
  density: ['compact', 'default', 'comfortable'],
  borderWidth: [1, 2],
  shadow: ['none', 'default', 'hard'],
} as const

type ThemeOption<K extends keyof typeof themeOptions> = (typeof themeOptions)[K][number]

/** `auto` follows the system */
export type ColorMode = 'light' | 'dark' | 'auto'

export interface ThemeConfig {
  /** the color mode until the user picks one; the choice of the user is saved and wins */
  mode?: ColorMode
  primary?: ThemeOption<'primary'>
  /** the shade of the grays */
  base?: ThemeOption<'base'>
  font?: ThemeOption<'font'>
  /** a multiplier: 0 for square corners, 2 for the roundest */
  radius?: ThemeOption<'radius'>
  density?: ThemeOption<'density'>
  /** in pixels */
  borderWidth?: ThemeOption<'borderWidth'>
  shadow?: ThemeOption<'shadow'>
}

/** The text that components have built in, for translation. */
export interface Labels {
  /** close buttons; "Close" by default */
  close?: string
  /** spinners; "Loading" by default */
  loading?: string
}

/** Everything `<App>` can configure. A setting that is left out stays as the page has it. */
export interface AppConfig {
  /** all but `mode` need `tabler-themes.css` */
  theme?: ThemeConfig
  /** the `lang` of the page, such as `en` or `pt-BR` */
  lang?: string
  /** the `dir` of the page; `rtl` also needs the `.rtl.css` files of core */
  dir?: 'ltr' | 'rtl'
  labels?: Labels
}

export interface ModeState {
  /** the choice: `light`, `dark` or `auto` */
  mode: ColorMode
  /** what is on the screen */
  resolvedMode: 'light' | 'dark'
}

const setAttribute = (name: string, value: string | null) => {
  if (value === null) document.documentElement.removeAttribute(name)
  else document.documentElement.setAttribute(name, value)
}

/** The attributes of `<html>` for a config, as a string, so that an effect compares them by value. */
export function serializeAttributes({ theme = {}, lang, dir }: AppConfig): string {
  return JSON.stringify({
    lang,
    dir,
    'data-bs-theme-primary': theme.primary,
    'data-bs-theme-base': theme.base,
    'data-bs-theme-font': theme.font,
    'data-bs-theme-radius': theme.radius,
    'data-bs-theme-density': theme.density,
    'data-bs-theme-border-width': theme.borderWidth,
    'data-bs-theme-shadow': theme.shadow,
  })
}

/** Sets the attributes on `<html>`. Returns a function that brings the old ones back. */
export function applyAttributes(serialized: string): () => void {
  const previous = Object.entries(JSON.parse(serialized) as Record<string, string | number>).map(([name, value]) => {
    const old = document.documentElement.getAttribute(name)
    setAttribute(name, String(value))
    return [name, old] as const
  })
  return () => previous.forEach(([name, old]) => setAttribute(name, old))
}

// The names that `theme.ts` of core uses, so that `[data-bs-theme-value]` toggles and `setTheme()` work with `<App>`
const STORAGE_KEY = 'tabler-theme'
const ATTRIBUTE = 'data-bs-theme'
const EVENT_CHANGE = 'tabler:theme-change'

const isMode = (value: unknown): value is ColorMode => value === 'light' || value === 'dark' || value === 'auto'

function readChoice(): ColorMode | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isMode(stored) ? stored : null
  } catch {
    // Reading throws when the browser blocks site data
    return null
  }
}

/** The state before the first effect, the same on a server and in the browser. */
export const initialMode = (mode: ColorMode): ModeState => ({ mode, resolvedMode: mode === 'dark' ? 'dark' : 'light' })

/** Keeps `data-bs-theme` on `<html>` in step with the config, the choice of the user and the system. */
export function watchMode(fallback: ColorMode, onChange: (state: ModeState) => void): () => void {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
  const previous = document.documentElement.getAttribute(ATTRIBUTE)
  let choice = readChoice()

  const update = () => {
    const mode = choice ?? fallback
    const resolvedMode = mode === 'auto' ? (prefersDark.matches ? 'dark' : 'light') : mode
    setAttribute(ATTRIBUTE, resolvedMode)
    onChange({ mode, resolvedMode })
  }

  const onThemeChange = (event: Event) => {
    const { theme } = (event as CustomEvent<{ theme: unknown }>).detail
    // Core does not know the config: without a saved choice it follows the system, also when the config says `light`
    if (isMode(theme) && (theme !== 'auto' || readChoice() === 'auto')) choice = theme
    update()
  }

  update()
  prefersDark.addEventListener('change', update)
  document.addEventListener(EVENT_CHANGE, onThemeChange)

  return () => {
    prefersDark.removeEventListener('change', update)
    document.removeEventListener(EVENT_CHANGE, onThemeChange)
    setAttribute(ATTRIBUTE, previous)
  }
}
