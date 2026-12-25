/**
 * --------------------------------------------------------------------------
 * Tabler util/raise-above.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import SelectorEngine from '../dom/selector-engine'

const zIndexOf = (element: Element): number => Number.parseInt(getComputedStyle(element).zIndex, 10)

/**
 * Lifts a dialog and its backdrop over the open dialogs that match `selector`,
 * when the stylesheet would put it under them. The steps are small, so popovers
 * and tooltips stay on top. Returns a function that puts the old values back.
 */
const raiseAbove = (element: HTMLElement, backdrop: HTMLElement, selector: string): (() => void) | null => {
  const others = SelectorEngine.find(selector).filter((other) => !other.contains(element) && !element.contains(other))
  const highest = Math.max(...others.map(zIndexOf).filter((zIndex) => !Number.isNaN(zIndex)))

  // Also stops here when there are no others, or when the element is not a layer (`z-index: auto`)
  if (!(highest >= zIndexOf(element))) {
    return null
  }

  const layers = [backdrop, element]
  const previous = layers.map((layer) => layer.style.zIndex)

  for (const [index, layer] of layers.entries()) {
    layer.style.zIndex = `${highest + index + 1}`
  }

  return () => {
    for (const [index, layer] of layers.entries()) {
      layer.style.zIndex = previous[index]
    }
  }
}

export default raiseAbove
