/**
 * --------------------------------------------------------------------------
 * Tabler autosize.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import { registerPlugin } from './bootstrap/util/component-functions'
import { onFormReset } from './util/form-reset'
import type { ElementSelector } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

type ComponentConfig = Record<string, never>

type ComponentConfigInput = Record<string, unknown>

/**
 * Constants
 */

const NAME = 'autosize'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_RESIZED = `resized${EVENT_KEY}`

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)

const Default: ComponentConfig = {}

const DefaultType: Record<keyof ComponentConfig, string> = {}

/**
 * Class definition
 *
 * Grows a textarea with its content and shrinks it back when text is removed.
 * The height follows `scrollHeight`, so `rows` sets the starting height and
 * `max-height` caps the growth, after which the field scrolls again.
 */

class Autosize extends BaseComponent {
  declare _element: HTMLTextAreaElement
  declare _config: ComponentConfig
  _observer: ResizeObserver | null = null
  _inlineStyle = ''
  _width = 0
  _offFormReset: (() => void) | null = null
  _onInput = (): void => this.update()

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    this._inlineStyle = this._element.getAttribute('style') ?? ''
    this._element.style.resize = 'none'
    this._element.style.overflowY = 'hidden'

    // `input` is not in EventHandler's list of native events, so it is bound
    // directly.
    this._element.addEventListener('input', this._onInput)

    this._offFormReset = onFormReset(
      (form) => form === this._element.form,
      () => this.update(),
    )

    // Text wraps differently when the field changes width (a resized window,
    // a collapsing sidebar), so the height is measured again then.
    if (typeof ResizeObserver !== 'undefined') {
      this._observer = new ResizeObserver(([entry]) => {
        const width = entry?.contentRect.width ?? this._element.offsetWidth
        if (width !== this._width) {
          this._width = width
          this.update()
        }
      })
      this._observer.observe(this._element)
    }

    this.update()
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
    const element = this._element
    if (!element.isConnected || element.getClientRects().length === 0) {
      return
    }

    // Collapsing the field to measure it can move the page and any
    // scrolled ancestor; their scroll positions are put back afterwards.
    const scrolled = this._scrolledAncestors()
    const style = getComputedStyle(element)
    // scrollHeight is the padding box: a border-box field adds its borders, a
    // content-box field drops its padding.
    const extra = style.boxSizing === 'border-box' ? Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth) : -(Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom))
    const before = element.style.height

    // Measured without a scrollbar: one left over from the previous size
    // would wrap the text and add a phantom line.
    element.style.overflowY = 'hidden'
    element.style.height = 'auto'
    const target = element.scrollHeight + extra
    const height = `${target}px`
    element.style.height = height

    // Past max-height the content no longer fits, so let the field scroll. A
    // pixel limit is known without another layout; anything else is measured.
    const { maxHeight } = style
    const overflows = maxHeight.endsWith('px') ? target > Number.parseFloat(maxHeight) : maxHeight !== 'none' && element.scrollHeight > element.clientHeight
    element.style.overflowY = overflows ? 'auto' : 'hidden'
    for (const [ancestor, scrollTop] of scrolled) {
      if (ancestor.scrollTop !== scrollTop) {
        ancestor.scrollTop = scrollTop
      }
    }

    if (height !== before) {
      EventHandler.trigger(element, EVENT_RESIZED)
    }
  }

  // Private
  _scrolledAncestors(): Array<[Element, number]> {
    const scrolled: Array<[Element, number]> = []
    let node: Element | null = this._element.parentElement
    while (node) {
      if (node.scrollTop > 0) {
        scrolled.push([node, node.scrollTop])
      }

      node = node.parentElement
    }

    scrolled.push([document.documentElement, document.documentElement.scrollTop])
    return scrolled
  }

  dispose(): void {
    this._element.removeEventListener('input', this._onInput)
    this._offFormReset?.()
    this._observer?.disconnect()
    if (this._inlineStyle) {
      this._element.setAttribute('style', this._inlineStyle)
    } else {
      this._element.removeAttribute('style')
    }

    super.dispose()
  }
}

/**
 * Data API implementation
 */

// js-docs-start autosize-init
registerPlugin(Autosize, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end autosize-init

export default Autosize
