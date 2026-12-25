import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import type { ThemeColor } from './colors'
import { Button } from './Button'
import type { ButtonProps } from './Button'
import { usePlugin } from './use-plugin'
import { cx, mergeRefs, useLatest, withIconClass } from './utils'

interface DropdownContextValue {
  open: boolean
  setOpen: (open: boolean) => void
}

const DropdownContext = createContext<DropdownContextValue | null>(null)

function useDropdown(component: string): DropdownContextValue {
  const context = useContext(DropdownContext)
  if (!context) throw new Error(`<${component}> has to be inside a <Dropdown>`)
  return context
}

export interface DropdownProps extends ComponentProps<'div'> {
  /** where the menu opens; down when left out */
  direction?: 'up' | 'start' | 'end'
  onOpenChange?: (open: boolean) => void
}

/** Holds a DropdownToggle and, right after it, a DropdownMenu. */
export function Dropdown({ direction, onOpenChange, className, ...rest }: DropdownProps) {
  const [open, setOpenState] = useState(false)

  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }

  return (
    <DropdownContext value={{ open, setOpen }}>
      <div className={cx(direction ? `drop${direction}` : 'dropdown', className)} {...rest} />
    </DropdownContext>
  )
}

export type DropdownToggleProps = Extract<ButtonProps, { href?: undefined }> & {
  /** an arrow at the end that says the button opens a menu */
  caret?: boolean
}

export function DropdownToggle({ caret = true, className, ref, ...rest }: DropdownToggleProps) {
  const { open, setOpen } = useDropdown('DropdownToggle')
  const element = useRef<HTMLButtonElement>(null)
  const latestSetOpen = useLatest(setOpen)

  usePlugin(element, (core, node) => core.Dropdown.getOrCreateInstance(node), [])

  // The plugin opens and closes the menu. React follows it, so that a new `className` does not drop the `show` class.
  useEffect(() => {
    const node = element.current
    if (!node) return
    const onShown = () => latestSetOpen.current(true)
    const onHidden = () => latestSetOpen.current(false)
    node.addEventListener('shown.bs.dropdown', onShown)
    node.addEventListener('hidden.bs.dropdown', onHidden)
    return () => {
      node.removeEventListener('shown.bs.dropdown', onShown)
      node.removeEventListener('hidden.bs.dropdown', onHidden)
    }
  }, [latestSetOpen])

  return <Button {...rest} ref={mergeRefs(element, ref)} className={cx(caret && 'dropdown-toggle', open && 'show', className)} data-bs-toggle="dropdown" aria-expanded={open} />
}

export interface DropdownMenuProps extends ComponentProps<'div'> {
  /** lines the menu up with the end edge of its toggle */
  align?: 'end'
  arrow?: boolean
}

export function DropdownMenu({ align, arrow, className, ...rest }: DropdownMenuProps) {
  const { open } = useDropdown('DropdownMenu')
  return <div className={cx('dropdown-menu', align === 'end' && 'dropdown-menu-end', arrow && 'dropdown-menu-arrow', open && 'show', className)} {...rest} />
}

interface DropdownItemOwnProps {
  icon?: ReactNode
  /** `danger` for a destructive action */
  color?: ThemeColor
  /** the current choice or page */
  active?: boolean
  disabled?: boolean
}

type NativeItemProps<T extends 'a' | 'button'> = Omit<ComponentProps<T>, keyof DropdownItemOwnProps>

/** With `href` it is a link, without it a button. */
export type DropdownItemProps = DropdownItemOwnProps & ((NativeItemProps<'a'> & { href: string }) | (NativeItemProps<'button'> & { href?: undefined }))

export function DropdownItem({ icon, color, active, disabled, className, children, ...rest }: DropdownItemProps) {
  const shared = {
    'className': cx('dropdown-item', active && 'active', disabled && 'disabled', color && `text-${color}`, className),
    'aria-current': active || undefined,
    'children': (
      <>
        {withIconClass(icon, 'dropdown-item-icon')}
        {children}
      </>
    ),
  }

  if (rest.href !== undefined) {
    return <a {...shared} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} {...rest} />
  }

  return <button {...shared} type="button" disabled={disabled} {...rest} />
}

export function DropdownDivider({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('dropdown-divider', className)} {...rest} />
}
