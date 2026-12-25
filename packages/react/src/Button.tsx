import type { ComponentProps, ReactNode } from 'react'
import type { ThemeColor } from './colors'
import { cx, withIconClass } from './utils'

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
  icon?: ReactNode
  iconEnd?: ReactNode
  /** closes the Modal the button sits in */
  dismiss?: boolean
}

type NativeProps<T extends 'a' | 'button'> = Omit<ComponentProps<T>, keyof ButtonOwnProps>

/** With `href` it is a link, without it a button. */
export type ButtonProps = ButtonOwnProps & ((NativeProps<'a'> & { href: string }) | (NativeProps<'button'> & { href?: undefined }))

export function Button({ color, variant, size, shape, block, action, loading, disabled, icon, iconEnd, dismiss, className, children, ...rest }: ButtonProps) {
  const iconOnly = icon != null && children == null

  const shared = {
    'className': cx(
      'btn',
      color ? `btn-${variant ? `${variant}-` : ''}${color}` : variant && `btn-${variant}`,
      size && size !== 'md' && `btn-${size}`,
      shape && `btn-${shape}`,
      action && 'btn-action',
      block && 'w-100',
      iconOnly && 'btn-icon',
      loading && 'btn-loading',
      rest.href !== undefined && disabled && 'disabled',
      className,
    ),
    'data-bs-dismiss': dismiss ? 'modal' : undefined,
    'children': (
      <>
        {withIconClass(icon)}
        {children}
        {withIconClass(iconEnd, 'icon-end')}
      </>
    ),
  }

  if (rest.href !== undefined) {
    return <a {...shared} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} {...rest} />
  }

  return <button {...shared} type="button" disabled={disabled} {...rest} />
}
