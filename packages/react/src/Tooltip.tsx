import { cloneElement, useMemo, useRef } from 'react'
import type { ReactElement, Ref } from 'react'
import { usePlugin } from './use-plugin'
import { mergeRefs } from './utils'

export interface TooltipProps {
  /** plain text */
  content: string
  placement?: 'auto' | 'top' | 'bottom' | 'left' | 'right'
  /** one element that takes a `ref` and can be focused, such as a Button */
  children: ReactElement<{ ref?: Ref<HTMLElement> }>
}

export function Tooltip({ content, placement = 'top', children }: TooltipProps) {
  const element = useRef<HTMLElement>(null)
  const childRef = children.props.ref

  usePlugin(element, (core, node) => core.Tooltip.getOrCreateInstance(node, { title: content, placement }), [content, placement])

  const ref = useMemo(() => mergeRefs(element, childRef), [childRef])

  return cloneElement(children, { ref })
}
