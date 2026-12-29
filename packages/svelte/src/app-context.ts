import { getContext, setContext } from 'svelte'
import type { AppConfig, ColorMode, Labels, ModeState } from './config'

/** Read the values from the object, `app.mode`: a destructured value does not follow a change. */
export interface AppContext extends Readonly<ModeState> {
  readonly config: AppConfig
  /** switches the color mode and saves the choice for the next visit */
  setMode(mode: ColorMode): void
}

const key = Symbol('tabler-app')

export const provideApp = (context: AppContext) => setContext(key, context)

/** The configuration and the color mode, for a component inside `<App>`. */
export function useApp(): AppContext {
  const context = getContext<AppContext | undefined>(key)
  if (!context) throw new Error('useApp() has to be called inside an <App>')
  return context
}

/** The components work without an `<App>` too, then with the English text. */
export function useLabels(): Readonly<Required<Labels>> {
  const context = getContext<AppContext | undefined>(key)
  return {
    get close() {
      return context?.config.labels?.close ?? 'Close'
    },
    get loading() {
      return context?.config.labels?.loading ?? 'Loading'
    },
  }
}
