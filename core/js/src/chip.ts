/**
 * --------------------------------------------------------------------------
 * Tabler chip.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { enableDismissTrigger, registerPlugin } from './bootstrap/util/component-functions'

/**
 * Constants
 */

const NAME = 'chip'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_CLOSE = `close${EVENT_KEY}`
const EVENT_CLOSED = `closed${EVENT_KEY}`

const SELECTOR_CHIP = '.chip, .tag'

/**
 * Class definition
 */

class Chip extends BaseComponent {
  declare _element: HTMLElement

  // Getters
  static get NAME(): string {
    return NAME
  }

  // Public
  close(): void {
    const closeEvent = EventHandler.trigger(this._element, EVENT_CLOSE)

    if (closeEvent?.defaultPrevented) {
      return
    }

    const next = this._element.contains(document.activeElement) ? SelectorEngine.focusableChildren(document.body).find((element) => !this._element.contains(element) && this._element.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) : null

    this._element.remove()
    next?.focus()
    EventHandler.trigger(this._element, EVENT_CLOSED)
    this.dispose()
  }
}

/**
 * Data API implementation
 */

enableDismissTrigger(Chip, 'close', SELECTOR_CHIP)

registerPlugin(Chip)

export default Chip
