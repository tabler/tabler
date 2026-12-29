<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'

  export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
    color?: ThemeColor
    /** a tinted background instead of a solid one */
    light?: boolean
    size?: 'sm' | 'lg'
    pill?: boolean
  }
</script>

<script lang="ts">
  let { color, light, size, pill, class: className, children, ...rest }: BadgeProps = $props()
</script>

<span {...rest} class={['badge', size && `badge-${size}`, color && (light ? `bg-${color}-lt` : `bg-${color} text-${color}-fg`), pill && 'badge-pill', className]}>{@render children?.()}</span>
