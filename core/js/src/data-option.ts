import Manipulator from './bootstrap/dom/manipulator'

/**
 * Reads one option the way a component does: from its own data attribute
 * first, then from the `data-bs-config` JSON.
 */
export const dataOption = (element: HTMLElement, key: string): unknown => {
  const value: unknown = Manipulator.getDataAttribute(element, key)
  if (value !== null && value !== undefined) {
    return value
  }

  const config: unknown = Manipulator.getDataAttribute(element, 'config')
  return typeof config === 'object' && config !== null ? (config as Record<string, unknown>)[key] : undefined
}
