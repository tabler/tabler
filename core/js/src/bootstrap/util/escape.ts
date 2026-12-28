/**
 * --------------------------------------------------------------------------
 * Tabler util/escape.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

// One Escape closes one layer. A tip or a calendar opened from inside a modal
// notes the key here, and the modal around its trigger stays open. The event
// itself is left alone, so other listeners on the page still get it.
const handledBy = new WeakMap<Event, Element[]>()

const markEscapeHandled = (event: Event, trigger: Element): void => {
  handledBy.set(event, [...(handledBy.get(event) ?? []), trigger])
}

const isEscapeHandledInside = (event: Event, container: Element): boolean => (handledBy.get(event) ?? []).some((trigger) => container.contains(trigger))

export { isEscapeHandledInside, markEscapeHandled }
