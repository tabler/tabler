/**
 * --------------------------------------------------------------------------
 * Tabler util/popup.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

// A tip, a calendar or a combobox menu often sits on <body>, far from the
// element that opened it. For the layers around that element it is still inside
// them: a dialog must not take the focus away from it, and a click in it is not
// a click outside of a dropdown.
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
// and its target is no longer in the page by the time the event gets here
const isPopupEventInside = (event: Event, container: Element): boolean => event.composedPath().some((node) => triggers.has(node) && isInside(container, node as Node))

const DIALOG_HIDE_EVENTS = ['hide.bs.modal', 'hide.bs.offcanvas']

/**
 * Calls back when a modal or an offcanvas around `trigger` starts to close.
 * Returns a function that removes the listeners.
 */
const onDialogHide = (trigger: Element, callback: () => void): (() => void) => {
  const listener = (event: Event): void => {
    if (!event.defaultPrevented && isInside(event.target as Element, trigger)) {
      callback()
    }
  }

  for (const type of DIALOG_HIDE_EVENTS) {
    document.addEventListener(type, listener)
  }

  return () => {
    for (const type of DIALOG_HIDE_EVENTS) {
      document.removeEventListener(type, listener)
    }
  }
}

export { DIALOG_HIDE_EVENTS, isInside, isPopupEventInside, linkPopup, onDialogHide }
