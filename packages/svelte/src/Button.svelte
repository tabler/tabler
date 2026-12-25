<script lang="ts" module>
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements'
  import type { ThemeColor } from './colors'
  import type { IconComponent } from './icon'

  interface ButtonOwnProps {
    /** solid by default; the secondary colour is not for buttons, leave `color` out instead */
    color?: Exclude<ThemeColor, 'secondary'>
    variant?: 'outline' | 'ghost'
    size?: 'sm' | 'md' | 'lg' | 'xl'
    shape?: 'pill' | 'square'
    /** as wide as its container */
    block?: boolean
    /** a small, quiet icon button for card headers, toolbars and table rows */
    action?: boolean
    /** a spinner in place of the content */
    loading?: boolean
    disabled?: boolean
    /** an icon before the label; without a label the button is square and needs an `aria-label` */
    icon?: IconComponent
    iconEnd?: IconComponent
    /** closes the Modal the button sits in */
    dismiss?: boolean
    /** the element, for `bind:ref` */
    ref?: HTMLElement | null
  }

  /** With `href` it is a link, without it a button. */
  export type ButtonProps = ButtonOwnProps & ((Omit<HTMLAnchorAttributes, keyof ButtonOwnProps> & { href: string }) | (Omit<HTMLButtonAttributes, keyof ButtonOwnProps> & { href?: undefined }))
</script>

<script lang="ts">
  let { color, variant, size, shape, block, action, loading, disabled, icon: Icon, iconEnd: IconEnd, dismiss, ref = $bindable(null), href, class: className, children, ...rest }: ButtonProps = $props()

  const link = $derived(href !== undefined)
</script>

<svelte:element
  this={link ? 'a' : 'button'}
  bind:this={ref}
  type={link ? undefined : 'button'}
  {href}
  disabled={(!link && disabled) || undefined}
  aria-disabled={(link && disabled) || undefined}
  tabindex={link && disabled ? -1 : undefined}
  data-bs-dismiss={dismiss ? 'modal' : undefined}
  {...rest}
  class={['btn', color ? `btn-${variant ? `${variant}-` : ''}${color}` : variant && `btn-${variant}`, size && size !== 'md' && `btn-${size}`, shape && `btn-${shape}`, action && 'btn-action', block && 'w-100', Icon && !children && 'btn-icon', loading && 'btn-loading', link && disabled && 'disabled', className]}
>
  {#if Icon}<Icon class="icon" />{/if}
  {@render children?.()}
  {#if IconEnd}<IconEnd class="icon icon-end" />{/if}
</svelte:element>
