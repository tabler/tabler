/**
 * --------------------------------------------------------------------------
 * Tabler util/popup.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import { getElement } from './index'

// A tip, a calendar or a combobox menu often sits on <body>, far from the
// element that opened it. For the layers around that element it is still inside
// them: a dialog must not take the focus away from it, and a click in it is not
// a click outside of a menu.
const triggers = new WeakMap<EventTarget, Element>()

const linkPopup = (popup: Element, trigger: Element): void => {
  triggers.set(popup, trigger)
}

const isInside = (container: Element, node: Node): boolean => {
  if (container.contains(node)) {
    return true
  }

  let popup: Node | null = node
  while (popup && !triggers.has(popup)) {
    popup = popup.parentNode
  }

  return popup ? isInside(container, triggers.get(popup)!) : false
}

// Reads the path of the event: a click can redraw the popup, as a calendar does,
// and its target is no longer in the page by the time the event gets here. The
// container can be a popup too, as a menu is: a click in it is not in a popup of it.
const isPopupEventInside = (event: Event, container: Element): boolean => event.composedPath().some((node) => node !== container && triggers.has(node) && isInside(container, node as Node))

// An overlay is a `<dialog>` that is open over the page: a Dialog, a Drawer, a
// lightbox, or a sidebar while it is a drawer. The attribute tells them from the ones
// that are part of the page now, like a sidebar or a responsive drawer above its
// breakpoint, so ask when the popup opens and do not keep the answer.
const SELECTOR_OVERLAY = 'dialog[open]'

// Cancelable, and fired before the exit transition
const OVERLAY_HIDE_EVENTS = ['hide.bs.dialog', 'hide.bs.drawer']
// For an overlay no plugin closes. It does not bubble.
const EVENT_NATIVE_CLOSE = 'close'

/** The overlay `element` is in, or `null` when it is part of the page. */
const getOverlay = (element: Element): HTMLElement | null => element.closest<HTMLElement>(SELECTOR_OVERLAY)

const hasOpenOverlay = (): boolean => document.querySelector(SELECTOR_OVERLAY) !== null

/**
 * The element to append the popup of `element` to: the `container` option when it is
 * set, or the overlay around the element. On `<body>` the popup would be under it.
 */
const getPopupContainer = (element: Element, container?: unknown): HTMLElement => getElement(container) ?? getOverlay(element) ?? document.body

/**
 * Calls back when an overlay around `element` starts to close.
 * Returns a function that removes the listeners.
 */
const onOverlayHide = (element: Element, callback: () => void): (() => void) => {
  const listener = (event: Event): void => {
    const overlay = event.target

    // Other elements can fire a `close` of their own. The one of a dialog is
    // queued, so the overlay can be open again by now.
    if (event.defaultPrevented || (event.type === EVENT_NATIVE_CLOSE && (!(overlay instanceof HTMLDialogElement) || overlay.open))) {
      return
    }

    if (isInside(overlay as Element, element)) {
      callback()
    }
  }

  // The events of an overlay in a shadow root do not leave it
  const roots = new Set([document, element.getRootNode()])

  for (const root of roots) {
    for (const type of OVERLAY_HIDE_EVENTS) {
      root.addEventListener(type, listener)
    }

    root.addEventListener(EVENT_NATIVE_CLOSE, listener, true)
  }

  return () => {
    for (const root of roots) {
      for (const type of OVERLAY_HIDE_EVENTS) {
        root.removeEventListener(type, listener)
      }

      root.removeEventListener(EVENT_NATIVE_CLOSE, listener, true)
    }
  }
}

export { getOverlay, getPopupContainer, hasOpenOverlay, isInside, isPopupEventInside, linkPopup, onOverlayHide }
