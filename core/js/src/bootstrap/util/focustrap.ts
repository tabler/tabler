/**
 * --------------------------------------------------------------------------
 * Bootstrap util/focustrap.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import EventHandler from '../dom/event-handler.js'
import SelectorEngine from '../dom/selector-engine.js'
import Config from './config'
import { isInside } from './popup'
import type { ComponentConfig, ComponentConfigType } from '../types'

const NAME = 'focustrap'
const DATA_KEY = 'bs.focustrap'
const EVENT_KEY = `.${DATA_KEY}`
const EVENT_FOCUSIN = `focusin${EVENT_KEY}`
const EVENT_KEYDOWN_TAB = `keydown.tab${EVENT_KEY}`

const TAB_KEY = 'Tab'
const TAB_NAV_FORWARD = 'forward'
const TAB_NAV_BACKWARD = 'backward'

type FocusTrapConfig = {
  autofocus: boolean
  trapElement: HTMLElement | null
}

const Default: FocusTrapConfig = {
  autofocus: true,
  trapElement: null,
}

const DefaultType: ComponentConfigType = {
  autofocus: 'boolean',
  trapElement: 'element',
}

// Dialogs can overlap, for example a dialog over an offcanvas. Only the trap on
// top moves the focus, otherwise two of them would fight over it; the one below
// takes over again when it closes.
const activeTraps: FocusTrap[] = []

class FocusTrap extends Config {
  declare _config: FocusTrapConfig & ComponentConfig
  _isActive: boolean
  _lastTabNavDirection: string | null
  _onFocusin = (event: FocusEvent): void => this._handleFocusin(event)
  _onKeydown = (event: KeyboardEvent): void => this._handleKeydown(event)

  constructor(config?: ComponentConfig) {
    super()
    this._config = this._getConfig(config) as FocusTrapConfig & ComponentConfig
    this._isActive = false
    this._lastTabNavDirection = null
  }

  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): ComponentConfigType {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  activate(): void {
    if (this._isActive) {
      return
    }

    // On top before it takes the focus, or the trap below would pull it back
    activeTraps.push(this)

    if (this._config.autofocus) {
      this._config.trapElement!.focus()
    }

    EventHandler.on(document, EVENT_FOCUSIN, this._onFocusin)
    EventHandler.on(document, EVENT_KEYDOWN_TAB, this._onKeydown)

    this._isActive = true
  }

  deactivate(): void {
    if (!this._isActive) {
      return
    }

    this._isActive = false
    activeTraps.splice(activeTraps.indexOf(this), 1)

    // Only its own handlers: a dialog below listens on `document` as well
    EventHandler.off(document, EVENT_FOCUSIN, this._onFocusin)
    EventHandler.off(document, EVENT_KEYDOWN_TAB, this._onKeydown)
  }

  // A dialog removed from the page without `dispose()` must not block the others
  _isOnTop(): boolean {
    return activeTraps.filter((trap) => trap._config.trapElement?.isConnected).pop() === this
  }

  _handleFocusin(event: FocusEvent): void {
    const { trapElement } = this._config

    if (!this._isOnTop()) {
      return
    }

    if (!trapElement || event.target === document || event.target === trapElement || isInside(trapElement, event.target as Node)) {
      return
    }

    const elements = SelectorEngine.focusableChildren(trapElement)

    if (elements.length === 0) {
      trapElement.focus()
    } else if (this._lastTabNavDirection === TAB_NAV_BACKWARD) {
      elements[elements.length - 1].focus()
    } else {
      elements[0].focus()
    }
  }

  _handleKeydown(event: KeyboardEvent): void {
    if (event.key !== TAB_KEY) {
      return
    }

    this._lastTabNavDirection = event.shiftKey ? TAB_NAV_BACKWARD : TAB_NAV_FORWARD
  }
}

export default FocusTrap
