<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements'

  let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props()
</script>

<div {...rest} class={['modal-body', className]}>{@render children?.()}</div>
