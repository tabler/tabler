<script lang="ts" module>
  import type { HTMLAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'
  import type { IconComponent } from './icon'

  export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
    /** a photo; without it the avatar shows `icon` or its children, such as initials */
    src?: string
    /** says who is in the photo; leave it out when the name is written next to the avatar */
    alt?: string
    icon?: IconComponent
    size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
    shape?: 'rounded' | 'square'
    color?: ThemeColor
    /** the colour of the status dot */
    status?: ThemeColor
  }
</script>

<script lang="ts">
  let { src, alt, icon: Icon, size, shape, color, status, class: className, children, ...rest }: AvatarProps = $props()
</script>

<span role={alt ? 'img' : undefined} aria-label={alt} {...rest} class={['avatar', size && `avatar-${size}`, shape && `avatar-${shape}`, color && `bg-${color}-lt`, className]} style:background-image={src ? `url(${JSON.stringify(src)})` : undefined}>
  {#if status}<span class={`badge bg-${status}`}></span>{/if}
  {#if !src}
    {#if Icon}<Icon class="icon" />{:else}{@render children?.()}{/if}
  {/if}
</span>
