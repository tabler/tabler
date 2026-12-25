<script lang="ts" module>
  import type { Snippet } from 'svelte'
  import type { AppConfig, ModeState } from './config'

  export interface AppProps {
    config?: AppConfig
    children?: Snippet
  }
</script>

<script lang="ts">
  import { provideApp } from './app-context'
  import { applyAttributes, initialMode, serializeAttributes, watchMode } from './config'
  import { loadCore } from './use-plugin.svelte'

  // Holds the configuration of the application. Use one, around everything else; it adds no element of its own.
  let { config = {}, children }: AppProps = $props()

  const defaultMode = $derived(config.theme?.mode ?? 'auto')
  const attributes = $derived(serializeAttributes(config))

  let watched = $state.raw<ModeState>()
  const current = $derived(watched ?? initialMode(defaultMode))

  $effect(() => applyAttributes(attributes))
  $effect(() => watchMode(defaultMode, (next) => (watched = next)))

  provideApp({
    get config() {
      return config
    },
    get mode() {
      return current.mode
    },
    get resolvedMode() {
      return current.resolvedMode
    },
    setMode: (mode) => void loadCore().then((core) => core.setTheme(mode)),
  })
</script>

{@render children?.()}
