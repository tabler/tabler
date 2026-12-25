<script lang="ts" module>
  import type { HTMLButtonAttributes } from 'svelte/elements'

  export interface CloseButtonProps extends Omit<HTMLButtonAttributes, 'aria-label'> {
    /** what the button does, read by screen readers; from the config of App when left out */
    label?: string
  }
</script>

<script lang="ts">
  import { useLabels } from './app-context'

  let { label, class: className, ...rest }: CloseButtonProps = $props()
  const labels = useLabels()
</script>

<button type="button" aria-label={label ?? labels.close} {...rest} class={['btn-close', className]}></button>
