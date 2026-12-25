import type { ComponentProps, ElementType, ReactNode } from 'react'
import type { ThemeColor } from './colors'
import { cx } from './utils'

export interface CardProps extends ComponentProps<'div'> {
  size?: 'sm' | 'md' | 'lg'
  borderless?: boolean
  /** a coloured stripe on one edge */
  status?: ThemeColor
  statusPosition?: 'top' | 'bottom' | 'start'
}

export function Card({ size, borderless, status, statusPosition = 'top', className, children, ...rest }: CardProps) {
  return (
    <div className={cx('card', size && `card-${size}`, borderless && 'card-borderless', className)} {...rest}>
      {status && <div className={`card-status-${statusPosition} bg-${status}`} />}
      {children}
    </div>
  )
}

export interface CardHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  title?: ReactNode
  /** heading level of the title */
  titleAs?: ElementType
}

/** The children come after the title, for example CardActions. */
export function CardHeader({ title, titleAs, className, children, ...rest }: CardHeaderProps) {
  return (
    <div className={cx('card-header', className)} {...rest}>
      {title != null && <CardTitle as={titleAs}>{title}</CardTitle>}
      {children}
    </div>
  )
}

export interface CardTitleProps extends ComponentProps<'h2'> {
  /** `h2` by default, since a card sits under the `h1` of the page */
  as?: ElementType
}

export function CardTitle({ as: Tag = 'h2', className, ...rest }: CardTitleProps) {
  return <Tag className={cx('card-title', className)} {...rest} />
}

export function CardActions({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('card-actions', className)} {...rest} />
}

export function CardBody({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('card-body', className)} {...rest} />
}

export function CardFooter({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('card-footer', className)} {...rest} />
}
