import type { ComponentProps } from 'react'
import { useLabels } from './App'
import { cx } from './utils'

export interface CloseButtonProps extends Omit<ComponentProps<'button'>, 'aria-label'> {
  /** what the button does, read by screen readers; from the config of App when left out */
  label?: string
}

export function CloseButton({ label, className, ...rest }: CloseButtonProps) {
  const labels = useLabels()
  return <button type="button" className={cx('btn-close', className)} aria-label={label ?? labels.close} {...rest} />
}
