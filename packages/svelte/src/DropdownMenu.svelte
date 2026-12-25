<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'

  export interface DropdownMenuProps extends HTMLAttributes<HTMLDivElement> {
    /** lines the menu up with the end edge of its toggle */
    align?: 'end'
    arrow?: boolean
  }
</script>

<script lang="ts">
  import { useDropdown } from './dropdown-context'

  let { align, arrow, class: className, children, ...rest }: DropdownMenuProps = $props()

  const dropdown = useDropdown('DropdownMenu')
</script>

<div {...rest} class={['dropdown-menu', align === 'end' && 'dropdown-menu-end', arrow && 'dropdown-menu-arrow', dropdown.open && 'show', className]}>{@render children?.()}</div>
