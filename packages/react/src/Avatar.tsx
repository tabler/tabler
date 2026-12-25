import type { ComponentProps, ReactNode } from 'react'
import type { ThemeColor } from './colors'
import { cx, withIconClass } from './utils'

export interface AvatarProps extends Omit<ComponentProps<'span'>, 'color'> {
  /** a photo; without it the avatar shows `icon` or its children, such as initials */
  src?: string
  /** says who is in the photo; leave it out when the name is written next to the avatar */
  alt?: string
  icon?: ReactNode
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  shape?: 'rounded' | 'square'
  color?: ThemeColor
  /** the colour of the status dot */
  status?: ThemeColor
}

export function Avatar({ src, alt, icon, size, shape, color, status, className, style, children, ...rest }: AvatarProps) {
  return (
    <span className={cx('avatar', size && `avatar-${size}`, shape && `avatar-${shape}`, color && `bg-${color}-lt`, className)} style={src ? { backgroundImage: `url(${JSON.stringify(src)})`, ...style } : style} role={alt ? 'img' : undefined} aria-label={alt} {...rest}>
      {status && <span className={`badge bg-${status}`} />}
      {!src && (icon ? withIconClass(icon) : children)}
    </span>
  )
}
