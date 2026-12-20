/**
 * --------------------------------------------------------------------------
 * Tabler password-toggle.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

type ComponentConfig = {
  /** selector of the password fields; without it the button uses the field in its own input group */
  target: string | null
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'password'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const EVENT_CHANGE = `change${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

const CLASS_NAME_VISIBLE = 'password-visible'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
const SELECTOR_GROUP = '.input-group'
const SELECTOR_PASSWORD = 'input[type="password"]'
const SELECTOR_TEXT = 'input[type="text"]'

const Default: ComponentConfig = {
  target: null,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  target: '(string|null)',
}

/**
 * Class definition
 *
 * A button that shows and hides the password typed in a field, or in several
 * fields at once. Every word and icon lives in the markup: CSS picks between
 * `.password-toggle-show` and `.password-toggle-hide` by the state class.
 */

class PasswordToggle extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  // The field of the button's own input group. Kept, because once it is shown
  // its type no longer tells it apart from any other text field.
  _groupField: HTMLInputElement | null = null
  // The forms listened to while the password is visible
  _forms: HTMLFormElement[] = []
  _onSubmit = (): void => this.hide()

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    const group = this._element.closest(SELECTOR_GROUP)
    if (!this._config.target && group) {
      this._groupField = (SelectorEngine.findOne(SELECTOR_PASSWORD, group) ?? SelectorEngine.findOne(SELECTOR_TEXT, group)) as HTMLInputElement | null
    }

    // The markup may start with the password shown
    const fields = this._getFields()
    this._render(fields.length > 0 && fields.every((field) => field.type !== 'password'))
  }

  // Getters
  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<keyof ComponentConfig, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  get isVisible(): boolean {
    return this._element.classList.contains(CLASS_NAME_VISIBLE)
  }

  // Public
  toggle(): void {
    if (this.isVisible) {
      this.hide()
    } else {
      this.show()
    }
  }

  show(): void {
    this._setVisible(true)
  }

  hide(): void {
    this._setVisible(false)
  }

  dispose(): void {
    this._stopListening()
    super.dispose()
  }

  // Private
  _getFields(): HTMLInputElement[] {
    const { target } = this._config
    if (target) {
      return SelectorEngine.find(target).filter((field): field is HTMLInputElement => field instanceof HTMLInputElement)
    }

    return this._groupField ? [this._groupField] : []
  }

  _setVisible(visible: boolean): void {
    const fields = this._getFields()
    if (fields.length === 0) {
      return
    }

    for (const field of fields) {
      if (visible) {
        this._protect(field)
      }

      field.type = visible ? 'text' : 'password'
    }

    const changed = visible !== this.isVisible
    this._render(visible, fields)

    if (changed) {
      // The password itself is never part of the payload.
      EventHandler.trigger(this._element, EVENT_CHANGE, { visible })
    }
  }

  // A text field is open to what a browser never does to a password field:
  // a spell checker may send it to a server, a phone may capitalize it.
  _protect(field: HTMLInputElement): void {
    for (const [name, value] of [
      ['spellcheck', 'false'],
      ['autocapitalize', 'off'],
    ] as const) {
      if (!field.hasAttribute(name)) {
        field.setAttribute(name, value)
      }
    }
  }

  _render(visible: boolean, fields: HTMLInputElement[] = this._getFields()): void {
    this._element.classList.toggle(CLASS_NAME_VISIBLE, visible)

    // With a fixed name the state is in `aria-pressed`. A button named by its
    // own text already says it, as the text changes: both would contradict.
    if (this._element.hasAttribute('aria-label') || this._element.hasAttribute('aria-labelledby')) {
      this._element.setAttribute('aria-pressed', String(visible))
    }

    this._stopListening()
    if (visible) {
      this._listen(fields)
    }
  }

  // A field sent as text can end up in the browser's autofill history, so the
  // password is hidden again before the form goes out.
  _listen(fields: HTMLInputElement[]): void {
    this._forms = [...new Set(fields.map((field) => field.form).filter((form): form is HTMLFormElement => form !== null))]
    for (const form of this._forms) {
      form.addEventListener('submit', this._onSubmit, true)
    }
  }

  _stopListening(): void {
    for (const form of this._forms) {
      form.removeEventListener('submit', this._onSubmit, true)
    }

    this._forms = []
  }
}

/**
 * Data API implementation
 */

// js-docs-start password-toggle-init
registerPlugin(PasswordToggle, {
  selector: SELECTOR_DATA_TOGGLE,
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      // A `<button>` without a type would submit the form
      preventDefault: 'always',
      action: ({ trigger }) => PasswordToggle.getOrCreateInstance(trigger).toggle(),
    },
  ],
})
// js-docs-end password-toggle-init

export default PasswordToggle
export type { ComponentConfig as PasswordToggleConfig, ComponentConfigInput as PasswordToggleConfigInput }
