/**
 * --------------------------------------------------------------------------
 * Tabler char-count.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import { getElement } from './bootstrap/util/index'
import type { ElementSelector } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

type CharCountField = HTMLInputElement | HTMLTextAreaElement

type CharCountMessages = {
  remaining: string
  over: string
}

type ComponentConfig = {
  /** selector of the field; without it the counter uses the field of its label, then one in its own parent */
  input: string | HTMLElement | null
  /** a limit that can be exceeded; without it the limit is the field's `maxlength` */
  max: number | null
  /** text of the counter, with `{count}`, `{max}` and `{remaining}` */
  format: string
  /** the part of the limit that has to be left before screen readers hear the count */
  threshold: number
  /** what screen readers hear, with `{count}`, `{max}`, `{remaining}` and `{over}` */
  messages: CharCountMessages
}

type ComponentConfigInput = Partial<Omit<ComponentConfig, 'messages'>> & { messages?: Partial<CharCountMessages> } & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'char-count'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_CHANGE = `change${EVENT_KEY}`

const CLASS_NAME_OVER = 'char-count-over'
const CLASS_NAME_HIDDEN = 'visually-hidden'

const ANNOUNCE_DELAY = 1000

const SELECTOR_DATA_CHAR_COUNT = Manipulator.dataSelector(NAME)
// The fields `maxlength` works on
const SELECTOR_FIELD = ['textarea', 'input:not([type])', ...['text', 'search', 'url', 'tel', 'email', 'password'].map((type) => `input[type="${type}"]`)].join(',')

const Default: ComponentConfig = {
  input: null,
  max: null,
  format: '{count}/{max}',
  threshold: 0.1,
  messages: {
    remaining: 'Characters left: {remaining}',
    over: 'Characters over the limit: {over}',
  },
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  input: '(string|element|null)',
  max: '(number|null)',
  format: 'string',
  threshold: 'number',
  messages: 'object',
}

const fill = (template: string, values: Record<string, number>): string => template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))

/**
 * Class definition
 *
 * Shows how many characters a field holds, next to its limit. The counter only
 * informs: `maxlength` is enforced by the browser, and a limit set with `max`
 * is for the application to validate.
 */

class CharCount extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _field: CharCountField | null = null
  _form: HTMLFormElement | null = null
  _live: HTMLElement | null = null
  _count: number | null = null
  _max: number | null = null
  _ariaHidden: string | null = null
  _announceTimer: ReturnType<typeof setTimeout> | undefined = undefined
  _resetTimer: ReturnType<typeof setTimeout> | undefined = undefined
  _onInput = (): void => this._handleInput()
  _onReset = (): void => this._handleReset()

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    this._field = this._getField()
    if (!this._field) {
      return
    }

    this._form = this._field.form
    this._setUpAria()

    this._field.addEventListener('input', this._onInput)
    this._form?.addEventListener('reset', this._onReset)
    this._refresh()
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

  // Public
  update(): void {
    if (!this._field || !this._refresh()) {
      return
    }

    // What was about to be announced, or was announced last, is out of date.
    this._silence()

    EventHandler.trigger(this._element, EVENT_CHANGE, { count: this._count, max: this._max, remaining: this._remaining() })
  }

  dispose(): void {
    clearTimeout(this._announceTimer)
    clearTimeout(this._resetTimer)
    this._field?.removeEventListener('input', this._onInput)
    this._form?.removeEventListener('reset', this._onReset)

    if (this._live) {
      this._live.remove()
      this._element.classList.remove(CLASS_NAME_OVER)

      if (this._ariaHidden === null) {
        this._element.removeAttribute('aria-hidden')
      } else {
        this._element.setAttribute('aria-hidden', this._ariaHidden)
      }
    }

    super.dispose()
  }

  // Private
  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    // A partial `messages` overrides only the keys it names.
    return { ...config, messages: { ...Default.messages, ...config.messages } }
  }

  _getField(): CharCountField | null {
    const { input } = this._config
    if (input) {
      return getElement(input) as CharCountField | null
    }

    const control = this._element.closest('label')?.control
    if (control?.matches(SELECTOR_FIELD)) {
      return control as CharCountField
    }

    // The nearest field before the counter wins, then the first one after it.
    const parent = this._element.parentElement
    const fields = parent ? (SelectorEngine.find(SELECTOR_FIELD, parent) as CharCountField[]) : []
    const preceding = fields.filter((field) => Boolean(field.compareDocumentPosition(this._element) & Node.DOCUMENT_POSITION_FOLLOWING))
    return preceding[preceding.length - 1] ?? fields[0] ?? null
  }

  _getMax(): number | null {
    if (this._config.max !== null) {
      return this._config.max
    }

    // Read on every update, so a changed `maxlength` is picked up. It is -1 when the field has none.
    const maxLength = this._field?.maxLength ?? -1
    return maxLength >= 0 ? maxLength : null
  }

  _remaining(): number | null {
    return this._max === null ? null : this._max - this._count!
  }

  // The visible counter is hidden from screen readers: inside a label it would
  // become a part of the field's name, and as a live region it would be read
  // after every key. For the same reason the live region goes outside the label.
  _setUpAria(): void {
    this._ariaHidden = this._element.getAttribute('aria-hidden')
    this._element.setAttribute('aria-hidden', 'true')

    this._live = document.createElement('span')
    this._live.className = CLASS_NAME_HIDDEN
    this._live.setAttribute('aria-live', 'polite')
    ;(this._element.closest('label') ?? this._element).after(this._live)
  }

  // Returns whether the count or the limit changed
  _refresh(): boolean {
    const count = this._field!.value.length
    const max = this._getMax()
    if (count === this._count && max === this._max) {
      return false
    }

    this._count = count
    this._max = max

    const text = max === null ? String(count) : fill(this._config.format, { count, max, remaining: max - count })
    if (this._element.textContent !== text) {
      this._element.textContent = text
    }

    this._element.classList.toggle(CLASS_NAME_OVER, max !== null && count > max)
    return true
  }

  _handleInput(): void {
    this.update()

    // A `change` listener may have disposed the counter.
    if (!this._element) {
      return
    }

    clearTimeout(this._announceTimer)
    this._announceTimer = setTimeout(() => this._announce(), ANNOUNCE_DELAY)
  }

  // The event fires before the fields get their initial values back.
  _handleReset(): void {
    clearTimeout(this._resetTimer)
    this._resetTimer = setTimeout(() => this.update())
  }

  _silence(): void {
    clearTimeout(this._announceTimer)
    this._live!.textContent = ''
  }

  _announce(): void {
    const { messages, threshold } = this._config
    const remaining = this._remaining()
    if (remaining === null || remaining > this._max! * threshold) {
      return
    }

    const values = { count: this._count!, max: this._max!, remaining, over: -remaining }
    this._live!.textContent = fill(remaining < 0 ? messages.over : messages.remaining, values)
  }
}

/**
 * Data API implementation
 */

// js-docs-start char-count-init
registerPlugin(CharCount, { selector: SELECTOR_DATA_CHAR_COUNT })
// js-docs-end char-count-init

export default CharCount
export type { ComponentConfig as CharCountConfig, ComponentConfigInput as CharCountConfigInput }
