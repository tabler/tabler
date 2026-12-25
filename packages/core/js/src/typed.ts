/**
 * --------------------------------------------------------------------------
 * Tabler typed.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'
import { prefersReducedMotion } from './util/prefers-reduced-motion'
import Manipulator from './bootstrap/dom/manipulator'

type ComponentConfig = {
  /** the texts typed in turn; without any, the element's own text is typed once */
  strings: string[]
  /** milliseconds per typed character */
  typeSpeed: number
  /** milliseconds per deleted character */
  backSpeed: number
  /** milliseconds before the first character */
  startDelay: number
  /** milliseconds a finished text stays before it is deleted */
  backDelay: number
  /** start again from the first text after the last one */
  loop: boolean
  /** delete only the part that differs from the next text */
  smartBackspace: boolean
  /** show a blinking cursor after the text */
  cursor: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'typed'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_TYPED = `typed${EVENT_KEY}`
const EVENT_COMPLETE = `complete${EVENT_KEY}`

const CLASS_NAME_OUTPUT = 'typed'
const CLASS_NAME_CARET = 'typed-caret'
const CLASS_NAME_LABEL = 'visually-hidden'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)

const Default: ComponentConfig = {
  strings: [],
  typeSpeed: 100,
  backSpeed: 50,
  startDelay: 0,
  backDelay: 1000,
  loop: false,
  smartBackspace: true,
  cursor: true,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  strings: 'array',
  typeSpeed: 'number',
  backSpeed: 'number',
  startDelay: 'number',
  backDelay: 'number',
  loop: 'boolean',
  smartBackspace: 'boolean',
  cursor: 'boolean',
}

/**
 * Helpers
 */

// Split by code point, so an emoji is typed as one character
const toChars = (text: unknown): string[] => Array.from(String(text))

const commonPrefix = (a: string[], b: string[]): number => {
  let length = 0
  while (length < a.length && a[length] === b[length]) {
    length++
  }

  return length
}

/**
 * Class definition
 *
 * Types the texts of `strings` one character at a time, deleting each before
 * the next. The element's own content stays in the page for screen readers,
 * visually hidden, and the animated text is hidden from them.
 */

class Typed extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _strings: string[][] = []
  _label: HTMLElement | null = null
  _output: HTMLElement | null = null
  _timeout = 0
  _index = 0
  _length = 0
  _deleting = false
  _running = false
  _complete = false
  _started = false
  // the element was empty, so the label holds the first text instead of its content
  _labelFilled = false
  // the first text is already in the page, so it is shown whole and deleted first
  _prefilled = false

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    const text = (this._element.textContent ?? '').trim()
    const strings = this._config.strings.length ? this._config.strings : [text]
    this._strings = strings.map(toChars)

    if (!this._strings.some((chars) => chars.length)) {
      return
    }

    this._prefilled = this._strings.length > 1 && this._config.strings[0] === text
    this._render()
    this._rewind()

    // Users who asked for less motion get the first text, whole and still.
    if (prefersReducedMotion()) {
      this._length = this._strings[0].length
      this._print()
      return
    }

    this.start()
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
  start(): void {
    if (this._running || !this._output || prefersReducedMotion()) {
      return
    }

    if (this._complete) {
      this._prefilled = false
      this._rewind()
    }

    this._running = true
    this._output.classList.toggle(CLASS_NAME_CARET, this._config.cursor)
    // `startDelay` is for the first start only; going on after stop() is immediate.
    // `backDelay` holds a whole text before it is deleted, not a deletion that stop() cut short.
    const holding = this._deleting && this._length === this._strings[this._index].length
    this._schedule((this._started ? 0 : this._config.startDelay) + (holding ? this._config.backDelay : 0))
    this._started = true
  }

  stop(): void {
    clearTimeout(this._timeout)
    this._running = false
  }

  dispose(): void {
    this.stop()

    if (this._label && this._output) {
      this._output.remove()
      this._label.replaceWith(...(this._labelFilled ? [] : this._label.childNodes))
    }

    super.dispose()
  }

  // Private
  _render(): void {
    this._label = document.createElement('span')
    this._label.className = CLASS_NAME_LABEL
    this._label.append(...this._element.childNodes)

    // An empty element would leave screen readers with nothing, as the typed text is hidden from them.
    if (!this._label.textContent?.trim()) {
      this._labelFilled = true
      this._label.textContent = this._strings[0].join('')
    }

    this._output = document.createElement('span')
    this._output.className = CLASS_NAME_OUTPUT
    this._output.setAttribute('aria-hidden', 'true')

    this._element.append(this._label, this._output)
  }

  _rewind(): void {
    this._index = 0
    this._complete = false
    this._deleting = this._prefilled
    this._length = this._prefilled ? this._strings[0].length : 0
    this._print()
  }

  _schedule(delay: number): void {
    this._timeout = window.setTimeout(() => this._tick(), delay)
  }

  _tick(): void {
    const { typeSpeed, backSpeed, backDelay, loop, smartBackspace } = this._config
    const chars = this._strings[this._index]
    const nextIndex = (this._index + 1) % this._strings.length

    if (this._deleting) {
      // The same text again has nothing in common to keep, or it would never be deleted.
      const keep = smartBackspace && nextIndex !== this._index ? commonPrefix(chars, this._strings[nextIndex]) : 0

      if (this._length > keep) {
        this._length--
        this._print()
        this._schedule(backSpeed)
        return
      }

      this._deleting = false
      this._index = nextIndex
      this._schedule(typeSpeed)
      return
    }

    if (this._length < chars.length) {
      this._length++
      this._print()
    }

    if (this._length < chars.length) {
      this._schedule(typeSpeed)
      return
    }

    EventHandler.trigger(this._element, EVENT_TYPED, { index: this._index, text: chars.join('') })

    if (!this._element) {
      // disposed by a listener of the event
      return
    }

    if (nextIndex === 0 && !loop) {
      this._running = false
      this._complete = true
      EventHandler.trigger(this._element, EVENT_COMPLETE)
      return
    }

    this._deleting = true
    this._schedule(backDelay)
  }

  _print(): void {
    if (this._output) {
      this._output.textContent = this._strings[this._index].slice(0, this._length).join('')
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start typed-init
registerPlugin(Typed, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end typed-init

export default Typed
export type { ComponentConfig as TypedConfig, ComponentConfigInput as TypedConfigInput }
