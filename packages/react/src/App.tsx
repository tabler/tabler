import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { applyAttributes, initialMode, serializeAttributes, watchMode } from './config'
import type { AppConfig, ColorMode, Labels, ModeState } from './config'
import { loadCore } from './use-plugin'

export interface AppContextValue extends ModeState {
  config: AppConfig
  /** switches the color mode and saves the choice for the next visit */
  setMode: (mode: ColorMode) => void
}

const AppContext = createContext<AppContextValue | null>(null)

const noConfig: AppConfig = {}

const setMode = (mode: ColorMode) => void loadCore().then((core) => core.setTheme(mode))

export interface AppProps {
  config?: AppConfig
  children?: ReactNode
}

/** Holds the configuration of the application. Use one, around everything else; it adds no element of its own. */
export function App({ config = noConfig, children }: AppProps) {
  const defaultMode = config.theme?.mode ?? 'auto'
  const attributes = serializeAttributes(config)
  const [state, setState] = useState(() => initialMode(defaultMode))

  // Layout effects, so that the first paint already has the theme
  useLayoutEffect(() => applyAttributes(attributes), [attributes])
  useLayoutEffect(() => watchMode(defaultMode, setState), [defaultMode])

  const value = useMemo(() => ({ ...state, config, setMode }), [state, config])

  return <AppContext value={value}>{children}</AppContext>
}

/** The configuration and the color mode, for a component inside `<App>`. */
export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp() has to be called inside an <App>')
  return context
}

/** The components work without an `<App>` too, then with the English text. */
export function useLabels(): Required<Labels> {
  const labels = useContext(AppContext)?.config.labels
  return { close: labels?.close ?? 'Close', loading: labels?.loading ?? 'Loading' }
}
