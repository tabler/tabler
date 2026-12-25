<script lang="ts" module>
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'
  import type { IconComponent } from './icon'

  interface DropdownItemOwnProps {
    icon?: IconComponent
    /** `danger` for a destructive action */
    color?: ThemeColor
    /** the current choice or page */
    active?: boolean
    disabled?: boolean
  }

  /** With `href` it is a link, without it a button. */
  export type DropdownItemProps = DropdownItemOwnProps & ((Omit<HTMLAnchorAttributes, keyof DropdownItemOwnProps> & { href: string }) | (Omit<HTMLButtonAttributes, keyof DropdownItemOwnProps> & { href?: undefined }))
</script>

<script lang="ts">
  let { icon: Icon, color, active, disabled, href, class: className, children, ...rest }: DropdownItemProps = $props()

  const link = $derived(href !== undefined)
</script>

<svelte:element
  this={link ? 'a' : 'button'}
  type={link ? undefined : 'button'}
  {href}
  aria-current={active || undefined}
  disabled={(!link && disabled) || undefined}
  aria-disabled={(link && disabled) || undefined}
  tabindex={link && disabled ? -1 : undefined}
  {...rest}
  class={['dropdown-item', active && 'active', disabled && 'disabled', color && `text-${color}`, className]}
>
  {#if Icon}<Icon class="icon dropdown-item-icon" />{/if}
  {@render children?.()}
</svelte:element>
