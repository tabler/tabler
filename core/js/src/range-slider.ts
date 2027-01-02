/**
 * --------------------------------------------------------------------------
 * Tabler range-slider.ts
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
  /** a tooltip with the value above each handle: `true` while dragging or focused, `'always'` all the time */
  tooltip: boolean | string
  /** distance between two ticks, in values; the input's `<datalist>` is used when this is `null` */
  ticks: number | null
  /** print the value under each tick */
  tickLabels: boolean
  /** selector of an element that shows the current value as text */
  output: string | null
  prefix: string
  suffix: string
  /** goes between the values of a range in the output */
  separator: string
  /** replaces `prefix` + value + `suffix` in the tooltips, ticks, output and `aria-valuetext` */
  format: ((value: number) => string) | null
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'rangeSlider'
const DATA_NAME = 'range-slider'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_UPDATE = `update${EVENT_KEY}`

const CLASS_NAME_RANGE_SLIDER = 'range-slider'
const CLASS_NAME_TOOLTIP = 'range-slider-tooltip'
const CLASS_NAME_TICKS = 'range-slider-ticks'
const CLASS_NAME_TICK = 'range-slider-tick'
const CLASS_NAME_SHOW = 'show'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', DATA_NAME)
const SELECTOR_INPUT = ':scope > input[type="range"]'

const CSS_VAR_FROM = '--tblr-range-slider-from'
const CSS_VAR_TO = '--tblr-range-slider-to'
const CSS_VAR_POSITION = '--tblr-range-slider-position'
const CSS_VAR_THUMB_WIDTH = '--tblr-range-thumb-width'

const Default: ComponentConfig = {
  tooltip: false,
  ticks: null,
  tickLabels: true,
  output: null,
  prefix: '',
  suffix: '',
  separator: ' – ',
  format: null,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  tooltip: '(boolean|string)',
  ticks: '(number|null)',
  tickLabels: 'boolean',
  output: '(string|null)',
  prefix: 'string',
  suffix: 'string',
  separator: 'string',
  format: '(function|null)',
}

/**
 * Class definition
 *
 * Fills the track of a native `<input type="range">` up to its handle, or
 * between two (or more) inputs stacked on one track. The inputs stay the
 * source of truth: they are submitted with the form and keep the keyboard
 * and screen reader support of the browser. The plugin only keeps the handles
 * from crossing, paints the fill and renders the optional tooltips, ticks and
 * value output.
 */

class RangeSlider extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _wrapper: HTMLElement | null = null
  // Set when the plugin wrapped a bare input, so dispose can unwrap it
  _renderedWrapper = false
  _inputs: HTMLInputElement[] = []
  _tooltips: HTMLElement[] = []
  _ticks: HTMLElement | null = null
  // The input a press on the bare track moves, until the pointer is released
  _dragged: HTMLInputElement | null = null

  _onInput = (event: Event): void => this._handleInput(event.currentTarget as HTMLInputElement)
  _onPointerDown = (event: Event): void => this._handlePointerDown(event as PointerEvent)
  _onPointerMove = (event: Event): void => this._handlePointerMove(event as PointerEvent)
  _onPointerUp = (event: Event): void => this._handlePointerUp(event as PointerEvent)

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    if (this._element instanceof HTMLInputElement) {
      this._renderWrapper(this._element)
    } else {
      this._wrapper = this._element
      this._wrapper.classList.add(CLASS_NAME_RANGE_SLIDER)
    }

    this._inputs = SelectorEngine.find(SELECTOR_INPUT, this._wrapper!) as HTMLInputElement[]
    if (this._inputs.length === 0) {
      return
    }

    this._renderTooltips()
    this._renderTicks()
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
  getValue(): number | number[] {
    const values = this._values()
    return values.length === 1 ? values[0] : values
  }

  setValue(value: number | number[]): void {
    const values = Array.isArray(value) ? value : [value]

    // Upper handles first when moving up, lower first when moving down, so a
    // handle is never stopped by a neighbour that is about to move as well.
    const order = this._inputs.map((_, index) => index)
    if (values.length > 1 && values[0] > this._values()[0]) {
      order.reverse()
    }

    for (const index of order) {
      const next = values[index]
      if (next !== undefined && Number.isFinite(next)) {
        this._inputs[index].value = String(this._clamp(index, next))
      }
    }

    this._update()
    this._triggerUpdate()
  }

  dispose(): void {
    for (const input of this._inputs) {
      input.removeEventListener('input', this._onInput)
      input.style.removeProperty('z-index')
      if (this._hasCustomFormat()) {
        input.removeAttribute('aria-valuetext')
      }
    }

    if (this._wrapper) {
      this._wrapper.removeEventListener('pointerdown', this._onPointerDown)
      this._wrapper.style.removeProperty(CSS_VAR_FROM)
      this._wrapper.style.removeProperty(CSS_VAR_TO)
    }

    this._stopDrag()

    for (const tooltip of this._tooltips) {
      tooltip.remove()
    }

    this._ticks?.remove()

    if (this._renderedWrapper && this._wrapper) {
      this._wrapper.replaceWith(this._element)
    }

    super.dispose()
  }

  // Private
  _renderWrapper(input: HTMLInputElement): void {
    const wrapper = document.createElement('div')
    wrapper.className = CLASS_NAME_RANGE_SLIDER
    input.replaceWith(wrapper)
    wrapper.append(input)

    this._wrapper = wrapper
    this._renderedWrapper = true
  }

  _renderTooltips(): void {
    if (!this._config.tooltip) {
      return
    }

    for (const input of this._inputs) {
      const tooltip = document.createElement('span')
      tooltip.className = CLASS_NAME_TOOLTIP
      tooltip.setAttribute('aria-hidden', 'true')
      if (this._config.tooltip === 'always') {
        tooltip.classList.add(CLASS_NAME_SHOW)
      }

      input.after(tooltip)
      this._tooltips.push(tooltip)
    }
  }

  // Ticks come from `ticks` (one every N values) or from the `<datalist>`
  // the first input points to with `list`.
  _renderTicks(): void {
    const input = this._inputs[0]
    const { min, max } = this._bounds()
    const ticks: { value: number; label: string }[] = []

    if (this._config.ticks !== null && this._config.ticks > 0) {
      const precision = this._precision(this._config.ticks)
      for (let value = min; value <= max + 1e-9; value += this._config.ticks) {
        const rounded = Number(value.toFixed(precision))
        ticks.push({ value: rounded, label: this._formatValue(rounded) })
      }
    } else if (input.list) {
      for (const option of Array.from(input.list.options)) {
        const value = Number.parseFloat(option.value)
        if (Number.isFinite(value) && value >= min && value <= max) {
          ticks.push({ value, label: option.label && option.label !== option.value ? option.label : this._formatValue(value) })
        }
      }
    }

    if (ticks.length === 0) {
      return
    }

    const container = document.createElement('div')
    container.className = CLASS_NAME_TICKS
    container.setAttribute('aria-hidden', 'true')

    for (const tick of ticks) {
      const element = document.createElement('span')
      element.className = CLASS_NAME_TICK
      element.style.setProperty(CSS_VAR_POSITION, String(this._fraction(tick.value)))
      if (this._config.tickLabels) {
        element.textContent = tick.label
      }

      container.append(element)
    }

    this._wrapper!.append(container)
    this._ticks = container
  }

  _addEventListeners(): void {
    for (const input of this._inputs) {
      input.addEventListener('input', this._onInput)
    }

    // A single input handles a press on its track itself; stacked inputs let
    // only their handles take the pointer, so the plugin moves the nearest one.
    if (this._inputs.length > 1) {
      this._wrapper!.addEventListener('pointerdown', this._onPointerDown)
    }
  }

  _handleInput(input: HTMLInputElement): void {
    const index = this._inputs.indexOf(input)
    const value = Number.parseFloat(input.value)
    const clamped = this._clamp(index, value)

    if (clamped !== value) {
      input.value = String(clamped)
    }

    this._raise(input)
    this._update()
    this._triggerUpdate()
  }

  _handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 || event.target !== this._wrapper || this._inputs.some((input) => input.disabled)) {
      return
    }

    const rect = this._inputs[0].getBoundingClientRect()
    if (event.clientY < rect.top || event.clientY > rect.bottom) {
      return
    }

    const value = this._valueAt(event.clientX)
    const input = this._nearest(value)

    event.preventDefault()
    input.focus()
    this._dragged = input
    this._moveTo(input, value)

    this._wrapper!.setPointerCapture?.(event.pointerId)
    this._wrapper!.addEventListener('pointermove', this._onPointerMove)
    this._wrapper!.addEventListener('pointerup', this._onPointerUp)
    this._wrapper!.addEventListener('pointercancel', this._onPointerUp)
  }

  _handlePointerMove(event: PointerEvent): void {
    if (this._dragged) {
      this._moveTo(this._dragged, this._valueAt(event.clientX))
    }
  }

  _handlePointerUp(event: PointerEvent): void {
    const input = this._dragged
    this._wrapper?.releasePointerCapture?.(event.pointerId)
    this._stopDrag()

    input?.dispatchEvent(new Event('change', { bubbles: true }))
  }

  _stopDrag(): void {
    this._dragged = null
    this._wrapper?.removeEventListener('pointermove', this._onPointerMove)
    this._wrapper?.removeEventListener('pointerup', this._onPointerUp)
    this._wrapper?.removeEventListener('pointercancel', this._onPointerUp)
  }

  // Sets the value the way a drag would: the input fires `input`, and the
  // plugin's own listener clamps it and repaints.
  _moveTo(input: HTMLInputElement, value: number): void {
    const before = input.value
    input.value = String(value)
    if (input.value !== before) {
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }

  // The value under a pointer, rounded to the step. The handle's centre
  // travels half a handle in from each end of the track.
  _valueAt(clientX: number): number {
    const input = this._inputs[0]
    const rect = input.getBoundingClientRect()
    const thumb = this._thumbWidth(input)
    let fraction = (clientX - rect.left - thumb / 2) / Math.max(1, rect.width - thumb)
    fraction = Math.min(1, Math.max(0, fraction))

    if (getComputedStyle(input).direction === 'rtl') {
      fraction = 1 - fraction
    }

    const { min, max } = this._bounds()
    const step = this._step(input)
    const value = min + fraction * (max - min)
    const stepped = step === null ? value : min + Math.round((value - min) / step) * step
    return Number(Math.min(max, Math.max(min, stepped)).toFixed(step === null ? 6 : this._precision(step)))
  }

  // The handle closest to a value; on a tie the upper one when the value is
  // above both, so two handles at the same spot can still be pulled apart.
  _nearest(value: number): HTMLInputElement {
    const values = this._values()
    let best = 0

    for (const [index, current] of values.entries()) {
      const distance = Math.abs(current - value)
      const bestDistance = Math.abs(values[best] - value)
      if (distance < bestDistance || (distance === bestDistance && value > current)) {
        best = index
      }
    }

    return this._inputs[best]
  }

  // The handle moved last is drawn on top, so it can be moved back off a
  // neighbour it was pushed against.
  _raise(input: HTMLInputElement): void {
    if (this._inputs.length < 2) {
      return
    }

    for (const other of this._inputs) {
      if (other === input) {
        other.style.zIndex = '1'
      } else {
        other.style.removeProperty('z-index')
      }
    }
  }

  _update(): void {
    const values = this._values()
    const wrapper = this._wrapper!

    wrapper.style.setProperty(CSS_VAR_TO, String(this._fraction(values[values.length - 1])))
    if (values.length > 1) {
      wrapper.style.setProperty(CSS_VAR_FROM, String(this._fraction(values[0])))
    }

    for (const [index, input] of this._inputs.entries()) {
      const text = this._formatValue(values[index])
      const tooltip = this._tooltips[index]

      if (tooltip) {
        tooltip.textContent = text
        tooltip.style.setProperty(CSS_VAR_POSITION, String(this._fraction(values[index])))
      }

      if (this._hasCustomFormat()) {
        input.setAttribute('aria-valuetext', text)
      }
    }

    if (this._config.output) {
      const output = SelectorEngine.findOne(this._config.output)
      if (output) {
        output.textContent = values.map((value) => this._formatValue(value)).join(this._config.separator)
      }
    }
  }

  _triggerUpdate(): void {
    EventHandler.trigger(this._element, EVENT_UPDATE, { value: this.getValue() })
  }

  _values(): number[] {
    return this._inputs.map((input) => Number.parseFloat(input.value))
  }

  // A handle stays between its neighbours.
  _clamp(index: number, value: number): number {
    const lower = this._inputs[index - 1]
    const upper = this._inputs[index + 1]
    let result = value

    if (lower) {
      result = Math.max(result, Number.parseFloat(lower.value))
    }

    if (upper) {
      result = Math.min(result, Number.parseFloat(upper.value))
    }

    return result
  }

  _bounds(): { min: number; max: number } {
    const input = this._inputs[0]
    const min = Number.parseFloat(input.min)
    const max = Number.parseFloat(input.max)
    return {
      min: Number.isFinite(min) ? min : 0,
      max: Number.isFinite(max) ? max : 100,
    }
  }

  _step(input: HTMLInputElement): number | null {
    if (input.step === 'any') {
      return null
    }

    const step = Number.parseFloat(input.step)
    return Number.isFinite(step) && step > 0 ? step : 1
  }

  _precision(value: number): number {
    const decimals = String(value).split('.')[1]
    return decimals ? decimals.length : 0
  }

  _fraction(value: number): number {
    const { min, max } = this._bounds()
    if (max <= min) {
      return 0
    }

    return Math.min(1, Math.max(0, (value - min) / (max - min)))
  }

  _thumbWidth(input: HTMLInputElement): number {
    const raw = getComputedStyle(input).getPropertyValue(CSS_VAR_THUMB_WIDTH).trim()
    const value = Number.parseFloat(raw)
    if (!Number.isFinite(value)) {
      return 0
    }

    if (raw.endsWith('rem')) {
      return value * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    }

    if (raw.endsWith('em')) {
      return value * Number.parseFloat(getComputedStyle(input).fontSize)
    }

    return value
  }

  _hasCustomFormat(): boolean {
    return Boolean(this._config.format || this._config.prefix || this._config.suffix)
  }

  _formatValue(value: number): string {
    if (this._config.format) {
      return this._config.format(value)
    }

    return `${this._config.prefix}${value}${this._config.suffix}`
  }
}

/**
 * Data API implementation
 */

// js-docs-start range-slider-init
registerPlugin(RangeSlider, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end range-slider-init

export default RangeSlider
