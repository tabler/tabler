<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'

  export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    size?: 'sm' | 'md' | 'lg'
    borderless?: boolean
    /** a coloured stripe on one edge */
    status?: ThemeColor
    statusPosition?: 'top' | 'bottom' | 'start'
  }
</script>

<script lang="ts">
  let { size, borderless, status, statusPosition = 'top', class: className, children, ...rest }: CardProps = $props()
</script>

<div {...rest} class={['card', size && `card-${size}`, borderless && 'card-borderless', className]}>
  {#if status}<div class={`card-status-${statusPosition} bg-${status}`}></div>{/if}
  {@render children?.()}
</div>
