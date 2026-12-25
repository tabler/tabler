<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'

  export interface SpinnerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
    type?: 'border' | 'grow'
    color?: ThemeColor
    size?: 'sm'
    /** read by screen readers */
    label?: string
  }
</script>

<script lang="ts">
  let { type = 'border', color, size, label = 'Loading', class: className, ...rest }: SpinnerProps = $props()
</script>

<div role="status" {...rest} class={[`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`, className]}>
  <span class="visually-hidden">{label}</span>
</div>
