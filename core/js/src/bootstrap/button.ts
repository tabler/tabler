/**
 * --------------------------------------------------------------------------
 * Bootstrap button.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler.js'
import { defineJQueryPlugin, onDOMContentLoaded } from './util/index.js'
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

EventHandler.on(document, EVENT_CLICK_DATA_API, SELECTOR_DATA_TOGGLE, (event: Event) => {
  event.preventDefault()

  const target = (event.target as HTMLElement)?.closest<HTMLElement>(SELECTOR_DATA_TOGGLE)
  if (!target) {
    return
  }

  const data = Button.getOrCreateInstance(target)
  data.toggle()
})

export const initPressedState = (): void => {
  for (const element of document.querySelectorAll<HTMLElement>(SELECTOR_DATA_TOGGLE)) {
    if (!element.hasAttribute('aria-pressed')) {
      element.setAttribute('aria-pressed', String(element.classList.contains(CLASS_NAME_ACTIVE)))
    }
  }
}

onDOMContentLoaded(initPressedState)

defineJQueryPlugin(Button)

export default Button
