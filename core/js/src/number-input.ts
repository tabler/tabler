/**
 * --------------------------------------------------------------------------
 * Tabler number-input.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import { isDisabled } from './bootstrap/util/index'
import { onFormReset } from './util/form-reset'
import type { ElementSelector } from './bootstrap/types'

type NumberInputAction = 'increment' | 'decrement'

type ComponentConfig = {
  /** lower bound; `null` reads the input's `min` attribute, no bound when that is missing too */
  min: number | null
  /** upper bound; `null` reads the input's `max` attribute, no bound when that is missing too */
  max: number | null
  /** amount added or removed per step; `null` reads the input's `step` attribute, or 1 */
  step: number | null
  /** keep stepping while a button is held down */
  repeat: boolean
  /** milliseconds a button has to be held before it starts repeating */
  repeatDelay: number
  /** milliseconds between two repeated steps */
  repeatInterval: number
  /** accessible names of the buttons the plugin renders around a bare input */
  decrementLabel: string
  incrementLabel: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'numberInput'
// the attribute spelling: `data-bs-toggle="number-input"`, `data-bs-number-input-action`
const DATA_NAME = 'number-input'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_CHANGE = `change${EVENT_KEY}`

const CLASS_NAME_NUMBER_INPUT = 'number-input'
const CLASS_NAME_BUTTON = 'btn btn-icon'

const SELECTOR_DATA_TOGGLE = `[data-bs-toggle="${DATA_NAME}"], [data-tblr-toggle="${DATA_NAME}"]`
const SELECTOR_INPUT = 'input'
const SELECTOR_ACTION = `[data-bs-${DATA_NAME}-action], [data-tblr-${DATA_NAME}-action]`

const ATTRIBUTES_ACTION = [`data-bs-${DATA_NAME}-action`, `data-tblr-${DATA_NAME}-action`]
const ATTRIBUTE_ACTION = ATTRIBUTES_ACTION[0]

// `.form-control-sm` on a bare input becomes `.number-input-sm` on the rendered box
const SIZES = ['sm', 'lg']

const KEY_UP = 'ArrowUp'
const KEY_DOWN = 'ArrowDown'
const KEY_HOME = 'Home'
const KEY_END = 'End'

// A held button stops repeating on any of these, so a drag off the button or
// a cancelled touch never leaves the timer running.
const POINTER_END_EVENTS = ['pointerup', 'pointercancel', 'pointerleave']
const POINTER_ABORT_EVENTS = new Set(['pointercancel', 'pointerleave'])

const Default: ComponentConfig = {
  min: null,
  max: null,
  step: null,
  repeat: true,
  repeatDelay: 400,
  repeatInterval: 80,
  decrementLabel: 'Decrease',
  incrementLabel: 'Increase',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  min: '(number|null)',
  max: '(number|null)',
  step: '(number|null)',
  repeat: 'boolean',
  repeatDelay: 'number',
  repeatInterval: 'number',
  decrementLabel: 'string',
  incrementLabel: 'string',
}

// Counted from the exponent as well: 0.0000001 is written as `1e-7`
const decimalsOf = (value: number): number => {
  const [mantissa, exponent = '0'] = String(value).split('e')
  return Math.min(100, Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent)))
}

/**
 * Class definition
 *
 * A number field with a decrement and an increment button. The `<input>` stays
 * the single source of truth: the buttons, the arrow keys and the public API
 * all write to it, clamp to `min` / `max` and round to the precision of
 * `step`, so a form sees nothing but an ordinary field.
 *
 * Initialised on a bare `<input>`, the plugin wraps it in `.number-input` and
 * renders the two buttons itself; initialised on a `.number-input` wrapper, it
 * uses the buttons found in the markup.
 */

class NumberInput extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _input: HTMLInputElement | null = null
  _buttons: HTMLElement[] = []
  // The box rendered around a bare input, removed again on dispose
  _wrapper: HTMLElement | null = null
  _min = Number.NEGATIVE_INFINITY
  _max = Number.POSITIVE_INFINITY
  _step = 1
  _precision = 0
  // `step="any"` allows every number, so nothing is rounded
  _rounds = true
  // Characters the field accepts: digits and separators, plus a minus sign
  // only when the bounds call for it.
  _disallowed = /[^0-9.,]/g
  // Set once the user puts a separator into a whole-number field, see `_readTyped()`
  _hasTypedSeparator = false
  _holdTimer: ReturnType<typeof setTimeout> | null = null
  _repeatTimer: ReturnType<typeof setInterval> | null = null
  // Set once a held button has stepped on its own, so the `click` that ends
  // the hold does not add one more step.
  _held = false
  // Set when the field had no `inputmode` of its own
  _ownsInputMode = false
  // The last value the field held, restored after an edit that is not a number
  _lastValue = ''
  _offFormReset: (() => void) | null = null
  _attributeObserver: MutationObserver | null = null

  _onClick = (event: Event): void => this._handleClick(event)
  _onPointerDown = (event: Event): void => this._handlePointerDown(event)
  _onPointerEnd = (event: Event): void => this._handlePointerEnd(event)
  _onKeyDown = (event: Event): void => this._handleKeyDown(event as KeyboardEvent)
  _onBeforeInput = (event: Event): void => this._handleBeforeInput(event as InputEvent)
  _onInputChange = (): void => this._handleInputChange()

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    const input = this._element instanceof HTMLInputElement ? this._element : (SelectorEngine.findOne(SELECTOR_INPUT, this._element) as HTMLInputElement | null)
    if (!input) {
      return
    }

    this._input = input

    if (this._element === input) {
      this._renderWrapper()
    } else {
      this._buttons = SelectorEngine.find(SELECTOR_ACTION, this._element)
    }

    this._resolveBounds()
    this._setUpInput()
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
  getValue(): number | null {
    return this._readTyped()
  }

  setValue(value: number | string): void {
    const parsed = this._parse(String(value))
    if (parsed === null || !this._input) {
      return
    }

    this._commit(parsed)
  }

  increment(): void {
    this._stepBy(1)
  }

  decrement(): void {
    this._stepBy(-1)
  }

  dispose(): void {
    this._stopRepeat()
    this._offFormReset?.()
    this._attributeObserver?.disconnect()

    if (this._input) {
      this._input.removeEventListener('keydown', this._onKeyDown)
      this._input.removeEventListener('beforeinput', this._onBeforeInput)
      this._input.removeEventListener('change', this._onInputChange)
      this._input.removeEventListener('blur', this._onInputChange)
    }

    for (const button of this._buttons) {
      button.removeEventListener('click', this._onClick)
      button.removeEventListener('pointerdown', this._onPointerDown)
      for (const type of POINTER_END_EVENTS) {
        button.removeEventListener(type, this._onPointerEnd)
      }
    }

    if (this._wrapper && this._input) {
      this._wrapper.replaceWith(this._input)
    }

    super.dispose()
  }

  // Private
  // Puts a bare input into a `.number-input` box with a button on each side. The
  // buttons are empty: the stylesheet paints their icons.
  _renderWrapper(): void {
    const input = this._input!

    // Already there in HTML that was saved while the plugin was running
    const saved = input.parentElement
    const buttons = saved?.matches(`.${CLASS_NAME_NUMBER_INPUT}`) ? SelectorEngine.children(saved, SELECTOR_ACTION) : []
    if (buttons.length > 0) {
      this._wrapper = saved
      this._buttons = buttons
      return
    }

    const wrapper = document.createElement('div')
    wrapper.className = CLASS_NAME_NUMBER_INPUT

    for (const size of SIZES) {
      if (input.classList.contains(`form-control-${size}`)) {
        wrapper.classList.add(`${CLASS_NAME_NUMBER_INPUT}-${size}`)
      }
    }

    const button = (action: NumberInputAction, label: string): HTMLButtonElement => {
      const element = document.createElement('button')
      element.type = 'button'
      element.className = CLASS_NAME_BUTTON
      element.setAttribute(ATTRIBUTE_ACTION, action)
      element.setAttribute('aria-label', label)
      return element
    }

    const decrement = button('decrement', this._config.decrementLabel)
    const increment = button('increment', this._config.incrementLabel)

    input.replaceWith(wrapper)
    wrapper.append(decrement, input, increment)

    this._wrapper = wrapper
    this._buttons = [decrement, increment]
  }

  // Config wins over the input's own attributes; both are optional.
  _resolveBounds(): void {
    const input = this._input!
    const attribute = (name: string): number | null => {
      const value = Number.parseFloat(input.getAttribute(name) ?? '')
      return Number.isFinite(value) ? value : null
    }

    this._min = this._config.min ?? attribute('min') ?? Number.NEGATIVE_INFINITY
    this._max = this._config.max ?? attribute('max') ?? Number.POSITIVE_INFINITY

    const step = this._config.step ?? attribute('step')
    this._step = step !== null && step > 0 ? step : 1

    this._rounds = !(this._config.step === null && input.getAttribute('step')?.trim().toLowerCase() === 'any')

    // `0.25` has two decimals: every result is rounded to the same precision,
    // so repeated steps never drift into `0.30000000000000004`. The steps are
    // counted from `min`, so its decimals stay as well.
    this._precision = Math.max(decimalsOf(this._step), decimalsOf(this._min))

    // A separator is accepted in a whole-number field too: dropping it would
    // turn 12.50 into 1250. The value is rounded once the field is left.
    this._disallowed = this._min < 0 ? /[^0-9.,-]/g : /[^0-9.,]/g
  }

  // The value stays as it is, like in a native field; the next change clamps it
  _handleAttributeChange(): void {
    const input = this._input!
    const [min, max] = [this._min, this._max]

    this._resolveBounds()

    // `_update()` writes the bounds that are set, so one that is gone is removed here
    if (Number.isFinite(min) && !Number.isFinite(this._min)) {
      input.removeAttribute('aria-valuemin')
    }

    if (Number.isFinite(max) && !Number.isFinite(this._max)) {
      input.removeAttribute('aria-valuemax')
    }

    if (this._ownsInputMode) {
      input.setAttribute('inputmode', this._allowsDecimals() ? 'decimal' : 'numeric')
    }

    this._update()
  }

  _allowsDecimals(): boolean {
    return !this._rounds || this._precision > 0 || decimalsOf(this._max) > 0
  }

  _setUpInput(): void {
    const input = this._input!

    // A text field keeps the native spin buttons away on every platform;
    // the role tells assistive technology it still behaves like a number.
    if (input.type !== 'number') {
      input.setAttribute('role', 'spinbutton')
      if (!input.hasAttribute('inputmode')) {
        this._ownsInputMode = true
        input.setAttribute('inputmode', this._allowsDecimals() ? 'decimal' : 'numeric')
      }
    }

    this._readInput()
  }

  // Takes over a value written without an event: the one in the markup, or
  // the one a form reset puts back
  _readInput(): void {
    const input = this._input!
    const current = this._parse(input.value)
    if (current !== null) {
      input.value = this._format(this._clamp(current))
    }

    this._lastValue = input.value
    this._hasTypedSeparator = false
  }

  // The number in the field. In a whole-number field a separator the user typed
  // may group thousands: 1,234 is 1234, while 12.50 is 12.5.
  _readTyped(): number | null {
    const value = this._input?.value ?? ''
    if (!this._hasTypedSeparator) {
      return this._parse(value)
    }

    const ungrouped = value.trim().replace(/^-?[1-9]\d{0,2}(?:[.,]\d{3})+(?!\d)/, (match) => match.replace(/[.,]/g, ''))
    // A pasted text can leave more separators behind, as in `12.50 each.`
    return this._parse(ungrouped.replace(/^(-?\d*[.,]?\d*)[.,\d]*$/, '$1'))
  }

  _addEventListeners(): void {
    const input = this._input!

    input.addEventListener('keydown', this._onKeyDown)
    input.addEventListener('beforeinput', this._onBeforeInput)
    // `blur` as well as `change`: a value set by a script before the field is
    // left fires no `change`, and the clamp must still happen.
    input.addEventListener('change', this._onInputChange)
    input.addEventListener('blur', this._onInputChange)
    this._offFormReset = onFormReset(
      (form) => form === input.form,
      () => {
        this._readInput()
        this._update()
      },
    )

    this._attributeObserver = new MutationObserver(() => this._handleAttributeChange())
    this._attributeObserver.observe(input, { attributeFilter: ['disabled', 'readonly', 'min', 'max', 'step'] })

    for (const button of this._buttons) {
      button.addEventListener('click', this._onClick)
      button.addEventListener('pointerdown', this._onPointerDown)
      for (const type of POINTER_END_EVENTS) {
        button.addEventListener(type, this._onPointerEnd)
      }
    }
  }

  _actionOf(button: HTMLElement): NumberInputAction | null {
    for (const name of ATTRIBUTES_ACTION) {
      const action = button.getAttribute(name)
      if (action === 'increment' || action === 'decrement') {
        return action
      }
    }

    return null
  }

  _handleClick(event: Event): void {
    const button = event.currentTarget as HTMLElement
    event.preventDefault()

    if (this._held) {
      this._held = false
      return
    }

    this._runAction(this._actionOf(button))
  }

  _handlePointerDown(event: Event): void {
    const button = event.currentTarget as HTMLElement
    const action = this._actionOf(button)

    this._stopRepeat()
    this._held = false

    // Only the main button holds. A context menu (a right click, or Ctrl+click
    // on macOS) can swallow the `pointerup` that would stop the repeat.
    const { button: pointerButton, ctrlKey } = event as PointerEvent
    if (pointerButton > 0 || ctrlKey) {
      return
    }

    if (!this._config.repeat || !action || isDisabled(button) || this._isLocked()) {
      return
    }

    // Keep the focus on the field being edited; the step itself happens on
    // `click`, which also covers keyboard activation.
    if ((event as PointerEvent).pointerType === 'mouse') {
      event.preventDefault()
    }

    const step = (): void => {
      this._runAction(action)
      if (isDisabled(button)) {
        this._held = false
      }
    }

    this._holdTimer = setTimeout(() => {
      this._holdTimer = null
      this._held = true
      this._repeatTimer = setInterval(step, this._config.repeatInterval)
      step()
    }, this._config.repeatDelay)
  }

  _handlePointerEnd(event: Event): void {
    const pressed = this._holdTimer !== null || this._repeatTimer !== null
    this._stopRepeat()

    // Only a press that is still down is aborted: a mouse drag off the button
    // is. A touch fires `pointerleave` around the release (before or after
    // `pointerup`) with `buttons === 0` — that leave is the finger lifting,
    // not a drag-off, and the `click` that follows must stay swallowed.
    const isDragOff =
      event.type === 'pointercancel' ||
      (event.type === 'pointerleave' &&
        ((event as PointerEvent).pointerType !== 'touch' ||
          (event as PointerEvent).buttons > 0))
    if (pressed && isDragOff) {
      this._held = false
    }
  }

  _stopRepeat(): void {
    if (this._holdTimer !== null) {
      clearTimeout(this._holdTimer)
      this._holdTimer = null
    }

    if (this._repeatTimer !== null) {
      clearInterval(this._repeatTimer)
      this._repeatTimer = null
    }
  }

  _runAction(action: NumberInputAction | null): void {
    if (action === 'increment') {
      this.increment()
    } else if (action === 'decrement') {
      this.decrement()
    }
  }

  _handleKeyDown(event: KeyboardEvent): void {
    // With a modifier the key selects text or moves the caret
    if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }

    const steps: Record<string, () => void> = {
      [KEY_UP]: () => this.increment(),
      [KEY_DOWN]: () => this.decrement(),
      [KEY_HOME]: () => this._commit(this._min),
      [KEY_END]: () => this._commit(this._max),
    }

    const handler = steps[event.key]
    if (!handler || this._isLocked()) {
      return
    }

    if ((event.key === KEY_HOME && !Number.isFinite(this._min)) || (event.key === KEY_END && !Number.isFinite(this._max))) {
      return
    }

    event.preventDefault()
    handler()
  }

  // Letters never get into the field: a typed one is dropped, a pasted text
  // keeps only its digits and separators (and the sign when it is allowed).
  _handleBeforeInput(event: InputEvent): void {
    const { data, inputType } = event
    if (!data || !inputType.startsWith('insert') || this._input!.type === 'number') {
      return
    }

    const clean = data.replace(this._disallowed, '')
    if (!this._allowsDecimals() && /[.,]/.test(clean)) {
      this._hasTypedSeparator = true
    }

    if (clean === data) {
      return
    }

    event.preventDefault()

    if (clean === '') {
      return
    }

    const input = this._input!
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? start
    input.setRangeText(clean, start, end, 'end')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  // A typed value is clamped once the field is left; a value that is not a
  // number goes back to the previous one, and an empty field stays empty. An
  // untouched field is left alone, so leaving it fires no events.
  _handleInputChange(): void {
    const input = this._input!
    if (input.value === this._lastValue) {
      return
    }

    const parsed = this._readTyped()

    // A `type="number"` field reports an empty value for a text it can't read
    if (input.value.trim() === '' && !input.validity.badInput) {
      this._commitEmpty()
      return
    }

    if (parsed === null) {
      input.value = this._lastValue
      this._hasTypedSeparator = false
      this._update()
      return
    }

    this._commit(parsed)
  }

  _stepBy(direction: 1 | -1): void {
    if (this._isLocked()) {
      return
    }

    const current = this.getValue() ?? this._fallbackValue()
    this._commit(current + direction * this._step)
  }

  // The value an empty field steps from: the nearest bound, or zero.
  _fallbackValue(): number {
    if (Number.isFinite(this._min) && this._min > 0) {
      return this._min
    }

    if (Number.isFinite(this._max) && this._max < 0) {
      return this._max
    }

    return 0
  }

  // The browser fires `input` and `change` for a field the user cleared
  _commitEmpty(): void {
    const previousValue = this._parse(this._lastValue)

    this._input!.value = ''
    this._lastValue = ''
    this._hasTypedSeparator = false
    this._update()

    if (previousValue !== null) {
      EventHandler.trigger(this._element, EVENT_CHANGE, { value: null, previousValue })
    }
  }

  _commit(value: number): void {
    const input = this._input!
    const previousValue = this._parse(this._lastValue)
    const formatted = this._format(this._clamp(value))
    // The rounded value the field shows: a raw sum such as 0.2 + 0.1 would be
    // 0.30000000000000004
    const next = Number(formatted)

    const changed = this._lastValue !== formatted
    const rewritten = input.value !== formatted
    input.value = formatted
    this._lastValue = formatted
    this._hasTypedSeparator = false
    this._update()

    if (!changed && !rewritten) {
      return
    }

    // The field itself fires `input` and `change`, so a form, a framework
    // binding or validation sees a stepped value like a typed one.
    if (rewritten) {
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }

    if (!changed) {
      return
    }

    EventHandler.trigger(this._element, EVENT_CHANGE, { value: next, previousValue })

    if (next === this._min || next === this._max) {
      this._stopRepeat()
    }
  }

  _isLocked(): boolean {
    // Without a field there is nothing to step
    return !this._input || this._input.disabled || this._input.readOnly
  }

  _clamp(value: number): number {
    return Math.min(this._max, Math.max(this._min, value))
  }

  _parse(value: string): number | null {
    const trimmed = value.trim().replace(',', '.')
    if (trimmed === '') {
      return null
    }

    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
  }

  _format(value: number): string {
    // A bound is shown as it is: `max="2.5"` with a step of 1 is 2.5, not 3
    if (value !== this._min && value !== this._max) {
      // 15 digits hide the noise of a sum such as 1.1 - 1
      value = this._clamp(Number(this._rounds ? value.toFixed(this._precision) : value.toPrecision(15)))
    }

    return value.toFixed(Math.min(100, Math.max(this._precision, decimalsOf(value))))
  }

  // Buttons go inert at a bound or while the field is locked, and the
  // spinbutton role gets its `aria-value*` attributes refreshed.
  _update(): void {
    const input = this._input!
    const value = this.getValue()
    const locked = this._isLocked()

    for (const button of this._buttons) {
      const action = this._actionOf(button)
      const atBound = value !== null && ((action === 'increment' && value >= this._max) || (action === 'decrement' && value <= this._min))
      ;(button as HTMLButtonElement).disabled = locked || atBound
    }

    if (input.getAttribute('role') !== 'spinbutton') {
      return
    }

    if (Number.isFinite(this._min)) {
      input.setAttribute('aria-valuemin', this._format(this._min))
    }

    if (Number.isFinite(this._max)) {
      input.setAttribute('aria-valuemax', this._format(this._max))
    }

    if (value === null) {
      input.removeAttribute('aria-valuenow')
    } else {
      input.setAttribute('aria-valuenow', this._format(value))
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start number-input-init
registerPlugin(NumberInput, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end number-input-init

export default NumberInput
