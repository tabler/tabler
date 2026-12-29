<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'

  export interface DropdownProps extends HTMLAttributes<HTMLDivElement> {
    /** where the menu opens; down when left out */
    direction?: 'up' | 'start' | 'end'
    onOpenChange?: (open: boolean) => void
  }
</script>

<script lang="ts">
  import { provideDropdown } from './dropdown-context'

  // Holds a DropdownToggle and, right after it, a DropdownMenu.
  let { direction, onOpenChange, class: className, children, ...rest }: DropdownProps = $props()

  let open = $state(false)

  provideDropdown({
    get open() {
      return open
    },
    setOpen(next) {
      open = next
      onOpenChange?.(next)
    },
  })
</script>

<div {...rest} class={[direction ? `drop${direction}` : 'dropdown', className]}>{@render children?.()}</div>
