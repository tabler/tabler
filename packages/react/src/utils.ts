import { cloneElement, isValidElement, useLayoutEffect, useRef } from 'react'
import type { ReactNode, Ref, RefObject } from 'react'

/** Joins class names and skips the empty ones. */
export function cx(...classes: (string | false | null | undefined)[]): string | undefined {
  return classes.filter(Boolean).join(' ') || undefined
}

/** The styles of core look for `.icon`, which the icons of `@tabler/icons-react` do not have. */
export function withIconClass(icon: ReactNode, className?: string): ReactNode {
  if (!isValidElement<{ className?: string }>(icon)) return icon
  return cloneElement(icon, { className: cx('icon', className, icon.props.className) })
}

/** A ref with the value of the last render, for a listener that is added once. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}

/** One callback ref that fills several refs. */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): (node: T | null) => () => void {
  return (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') {
        const cleanup = ref(node)
        return typeof cleanup === 'function' ? cleanup : () => void ref(null)
      }
      if (ref) ref.current = node
      return () => {
        if (ref) ref.current = null
      }
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  }
}
