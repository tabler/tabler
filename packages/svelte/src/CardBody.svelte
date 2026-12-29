<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements'

  let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props()
</script>

<div {...rest} class={['card-body', className]}>{@render children?.()}</div>
