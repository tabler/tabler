import type { Attachment } from 'svelte/attachments'
import { loadCore } from './use-plugin.svelte'

export interface TooltipOptions {
  placement?: 'auto' | 'top' | 'bottom' | 'left' | 'right'
}

/** A tooltip for an element or component that can be focused: `<Button {@attach tooltip('Edit')} />`. The content is plain text. */
export function tooltip(content: string, { placement = 'top' }: TooltipOptions = {}): Attachment<HTMLElement> {
  return (element) => {
    let active = true
    let instance: { dispose(): void } | undefined

    void loadCore().then((core) => {
      if (active) instance = core.Tooltip.getOrCreateInstance(element, { title: content, placement })
    })

    return () => {
      active = false
      instance?.dispose()
    }
  }
}
