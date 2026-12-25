import { computed, inject } from 'vue'
import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { AppConfig, ColorMode, Labels } from './config'

export interface AppContext {
  config: Readonly<Ref<AppConfig>>
  /** the choice: `light`, `dark` or `auto` */
  mode: Readonly<Ref<ColorMode>>
  /** what is on the screen */
  resolvedMode: Readonly<Ref<'light' | 'dark'>>
  /** switches the color mode and saves the choice for the next visit */
  setMode: (mode: ColorMode) => void
}

export const appKey: InjectionKey<AppContext> = Symbol('tabler-app')

/** The configuration and the color mode, for a component inside `<App>`. */
export function useApp(): AppContext {
  const context = inject(appKey, null)
  if (!context) throw new Error('useApp() has to be called inside an <App>')
  return context
}

/** The components work without an `<App>` too, then with the English text. */
export function useLabels(): ComputedRef<Required<Labels>> {
  const context = inject(appKey, null)
  return computed(() => {
    const labels = context?.config.value.labels
    return { close: labels?.close ?? 'Close', loading: labels?.loading ?? 'Loading' }
  })
}
