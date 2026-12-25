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
 * on unmount and creates it again when a signal read in `options` changes. `current` is null until core has loaded.
 */
export function usePlugin<E extends HTMLElement, O, P extends { dispose(): void }>(element: () => E | null | undefined, options: () => O, create: (core: TablerCore, element: E, options: O) => P, onReady?: () => void): { readonly current: P | null } {
  let instance: P | null = null

  const target = $derived(element())

  $effect(() => {
    const node = target
    const current = options()
    if (!node) return
    let active = true

    void loadCore().then((loaded) => {
      if (!active) return
      instance = create(loaded, node, current)
      onReady?.()
    })

    return () => {
      active = false
      instance?.dispose()
      instance = null
    }
  })

  return {
    get current() {
      return instance
    },
  }
}

/** Listens to the events of a plugin, such as `shown.bs.modal`. */
export function useListeners(element: () => HTMLElement | null | undefined, listeners: Record<string, (event: Event) => void>): void {
  $effect(() => {
    const node = element()
    if (!node) return
    const controller = new AbortController()
    for (const [name, listener] of Object.entries(listeners)) node.addEventListener(name, listener, { signal: controller.signal })
    return () => controller.abort()
  })
}
