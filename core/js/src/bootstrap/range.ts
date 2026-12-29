/**
 * --------------------------------------------------------------------------
 * Bootstrap range.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { registerPlugin } from './util/component-functions'
import type { ComponentConfig as BaseComponentConfig, ElementSelector } from './types'

type ComponentConfig = {
  /** show a value bubble above the thumb */
  bubble: boolean
  /** the text of the bubble for a value */
  formatter: ((value: number) => string) | null
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'range'
const DATA_KEY = 'bs.range'
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_CHANGED = `changed${EVENT_KEY}`
const EVENT_RESET = `reset${EVENT_KEY}`

// `input` is not in EventHandler's native-event list, so it can't be namespaced; bind it raw
const EVENT_INPUT = 'input'
const EVENT_CHANGE = 'change'

// Tabler keeps `.form-range` on the input itself (Bootstrap 5). An element
// with that class that is not an input is the wrapper of Bootstrap 6.
const SELECTOR_RANGE = '.form-range:not(input)'
const SELECTOR_INPUT = '.form-range-input'

const CLASS_NAME_BUBBLE = 'form-range-bubble'
const CLASS_NAME_TICKS = 'form-range-ticks'
const CLASS_NAME_TICK = 'form-range-tick'
const CLASS_NAME_TICK_LABEL = 'form-range-tick-label'

// The build prefixes the custom properties of the stylesheet, so the plugin
// writes the prefixed name.
const PROPERTY_FILL = '--tblr-range-fill'
const ATTRIBUTE_VALUE_TEXT = 'aria-valuetext'

const Default: ComponentConfig = {
  bubble: false,
  formatter: null,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  bubble: '(boolean|null)',
  formatter: '(function|null)',
}

/**
 * Class definition
 */

class Range extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _input: HTMLInputElement | null = null
  _form: HTMLFormElement | null = null
  _bubble: HTMLElement | null = null
  _bubbleArrow: HTMLElement | null = null
  _bubbleText: HTMLElement | null = null
  _ticks: HTMLElement | null = null
  _setsValueText = false
  _updateHandler = (): void => this._update()
  // A form sets the values back after its `reset` event, so read them a moment later
  _resetHandler = (): void => void setTimeout(() => this._element && this._update())

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    // BaseComponent bails (no `_element`) when the element can't be resolved
    if (!this._element) {
      return
    }

    this._input = SelectorEngine.findOne(SELECTOR_INPUT, this._element) as HTMLInputElement | null

    if (!this._input) {
      return
    }

    this._form = this._input.form
    // The bubble is hidden from assistive technology, so the formatted text goes to
    // `aria-valuetext`. A value the author wrote is left alone.
    this._setsValueText = typeof this._config.formatter === 'function' && !this._input.hasAttribute(ATTRIBUTE_VALUE_TEXT)

    if (this._config.bubble) {
      this._createBubble()
    }

    this._createTicks()
    this._addEventListeners()
    this._update()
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
    if (!this._input) {
      return
    }

    // `min`, `max` or the `<datalist>` may have changed, so the ticks are built again
    this._ticks?.remove()
    this._ticks = null
    this._createTicks()
    this._update()
  }

  dispose(): void {
    if (this._input) {
      EventHandler.off(this._input, EVENT_INPUT, this._updateHandler)
      EventHandler.off(this._input, EVENT_CHANGE, this._updateHandler)

      if (this._setsValueText) {
        this._input.removeAttribute(ATTRIBUTE_VALUE_TEXT)
      }
    }

    if (this._form) {
      EventHandler.off(this._form, EVENT_RESET, this._resetHandler)
    }

    this._bubble?.remove()
    this._ticks?.remove()
    this._element.style.removeProperty(PROPERTY_FILL)

    super.dispose()
  }

  // Private
  _configAfterMerge(config: BaseComponentConfig): BaseComponentConfig {
    // A bare `data-bs-bubble` attribute normalizes to `null`; treat it as enabled
    if (config.bubble === null) {
      config.bubble = true
    }

    return config
  }

  _addEventListeners(): void {
    EventHandler.on(this._input, EVENT_INPUT, this._updateHandler)
    EventHandler.on(this._input, EVENT_CHANGE, this._updateHandler)

    if (this._form) {
      EventHandler.on(this._form, EVENT_RESET, this._resetHandler)
    }
  }

  _min(): number {
    return this._input!.min === '' ? 0 : Number.parseFloat(this._input!.min)
  }

  _max(): number {
    return this._input!.max === '' ? 100 : Number.parseFloat(this._input!.max)
  }

  _value(): number {
    return Number.parseFloat(this._input!.value)
  }

  _ratio(): number {
    const span = this._max() - this._min()
    return span > 0 ? (this._value() - this._min()) / span : 0
  }

  _update(): void {
    // The fill ratio drives the track gradient and the bubble position, all in CSS
    this._element.style.setProperty(PROPERTY_FILL, `${this._ratio()}`)

    if (this._bubble) {
      // A form reset empties an `<output>` in some browsers, so its content is put back
      if (!this._bubbleText!.isConnected) {
        this._bubble.append(this._bubbleArrow!, this._bubbleText!)
      }

      this._bubbleText!.textContent = this._format(this._value())
    }

    if (this._setsValueText) {
      this._input!.setAttribute(ATTRIBUTE_VALUE_TEXT, this._format(this._value()))
    }

    EventHandler.trigger(this._input!, EVENT_CHANGED, { value: this._value() })
  }

  _format(value: number): string {
    return typeof this._config.formatter === 'function' ? this._config.formatter(value) : String(value)
  }

  _createBubble(): void {
    // Reuse the tooltip markup so we don't duplicate the pill and arrow styles
    this._bubble = document.createElement('output')
    this._bubble.className = `${CLASS_NAME_BUBBLE} tooltip bs-tooltip-top show`
    this._bubble.setAttribute('aria-hidden', 'true')

    // Match the Tooltip template's block-level markup: `.tooltip-inner` has no `display` rule,
    // so an inline `<span>` would let its padding bleed outside the bubble and clip the arrow.
    this._bubbleArrow = document.createElement('div')
    this._bubbleArrow.className = 'tooltip-arrow'
    this._bubbleText = document.createElement('div')
    this._bubbleText.className = 'tooltip-inner'
    this._bubble.append(this._bubbleArrow, this._bubbleText)

    this._input!.after(this._bubble)
  }

  _createTicks(): void {
    const datalist = this._input!.list

    if (!datalist) {
      return
    }

    const min = this._min()
    const span = this._max() - min || 1

    const points: { ratio: number; label: string }[] = []
    for (const option of SelectorEngine.find('option', datalist) as HTMLOptionElement[]) {
      const value = Number.parseFloat(option.value)

      if (!Number.isNaN(value)) {
        // Clamp to [0, 1] so out-of-range options can't produce negative `fr` tracks
        const ratio = Math.min(Math.max((value - min) / span, 0), 1)
        points.push({ ratio, label: option.label })
      }
    }

    if (points.length === 0) {
      return
    }

    points.sort((a, b) => a.ratio - b.ratio)

    this._ticks = document.createElement('div')
    this._ticks.className = CLASS_NAME_TICKS
    this._ticks.setAttribute('aria-hidden', 'true')

    // Columns are the gaps between 0, each tick, and 1, so every tick lands on a grid line
    const stops = [0, ...points.map((point) => point.ratio), 1]
    this._ticks.style.gridTemplateColumns = stops
      .slice(1)
      .map((stop, index) => `${stop - stops[index]}fr`)
      .join(' ')

    for (const [index, point] of points.entries()) {
      const tick = document.createElement('span')
      tick.className = CLASS_NAME_TICK
      tick.style.gridColumnStart = `${index + 2}`

      if (point.label) {
        const label = document.createElement('span')
        label.className = CLASS_NAME_TICK_LABEL
        label.textContent = point.label
        tick.append(label)
      }

      this._ticks.append(tick)
    }

    this._element.append(this._ticks)
  }
}

/**
 * Data API implementation
 */

// js-docs-start range-init
registerPlugin(Range, { selector: SELECTOR_RANGE, when: 'ready' })
// js-docs-end range-init

export default Range
export type { ComponentConfig as RangeConfig, ComponentConfigInput as RangeConfigInput }
