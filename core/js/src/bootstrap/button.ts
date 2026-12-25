/**
 * --------------------------------------------------------------------------
 * Bootstrap button.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import { registerPlugin, withDescendants } from './util/component-functions'
import { defineJQueryPlugin } from './util/index.js'
import type { JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

const NAME = 'button'
const DATA_KEY = 'bs.button'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const CLASS_NAME_ACTIVE = 'active'
const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'button')
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

class Button extends BaseComponent {
  declare _element: HTMLElement

  static get NAME(): string {
    return NAME
  }

  toggle(): void {
    this._element.setAttribute('aria-pressed', String(this._element.classList.toggle(CLASS_NAME_ACTIVE)))
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Button.getOrCreateInstance(this)

      if (config === 'toggle') {
        data.toggle()
      }
    })
  }
}

/**
 * A toggle button says whether it is pressed before the first click. Runs for
 * the page on load and for every root given to `init()`.
 */
export const initPressedState = (root: ParentNode = document): void => {
  for (const element of withDescendants(root, SELECTOR_DATA_TOGGLE)) {
    if (!element.hasAttribute('aria-pressed')) {
      element.setAttribute('aria-pressed', String(element.classList.contains(CLASS_NAME_ACTIVE)))
    }
  }
}

registerPlugin(Button, {
  when: 'ready',
  onInit: initPressedState,
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      preventDefault: 'always',
      action: ({ trigger }) => Button.getOrCreateInstance(trigger).toggle(),
    },
  ],
})

defineJQueryPlugin(Button)

export default Button
