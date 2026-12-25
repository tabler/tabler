import { watch } from 'vue'
import type { Ref } from 'vue'

/** Listens to the events of a plugin, such as `shown.bs.modal`: a template reads the dots as modifiers. */
export function useListeners(element: Readonly<Ref<HTMLElement | null>>, listeners: Record<string, (event: Event) => void>): void {
  watch(
    element,
    (node, _, onCleanup) => {
      if (!node) return
      const controller = new AbortController()
      for (const [name, listener] of Object.entries(listeners)) node.addEventListener(name, listener, { signal: controller.signal })
      onCleanup(() => controller.abort())
    },
    { flush: 'post' },
  )
}
