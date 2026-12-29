import { useEffect, useRef } from 'react'
import type { DependencyList, RefObject } from 'react'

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
 * before unmount and creates it again when `deps` change. The ref is null until core has loaded.
 */
export function usePlugin<E extends HTMLElement, P extends { dispose(): void }>(ref: RefObject<E | null>, create: (core: TablerCore, element: E) => P, deps: DependencyList, onReady?: () => void): RefObject<P | null> {
  const instance = useRef<P | null>(null)

  useEffect(() => {
    let active = true

    void loadCore().then((loaded) => {
      if (!active || !ref.current) return
      instance.current = create(loaded, ref.current)
      onReady?.()
    })

    return () => {
      active = false
      instance.current?.dispose()
      instance.current = null
    }
  }, deps)

  return instance
}
