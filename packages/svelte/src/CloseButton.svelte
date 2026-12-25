<script lang="ts" module>
  import type { HTMLButtonAttributes } from 'svelte/elements'

  export interface CloseButtonProps extends Omit<HTMLButtonAttributes, 'aria-label'> {
    /** what the button does, read by screen readers */
    label?: string
  }
</script>

<script lang="ts">
  let { label = 'Close', class: className, ...rest }: CloseButtonProps = $props()
</script>

<button type="button" aria-label={label} {...rest} class={['btn-close', className]}></button>
