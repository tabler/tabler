import type { ComponentProps } from 'react'
import { cx } from './utils'

export interface CloseButtonProps extends Omit<ComponentProps<'button'>, 'aria-label'> {
  /** what the button does, read by screen readers */
  label?: string
}

export function CloseButton({ label = 'Close', className, ...rest }: CloseButtonProps) {
  return <button type="button" className={cx('btn-close', className)} aria-label={label} {...rest} />
}
