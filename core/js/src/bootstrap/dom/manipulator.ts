/**
 * --------------------------------------------------------------------------
 * Bootstrap dom/manipulator.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

type DataValue = string | number | boolean | null | Record<string, unknown>

function normalizeData(value: string): DataValue {
  if (value === 'true') {
    return true
  }

  if (value === 'false') {
    return false
  }

  if (value === Number(value).toString()) {
    return Number(value)
  }

  if (value === '' || value === 'null') {
    return null
  }

  if (typeof value !== 'string') {
    return value
  }

  try {
    return JSON.parse(decodeURIComponent(value)) as DataValue
  } catch {
    return value
  }
}

function normalizeDataKey(key: string): string {
  return key.replace(/[A-Z]/g, (chr) => `-${chr.toLowerCase()}`)
}

// Every data attribute a user writes works with both prefixes, and `tblr` wins
// when an element has both. This module is the only place that knows it: build
// selectors with `dataSelector`, read with `getDataAttribute`, `getAttribute`
// or `hasAttribute`. Attributes the JS writes itself stay `data-bs-*`, because
// the CSS keys on that spelling.
const PREFIXES = ['tblr', 'bs'] as const

const attributeName = (prefix: string, key: string): string => `data-${prefix}-${normalizeDataKey(key)}`

const Manipulator = {
  // Writes `data-bs-*`, unless the element already carries the `tblr` spelling.
  setDataAttribute(element: HTMLElement, key: string, value: string): void {
    const prefix = element.hasAttribute(attributeName('tblr', key)) ? 'tblr' : 'bs'
    element.setAttribute(attributeName(prefix, key), value)
  },

  removeDataAttribute(element: HTMLElement, key: string): void {
    for (const prefix of PREFIXES) {
      element.removeAttribute(attributeName(prefix, key))
    }
  },

  getDataAttributes(element: HTMLElement | null): Record<string, DataValue> {
    if (!element) {
      return {}
    }

    const attributes: Record<string, DataValue> = {}

    for (const prefix of PREFIXES) {
      const keys = Object.keys(element.dataset).filter((key) => key.startsWith(prefix) && !key.startsWith(`${prefix}Config`))

      for (const key of keys) {
        let pureKey = key.replace(new RegExp(`^${prefix}`), '')
        pureKey = pureKey.charAt(0).toLowerCase() + pureKey.slice(1)
        if (!(pureKey in attributes)) {
          attributes[pureKey] = normalizeData(element.dataset[key]!)
        }
      }
    }

    return attributes
  },

  getDataAttribute(element: HTMLElement, key: string): DataValue {
    const value = Manipulator.getAttribute(element, key)
    return value === null ? null : normalizeData(value)
  },

  // The attribute as it is written, without the type conversion of getDataAttribute.
  getAttribute(element: Element, key: string): string | null {
    for (const prefix of PREFIXES) {
      const value = element.getAttribute(attributeName(prefix, key))
      if (value !== null) {
        return value
      }
    }

    return null
  },

  // True for the name of any data attribute of ours, under either prefix.
  isDataAttributeName(name: string): boolean {
    return PREFIXES.some((prefix) => name.startsWith(`data-${prefix}-`))
  },

  hasAttribute(element: Element, key: string): boolean {
    return PREFIXES.some((prefix) => element.hasAttribute(attributeName(prefix, key)))
  },

  // A selector for elements with the attribute under either prefix, optionally
  // with a value: dataSelector('toggle', 'modal'). It is one compound selector,
  // so it can be joined with others: `.dropdown-item${dataSelector('value')}`.
  dataSelector(key: string, value?: string): string {
    const match = value === undefined ? '' : `="${value}"`
    return `:is(${[...PREFIXES]
      .reverse()
      .map((prefix) => `[${attributeName(prefix, key)}${match}]`)
      .join(', ')})`
  },
}

export default Manipulator
