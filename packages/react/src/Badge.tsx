import type { ComponentProps } from 'react'
import type { ThemeColor } from './colors'
import { cx } from './utils'

export interface BadgeProps extends Omit<ComponentProps<'span'>, 'color'> {
  color?: ThemeColor
  /** a tinted background instead of a solid one */
  light?: boolean
  size?: 'sm' | 'lg'
  pill?: boolean
}

export function Badge({ color, light, size, pill, className, ...rest }: BadgeProps) {
  return <span className={cx('badge', size && `badge-${size}`, color && (light ? `bg-${color}-lt` : `bg-${color} text-${color}-fg`), pill && 'badge-pill', className)} {...rest} />
}
