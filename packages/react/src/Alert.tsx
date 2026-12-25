import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { CloseButton } from './CloseButton'
import { cx, withIconClass } from './utils'

export interface AlertProps extends Omit<ComponentProps<'div'>, 'color' | 'title'> {
  color: 'success' | 'warning' | 'danger' | 'info'
  /** `important` is filled, `minor` has no border */
  variant?: 'important' | 'minor'
  title?: ReactNode
  icon?: ReactNode
  /** adds a close button */
  dismissible?: boolean
  /** runs once the alert is gone */
  onClosed?: () => void
}

/** Closes on its own: the Alert plugin of core removes the element from the page, which React would not know about. */
export function Alert({ color, variant, title, icon, dismissible, onClosed, className, children, ...rest }: AlertProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'open' | 'closing' | 'closed'>('open')

  if (state === 'closed') return null

  const finish = () => {
    setState('closed')
    onClosed?.()
  }

  const close = () => {
    // No transition to wait for, such as with reduced motion
    const animated =
      ref.current &&
      getComputedStyle(ref.current)
        .transitionDuration.split(',')
        .some((duration) => parseFloat(duration) > 0)
    if (animated) setState('closing')
    else finish()
  }

  return (
    <div
      role="alert"
      {...rest}
      ref={ref}
      className={cx('alert', variant && `alert-${variant}`, `alert-${color}`, dismissible && 'alert-dismissible fade', dismissible && state === 'open' && 'show', className)}
      onTransitionEnd={(event) => state === 'closing' && event.target === event.currentTarget && event.propertyName === 'opacity' && finish()}
    >
      {icon && <div className="alert-icon">{withIconClass(icon, 'alert-icon')}</div>}
      <div>
        {title != null && <h3 className="alert-heading">{title}</h3>}
        {children != null && <div className="alert-description">{children}</div>}
      </div>
      {dismissible && <CloseButton onClick={close} />}
    </div>
  )
}
