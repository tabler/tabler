/**
 * --------------------------------------------------------------------------
 * Bootstrap util/hash-target.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import Manipulator from '../dom/manipulator'

interface HashTargetHandler {
  /** The trigger that opens the element, or `null` when another component has to open it. */
  getTrigger: (element: HTMLElement) => HTMLElement | null
  /** Resolves when the element is open, with `false` when it stayed closed. */
  open: (element: HTMLElement, trigger: HTMLElement | null) => Promise<boolean>
  matches: (element: HTMLElement) => boolean
}

const decodeFragment = (value: string): string => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** The element the URL fragment names, when it opts in with `data-bs-hash`. */
const getHashTarget = (): HTMLElement | null => {
  const id = decodeFragment(window.location.hash.slice(1))
  const element = id ? document.getElementById(id) : null

  return element && Manipulator.hasAttribute(element, 'hash') ? element : null
}

/**
 * Opens an element with `data-bs-hash` when the URL fragment names it, on load
 * and on every `hashchange`. The element is hidden until it is open, so the page
 * scrolls to its trigger first and to the element once it is shown.
 */
const enableHashTarget = ({ matches, getTrigger, open }: HashTargetHandler): void => {
  let generation = 0

  const onHash = async (): Promise<void> => {
    const current = ++generation
    const element = getHashTarget()

    if (!element || !matches(element)) {
      return
    }

    const trigger = getTrigger(element)
    trigger?.scrollIntoView()

    // The fragment may name another element by the time this one is open
    if ((await open(element, trigger)) && current === generation && getHashTarget() === element) {
      element.scrollIntoView()
    }
  }

  const listener = (): void => {
    onHash().catch((error) => console.error(error))
  }

  window.addEventListener('hashchange', listener)

  if (document.readyState === 'complete') {
    listener()
  } else {
    window.addEventListener('load', listener)
  }
}

export { enableHashTarget, getHashTarget }
export type { HashTargetHandler }
