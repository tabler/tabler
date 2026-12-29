import { shallowRef, watch } from 'vue'
import type { Ref, ShallowRef } from 'vue'

type TablerCore = typeof import('@tabler/core')

let core: Promise<TablerCore> | undefined

/** Loads `@tabler/core` once. It reads `document` on import, so it must not load on a server. */
export function loadCore(): Promise<TablerCore> {
  core ??= import('@tabler/core').catch((error: unknown) => {
    core = undefined
    throw error
  })
  return core
}

/**
 * Ties a plugin of `@tabler/core` to the life of an element: creates it after mount, disposes it
 * before unmount and creates it again when `options` change. The ref is null until core has loaded.
 */
export function usePlugin<E extends HTMLElement, O, P extends { dispose(): void }>(element: Readonly<Ref<E | null>>, options: () => O, create: (core: TablerCore, element: E, options: O) => P, onReady?: () => void): Readonly<ShallowRef<P | null>> {
  const instance: ShallowRef<P | null> = shallowRef(null)

  // The element is null during a server render, and a watcher does not run there
  watch(
    [element, options] as const,
    ([node, current], _, onCleanup) => {
      if (!node) return
      let active = true

      void loadCore().then((loaded) => {
        if (!active) return
        instance.value = create(loaded, node, current)
        onReady?.()
      })

      onCleanup(() => {
        active = false
        instance.value?.dispose()
        instance.value = null
      })
    },
    { flush: 'post' },
  )

  return instance
}
