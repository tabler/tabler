import type { ComponentProps } from 'react'
import type { ThemeColor } from './colors'
import { cx } from './utils'

export interface SpinnerProps extends Omit<ComponentProps<'div'>, 'color' | 'children'> {
  type?: 'border' | 'grow'
  color?: ThemeColor
  size?: 'sm'
  /** read by screen readers */
  label?: string
}

export function Spinner({ type = 'border', color, size, label = 'Loading', className, ...rest }: SpinnerProps) {
  return (
    <div className={cx(`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`, className)} role="status" {...rest}>
      <span className="visually-hidden">{label}</span>
    </div>
  )
}
