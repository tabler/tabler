import type { ComponentProps } from 'react'
import type { ThemeColor } from './colors'
import { useLabels } from './App'
import { cx } from './utils'

export interface SpinnerProps extends Omit<ComponentProps<'div'>, 'color' | 'children'> {
  type?: 'border' | 'grow'
  color?: ThemeColor
  size?: 'sm'
  /** read by screen readers; from the config of App when left out */
  label?: string
}

export function Spinner({ type = 'border', color, size, label, className, ...rest }: SpinnerProps) {
  const labels = useLabels()

  return (
    <div className={cx(`spinner-${type}`, color && `text-${color}`, size && `spinner-${type}-${size}`, className)} role="status" {...rest}>
      <span className="visually-hidden">{label ?? labels.loading}</span>
    </div>
  )
}
