<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'

  export interface SpinnerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
    type?: 'border' | 'grow'
    color?: ThemeColor
    size?: 'sm'
    /** read by screen readers; from the config of App when left out */
    label?: string
  }
</script>

<script lang="ts">
  import { useLabels } from './app-context'

  let { type = 'border', color, size, label, class: className, ...rest }: SpinnerProps = $props()
  const labels = useLabels()
</script>

<div role="status" {...rest} class={[`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`, className]}>
  <span class="visually-hidden">{label ?? labels.loading}</span>
</div>
