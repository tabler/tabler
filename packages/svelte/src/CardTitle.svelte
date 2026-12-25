<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'

  export interface CardTitleProps extends HTMLAttributes<HTMLElement> {
    /** `h2` by default, since a card sits under the `h1` of the page */
    as?: string
  }
</script>

<script lang="ts">
  let { as = 'h2', class: className, children, ...rest }: CardTitleProps = $props()
</script>

<svelte:element this={as} {...rest} class={['card-title', className]}>{@render children?.()}</svelte:element>
