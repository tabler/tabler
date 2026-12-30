/**
 * --------------------------------------------------------------------------
 * Tabler datepicker.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import type { Calendar, CalendarExtension, Options, Range } from 'vanilla-calendar-pro'
import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import { linkPopup, onDialogHide } from './bootstrap/util/popup'
import { getElement, getUID, isDisabled, isVisible } from './bootstrap/util/index'
import { onFormReset } from './util/form-reset'
import type { ElementSelector } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

/**
 * Constants
 */

const NAME = 'datepicker'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const EVENT_CHANGE = `change${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_FOCUSIN = `focusin${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_FOCUSIN_DATA_API = `focusin${EVENT_KEY}${DATA_API_KEY}`

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'datepicker')
// The elements that open in the top layer: a dialog, and a drawer while it is
// open. A responsive drawer above its breakpoint is closed and part of the page.
const SELECTOR_DIALOG = '.dialog, dialog:is(.drawer, [class*=":drawer"])[open], dialog.sidebar[open]'
const SELECTOR_DISPLAY = Manipulator.dataSelector('datepicker-display')
const SELECTOR_INPUT_WRAPPER = '.input-icon, .input-group'
const CLASS_NAME_INVALID = 'is-invalid'
const SELECTOR_BOUND_INPUT = 'input[type="hidden"], input[name]'

// The day that takes the focus when the calendar opens from `toggleElement`
const SELECTORS_FOCUS_DATE = ['[data-vc-date-selected] [data-vc-date-btn]', '[data-vc-date-today] [data-vc-date-btn]', '[data-vc-date-btn]', 'button']
const TOGGLE_ATTRIBUTES = ['aria-haspopup', 'aria-expanded', 'aria-controls'] as const

const HIDE_DELAY = 100 // ms delay before hiding after selection

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const FORMAT_TOKENS = /YYYY|MM|M|DD|D/g
const ISO_FORMAT = 'YYYY-MM-DD'

// Vanilla Calendar Pro 3.4 moved several months, the time picker, week
// numbers, popups and animation into extensions that must be registered when
// the calendar is created, or its constructor throws. The library is loaded
// as a whole on `window`, so every extension it exports is registered;
// 3.3 exports none and gets no `extensions` option.
const EXTENSION_NAMES = ['annotations', 'months', 'motion', 'time', 'weeks'] as const

const writtenSelections = new WeakMap<HTMLElement, { text: string; dates: string[] }>()

// The public API is typed with local copies of the Vanilla Calendar Pro types.
// `vanilla-calendar-pro` is an optional peer dependency, so the published
// `dist/types` must not import it: a project that never loads the datepicker
// would otherwise fail to type-check with TS2307. The unions match the
// plugin's own, so a bad value is still a compile error. Members that need the
// plugin's full types carry an internal JSDoc tag and are left out of
// `dist/types` by `stripInternal` (the tag must not appear in plain comments,
// or TypeScript strips the declaration that follows).
type DateAny = Date | number | `${number}-${string}-${string}` | 'today'
type DatesArr = Array<Date | number | string>
type DateMode = 'single' | 'multiple' | 'multiple-ranged'
type MonthsCount = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
type PositionToInput = 'auto' | 'left' | 'center' | 'right' | ['bottom' | 'top', 'left' | 'center' | 'right']
type WeekDayID = 0 | 1 | 2 | 3 | 4 | 5 | 6

/**
 * The part of a Vanilla Calendar Pro instance the `calendar` getter promises.
 * Cast it to `Calendar` from `vanilla-calendar-pro` for the full type.
 */
interface CalendarInstance {
  // Loosely typed on purpose: the plugin's context is large and version-specific.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context: Record<string, any>
  init(): unknown
  update(resetOptions?: object): unknown
  set(options: object, resetOptions?: object): unknown
  show(): unknown
  hide(): unknown
  destroy(): unknown
}

type ComponentConfig = {
  /** 'light', 'dark' or 'auto' for the popup only; null inherits from the nearest `[data-bs-theme]` */
  datepickerTheme: string | null
  dateMin: DateAny | null
  dateMax: DateAny | null
  /** input that receives the picked dates as `YYYY-MM-DD`, comma-separated; an inline calendar finds a hidden one inside */
  boundInput: string | HTMLInputElement | null
  /**
   * How the date is written into the field: a pattern such as `'DD.MM.YYYY'` (tokens `YYYY`, `MM`, `M`, `DD`, `D`),
   * `'iso'`, `Intl.DateTimeFormat` options, or a function(date, locale) returning the text
   */
  dateFormat: string | Intl.DateTimeFormatOptions | ((date: Date, locale: string | undefined) => string) | null
  /** element that shows the formatted date; a button uses itself or its `[data-bs-datepicker-display]` child */
  displayElement: string | HTMLElement | boolean | null
  displayMonthsCount: MonthsCount
  /** 0 = Sunday, 1 = Monday */
  firstWeekday: WeekDayID
  /** render the calendar in place instead of a popup */
  inline: boolean
  /** validation message for typed text that is not a date; an empty one turns the check off */
  invalidDateMessage: string
  locale: string
  /** element the popup is aligned with; defaults to the `.input-icon` / `.input-group` wrapper or the element */
  positionElement: string | HTMLElement | null
  /** preselected dates as `YYYY-MM-DD` */
  selectedDates: string[]
  selectionMode: DateMode
  /** open the calendar when the input gets the focus or a click; without it use `toggleElement` or `show()` */
  showOnFocus: boolean
  /** button that opens and closes the calendar of an input */
  toggleElement: string | HTMLElement | null
  placement: PositionToInput
  /** announced to screen readers after the first date of a range is picked */
  rangeEndMessage: string
  /** show the ISO week number in front of each row */
  weekNumbers: boolean
  /** pass-through for any Vanilla Calendar Pro option */
  vcpOptions: object
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type ChangeEventArgs = { dates: string[]; event: Event }

const Default: ComponentConfig = {
  boundInput: null,
  datepickerTheme: null,
  dateMin: null,
  dateMax: null,
  dateFormat: null,
  displayElement: null,
  displayMonthsCount: 1,
  firstWeekday: 1,
  inline: false,
  invalidDateMessage: 'Enter a valid date available in the calendar.',
  locale: 'default',
  positionElement: null,
  selectedDates: [],
  selectionMode: 'single',
  showOnFocus: true,
  toggleElement: null,
  placement: 'left',
  rangeEndMessage: 'Choose an end date.',
  weekNumbers: false,
  vcpOptions: {},
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  boundInput: '(null|string|element)',
  datepickerTheme: '(null|string)',
  dateMin: '(null|string|number|object|date)',
  dateMax: '(null|string|number|object|date)',
  dateFormat: '(null|string|object|function)',
  displayElement: '(null|string|element|boolean)',
  displayMonthsCount: 'number',
  firstWeekday: 'number',
  inline: 'boolean',
  invalidDateMessage: 'string',
  locale: 'string',
  positionElement: '(null|string|element)',
  selectedDates: 'array',
  selectionMode: 'string',
  showOnFocus: 'boolean',
  toggleElement: '(null|string|element)',
  placement: '(string|array)',
  rangeEndMessage: 'string',
  weekNumbers: 'boolean',
  vcpOptions: 'object',
}

const validDates = (dates: readonly unknown[]): string[] => dates.filter((date): date is string => typeof date === 'string' && DATE_PATTERN.test(date))

const pad = (value: number, length = 2): string => String(value).padStart(length, '0')

const formatPattern = (date: Date, pattern: string): string => {
  const parts: Record<string, string> = {
    YYYY: pad(date.getFullYear(), 4),
    MM: pad(date.getMonth() + 1),
    M: String(date.getMonth() + 1),
    DD: pad(date.getDate()),
    D: String(date.getDate()),
  }

  return pattern.replace(FORMAT_TOKENS, (token) => parts[token])
}

// `new Date(26, 0, 1)` is a day of 1926; the year is set apart so 26 stays 26
const localDate = (year: number, month: number, day: number): Date => {
  const date = new Date(2000, 0, 1)
  date.setFullYear(year, month - 1, day)
  return date
}

// Reads text written with `pattern` back into `YYYY-MM-DD`, or null when it
// does not match or names a day that does not exist.
const parsePattern = (value: string, pattern: string): string | null => {
  const order: string[] = []
  const source = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(FORMAT_TOKENS, (token) => {
    order.push(token[0])
    return token === 'YYYY' ? '(\\d{4})' : token.length === 2 ? '(\\d{2})' : '(\\d{1,2})'
  })
  const match = new RegExp(`^${source}$`).exec(value)
  if (!match) {
    return null
  }

  const parts: Record<string, number> = { Y: 0, M: 1, D: 1 }
  order.forEach((key, index) => {
    parts[key] = Number(match[index + 1])
  })

  const { Y: year = 0, M: month = 1, D: day = 1 } = parts
  const date = localDate(year, month, day)
  return date.getMonth() === month - 1 && date.getDate() === day ? `${pad(year, 4)}-${pad(month)}-${pad(day)}` : null
}

// Delegated Data API handlers run in the capture phase, before the plugin's
// own click listener, which opens the popup from a `setTimeout`. Two nested
// timeouts are the first point that is after it for certain.
const afterPluginTimers = (callback: () => void): void => {
  setTimeout(() => setTimeout(callback))
}

/**
 * Class definition
 *
 * Wraps Vanilla Calendar Pro (https://vanilla-calendar.pro), loaded separately
 * as `window.VanillaCalendarPro`. Without the plugin the component is inert.
 * Same options, methods and events as Bootstrap 6's Datepicker, so markup
 * written for one works with the other.
 */

class Datepicker extends BaseComponent {
  declare _element: HTMLElement & { value: string }
  declare _config: ComponentConfig
  /** @internal */
  _calendar: Calendar | null = null
  _isShown = false
  // The plugin opens and closes the popup on its own too (its click and focus
  // listeners, Escape, a click outside), so `onShow` and `onHide` are what
  // tracks the state and fires the events; these flags tell them who asked.
  _isShowing = false
  _isHiding = false
  _isSilent = false
  _skipPluginShow = false
  _resolveShown: (() => void) | null = null
  _hideTimeout = 0
  _isInput = false
  _isInline = false
  _boundInput: HTMLInputElement | null = null
  _boundInputInside = false
  _positionElement: HTMLElement | null = null
  _displayElement: HTMLElement | false | null = null
  _themeObserver: MutationObserver | null = null
  _onFocusIn: ((event: Event) => void) | null = null
  _offDialogHide: (() => void) | null = null
  _onResize = (): void => this._positionPopup()
  // The plugin closes the popup on Escape, in a listener on the document. This one
  // runs before it, in the capture phase. Without it the browser would also
  // close the `<dialog>` around it.
  _onDialogKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
    }
  }
  _onInputChange = (event: Event): void => this._handleInputChange(event)
  _onInvalid = (): void => this._showInputError()
  _inputError: HTMLElement | null = null
  _inputErrorMessage = ''
  _originalInvalid: string | null = null
  _originalInvalidClass = false
  _toggleElement: HTMLElement | null = null
  _toggleAttributes: (string | null)[] = []
  // The calendar was opened with `toggleElement`, so the focus goes back there
  _openedByToggle = false
  // The plugin closes the popup on a click outside, before the click gets to the toggle
  _shownBeforeClick = false
  _onClickCapture = (): void => {
    this._shownBeforeClick = this._isShown
  }
  _onToggleClick = (): void => {
    if (!this._shownBeforeClick && !isDisabled(this._toggleElement)) {
      void this.show(this._toggleElement!)
    }
  }
  _rangeStatus: HTMLElement | null = null
  _pendingRange = false
  // The plugin builds a popup lazily, so its context has no selection until
  // the first show; this mirror answers `getSelectedDates()` before that.
  _selectedDates: string[] = []
  // What the markup held before the plugin wrote to it, for a form reset
  _initialBoundValue = ''
  _initialText = ''
  _offFormReset: (() => void) | null = null

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element || !window.VanillaCalendarPro) {
      return
    }

    this._initCalendar()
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

  /** The Vanilla Calendar Pro instance, for options the component does not expose. */
  get calendar(): CalendarInstance | null {
    return this._calendar
  }

  // Public
  toggle(relatedTarget?: HTMLElement): Promise<void> {
    if (this._config.inline) {
      return Promise.resolve() // Inline calendars are always visible
    }

    return this._isShown ? this.hide() : this.show(relatedTarget)
  }

  // `relatedTarget` is the element that opens the calendar, such as the `toggleElement`.
  async show(relatedTarget?: HTMLElement): Promise<void> {
    if (this._config.inline) {
      return // Inline calendars are always visible
    }

    // The input itself asks only when it gets the focus
    if (relatedTarget === this._element && this._ignoresFocus()) {
      return
    }

    // The first `calendar.show()` clicks the element to build the popup, and
    // that click comes back here through the Data API; `_isShowing` stops it.
    if (!this._calendar || isDisabled(this._element) || this._isShown || this._isShowing) {
      return
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW)
    if (showEvent?.defaultPrevented) {
      return
    }

    this._isShowing = true
    this._skipPluginShow = false
    this._openedByToggle = Boolean(relatedTarget) && relatedTarget === this._toggleElement

    // Reset even if the plugin throws, or every later `show()` returns early
    try {
      this._calendar.show()

      // The first show builds the popup and opens it a tick later
      if (!this._isShown) {
        await new Promise<void>((resolve) => {
          this._resolveShown = resolve
          afterPluginTimers(resolve)
        })
      }
    } finally {
      this._resolveShown = null
      this._isShowing = false
    }

    // The instance may have been disposed, or the popup closed, in the meantime
    if (this._isShown && this._openedByToggle) {
      this._focusCalendarDate()
    }
  }

  // `async` like `show()`, so a plugin error reaches the caller as a rejection
  // eslint-disable-next-line @typescript-eslint/require-await
  async hide(): Promise<void> {
    if (this._config.inline) {
      return // Inline calendars are always visible
    }

    if (!this._calendar || !this._isShown) {
      return
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE)
    if (hideEvent?.defaultPrevented) {
      return
    }

    // On a click on a button trigger the plugin's own listener runs next and
    // queues a `show()`; without this the popup would open again right away.
    this._skipPluginShow = true
    afterPluginTimers(() => {
      this._skipPluginShow = false
    })

    this._isHiding = true
    try {
      this._calendar.hide()
    } finally {
      this._isHiding = false
    }
  }

  dispose(): void {
    window.clearTimeout(this._hideTimeout)
    this._themeObserver?.disconnect()
    window.removeEventListener('resize', this._onResize)
    document.removeEventListener('keydown', this._onDialogKeydown, true)
    this._offDialogHide?.()
    this._element.removeEventListener('change', this._onInputChange)
    this._element.removeEventListener('invalid', this._onInvalid)
    this._setInputError('')
    this._disposeToggle()
    this._offFormReset?.()

    if (this._onFocusIn) {
      EventHandler.off(document, EVENT_FOCUSIN, this._onFocusIn)
    }

    if (this._calendar) {
      this._calendar.destroy()

      // The plugin swaps the element for a clone taken at init, which has the
      // value and listeners from back then. The live element goes back in;
      // an inline calendar keeps the clone (its original children), so only
      // the bound input moves back into it.
      const clone = this._calendar.context.mainElement as HTMLElement | undefined
      if (clone && clone !== this._element && clone.isConnected) {
        if (this._isInput) {
          clone.replaceWith(this._element)
        } else if (this._boundInput && this._boundInputInside) {
          const copy = SelectorEngine.findOne(SELECTOR_BOUND_INPUT, clone)
          if (copy) {
            copy.replaceWith(this._boundInput)
          } else {
            clone.append(this._boundInput)
          }
        }
      }
    }

    super.dispose()
  }

  getSelectedDates(): string[] {
    const dates = this._calendar?.context?.selectedDates as unknown[] | undefined
    return dates && dates.length > 0 ? validDates(dates) : [...this._selectedDates]
  }

  setSelectedDates(dates: DatesArr): void {
    this._select(dates.map((date) => this._toIsoDate(date)))
    this._writeSelection(this._selectedDates)
  }

  // Private
  _initCalendar(): void {
    this._isInput = this._element.tagName === 'INPUT'
    this._isInline = this._config.inline

    this._boundInput = this._resolveBoundInput()
    this._boundInputInside = Boolean(this._boundInput && this._element.contains(this._boundInput))

    this._positionElement = this._resolvePositionElement()
    this._displayElement = this._resolveDisplayElement()
    this._selectedDates = [...this._config.selectedDates]
    this._initialBoundValue = this._boundInput?.value ?? ''
    this._initialText = this._displayElement ? (this._displayElement.textContent ?? '') : ''

    // The calendar always attaches to the element itself. The plugin closes on
    // any click whose target is not exactly its input, so handing it a wrapper
    // makes a click on the field inside close and reopen the popup. The popup
    // is aligned with the position element after each show instead.
    this._calendar = new window.VanillaCalendarPro!.Calendar(this._element, this._buildCalendarOptions())
    this._calendar.init()

    // An inline calendar renders into the element and drops its children, so
    // the bound input moves right after it to stay in the form.
    if (this._boundInput && !this._boundInput.isConnected) {
      this._element.after(this._boundInput)
    }

    this._setupThemeObserver()

    this._setupDismissOnFocus()

    if (this._isInput) {
      this._element.addEventListener('change', this._onInputChange)
      this._element.addEventListener('invalid', this._onInvalid)
    }

    this._setupToggle()
    this._updateRangeStatus()

    this._offFormReset = onFormReset(
      (form) => form === this._form(),
      () => this._handleFormReset(),
    )

    this._readInitialSelection()
  }

  _form(): HTMLFormElement | null {
    return this._boundInput?.form ?? (this._isInput ? (this._element as unknown as HTMLInputElement).form : this._element.closest('form'))
  }

  // A hidden input keeps its value on a form reset and the calendar its
  // selection, so both go back to what the page started with.
  _handleFormReset(): void {
    if (this._boundInput) {
      this._boundInput.value = this._initialBoundValue
    }

    if (this._displayElement) {
      this._displayElement.textContent = this._initialText
    }

    this._setInputError('')
    this._select(this._config.selectedDates)
    this._readInitialSelection()
  }

  _readInitialSelection(): void {
    if (this._isInput && this._element.value) {
      this._parseInputValue()
    }

    // The field shows localized text the next page load cannot read back, so
    // a value the server rendered into the bound input selects the dates.
    const boundDates = this._boundInput?.value.split(',').filter((date) => DATE_PATTERN.test(date))
    if (this._selectedDates.length === 0 && boundDates?.length) {
      this._select(boundDates)
    }

    this._updateDisplayWithSelectedDates()
  }

  _updateDisplayWithSelectedDates(): void {
    if (this._selectedDates.length === 0) {
      return
    }

    this._writeSelection(this._selectedDates)
  }

  _writeSelection(selectedDates: string[]): void {
    this._setInputError('')
    const formattedDate = this._formatDateForInput(selectedDates)

    if (this._isInput) {
      this._element.value = formattedDate
      writtenSelections.set(this._element, { text: formattedDate, dates: [...selectedDates] })
    }

    if (this._boundInput) {
      this._boundInput.value = selectedDates.join(',')
    }

    if (this._displayElement) {
      this._displayElement.textContent = formattedDate
    }
  }

  _ignoresFocus(): boolean {
    return this._isInput && !this._config.showOnFocus
  }

  _setupToggle(): void {
    if (!this._isInput || this._isInline) {
      return
    }

    const toggle = getElement(this._config.toggleElement)

    if (toggle === this._element) {
      throw new TypeError(`${NAME.toUpperCase()}: Option "toggleElement" must be another element than the input.`)
    }

    if (!toggle) {
      return
    }

    this._toggleElement = toggle
    this._toggleAttributes = TOGGLE_ATTRIBUTES.map((name) => toggle.getAttribute(name))
    toggle.setAttribute('aria-haspopup', 'dialog')
    toggle.setAttribute('aria-expanded', 'false')
    window.addEventListener('click', this._onClickCapture, true)
    EventHandler.on(toggle, EVENT_CLICK, this._onToggleClick)
  }

  _disposeToggle(): void {
    const toggle = this._toggleElement

    if (!toggle) {
      return
    }

    window.removeEventListener('click', this._onClickCapture, true)
    EventHandler.off(toggle, EVENT_CLICK, this._onToggleClick)

    for (const [index, name] of TOGGLE_ATTRIBUTES.entries()) {
      const value = this._toggleAttributes[index]

      if (value === null) {
        toggle.removeAttribute(name)
      } else {
        toggle.setAttribute(name, value)
      }
    }
  }

  _focusCalendarDate(): void {
    const popup = this._calendar?.context?.mainElement

    for (const selector of popup ? SELECTORS_FOCUS_DATE : []) {
      const target = SelectorEngine.find(selector, popup).find((element) => element.tabIndex >= 0 && !isDisabled(element) && element.getAttribute('aria-disabled') !== 'true' && isVisible(element))

      if (target) {
        target.focus()
        return
      }
    }
  }

  // Kept in the calendar all the time: a screen reader only announces a text that changes in a region it knows.
  _updateRangeStatus(): void {
    const calendar = this._calendar?.context?.mainElement

    // Before the first show, mainElement is the input
    if (this._config.selectionMode !== 'multiple-ranged' || !calendar || (!this._isInline && calendar === this._element)) {
      return
    }

    this._rangeStatus ??= Object.assign(document.createElement('span'), { className: 'visually-hidden', role: 'status' })

    // The plugin drops it when it draws the calendar again
    if (!calendar.contains(this._rangeStatus)) {
      calendar.append(this._rangeStatus)
    }

    const message = this._pendingRange ? this._config.rangeEndMessage : ''

    if (this._rangeStatus.textContent !== message) {
      this._rangeStatus.textContent = message
    }
  }

  _setInputError(message: string): void {
    if (!this._isInput) {
      return
    }

    const input = this._element as unknown as HTMLInputElement

    // A message the page has set itself stays. A read-only field does not tell its message.
    const isOwn = input.willValidate ? input.validationMessage === this._inputErrorMessage : this._inputErrorMessage !== ''

    if (!input.validity.customError || isOwn) {
      input.setCustomValidity(message)
    }

    this._inputErrorMessage = message

    if (message || !this._inputError) {
      return
    }

    const describedBy = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== this._inputError!.id)

    if (describedBy.length > 0) {
      input.setAttribute('aria-describedby', describedBy.join(' '))
    } else {
      input.removeAttribute('aria-describedby')
    }

    if (this._originalInvalid === null) {
      input.removeAttribute('aria-invalid')
    } else {
      input.setAttribute('aria-invalid', this._originalInvalid)
    }

    input.classList.toggle(CLASS_NAME_INVALID, this._originalInvalidClass)

    this._inputError.remove()
    this._inputError = null
  }

  // The form was checked while the field holds a text that is not a date
  _showInputError(): void {
    if (!this._inputErrorMessage || this._inputError) {
      return
    }

    const describedBy = this._element.getAttribute('aria-describedby')

    this._inputError = Object.assign(document.createElement('div'), { id: getUID('datepicker-error-'), className: 'invalid-feedback d-block', role: 'status' })
    this._positionElement!.after(this._inputError)
    this._inputError.textContent = this._inputErrorMessage
    this._originalInvalid = this._element.getAttribute('aria-invalid')
    this._element.setAttribute('aria-invalid', 'true')
    this._originalInvalidClass = this._element.classList.contains(CLASS_NAME_INVALID)
    this._element.classList.add(CLASS_NAME_INVALID)
    this._element.setAttribute('aria-describedby', describedBy ? `${describedBy} ${this._inputError.id}` : this._inputError.id)
  }

  _resolveBoundInput(): HTMLInputElement | null {
    const { boundInput } = this._config

    if (boundInput) {
      return getElement(boundInput) as HTMLInputElement | null
    }

    // An inline calendar submits through a hidden input inside it
    return this._isInline && !this._isInput ? (SelectorEngine.findOne(SELECTOR_BOUND_INPUT, this._element) as HTMLInputElement | null) : null
  }

  _resolvePositionElement(): HTMLElement {
    let { positionElement } = this._config

    if (typeof positionElement === 'string') {
      positionElement = getElement(positionElement)
    }

    if (!positionElement && this._isInput && !this._isInline) {
      positionElement = this._element.closest<HTMLElement>(SELECTOR_INPUT_WRAPPER)
    }

    return positionElement || this._element
  }

  _resolveDisplayElement(): HTMLElement | false | null {
    const { displayElement } = this._config

    if (typeof displayElement === 'string') {
      return getElement(displayElement)
    }

    if (displayElement === true || (displayElement === null && !this._isInput && !this._isInline)) {
      return SelectorEngine.findOne(SELECTOR_DISPLAY, this._element) || this._element
    }

    return displayElement
  }

  // The plugin positions the popup against the element; a wrapper such as
  // `.input-icon` or `.input-group` wants the popup aligned with its own edges.
  _alignToPositionElement(): void {
    const mainElement = this._calendar?.context?.mainElement
    if (!mainElement || this._isInline || !this._positionElement || this._positionElement === this._element) {
      return
    }

    const anchor = this._positionElement.getBoundingClientRect()
    const popup = mainElement.getBoundingClientRect()
    let placement = Array.isArray(this._config.placement) ? this._config.placement[1] : this._config.placement

    if (placement === 'auto') {
      placement = anchor.left + popup.width > document.documentElement.clientWidth ? 'right' : 'left'
    }

    const left = placement === 'right' ? anchor.right - popup.width : placement === 'center' ? anchor.left + (anchor.width - popup.width) / 2 : anchor.left

    mainElement.style.left = `${left + window.scrollX}px`
  }

  _getThemeAncestor(): Element | null {
    return this._element.closest('[data-bs-theme]')
  }

  _getEffectiveTheme(): string | null {
    // Priority: explicit datepickerTheme config > inherited from ancestor > none
    const { datepickerTheme } = this._config
    if (datepickerTheme) {
      return datepickerTheme
    }

    return this._getThemeAncestor()?.getAttribute('data-bs-theme') || null
  }

  _syncThemeAttribute(element: HTMLElement | undefined): void {
    // Before the first show, mainElement is the input. Keep its theme inherited.
    if (!element || (!this._isInline && element === this._element) || (this._isInline && !this._config.datepickerTheme)) {
      return
    }

    const theme = this._getEffectiveTheme()

    if (theme) {
      // Copy the theme to the popup: the plugin appends it to <body>, which
      // breaks inheritance from a themed container.
      element.setAttribute('data-bs-theme', theme)
    } else {
      element.removeAttribute('data-bs-theme')
    }
  }

  _getDialog(): HTMLElement | null {
    return this._element.closest<HTMLElement>(SELECTOR_DIALOG)
  }

  // The plugin appends the popup to <body>. A dialog or an open drawer is a
  // `<dialog>` in the top layer, where everything outside it is covered and inert,
  // so the popup has to live inside it.
  _reparentIntoDialog(element: HTMLElement | undefined): void {
    // Before the first show, mainElement is the input
    if (!element || element === this._element) {
      return
    }

    const dialog = this._getDialog()
    if (dialog && element.parentElement !== dialog) {
      dialog.append(element)
    }
  }

  _positionPopup(): void {
    this._alignToPositionElement()
    this._adjustPositionForDialog()
  }

  // The plugin and `_alignToPositionElement()` give the popup a position on the
  // page. Inside a dialog it has to be a position within the dialog's scroll area.
  _adjustPositionForDialog(): void {
    const mainElement = this._calendar?.context?.mainElement
    const dialog = this._getDialog()
    if (!mainElement || !dialog || this._isInline) {
      return
    }

    const { top, left } = dialog.getBoundingClientRect()
    const { style } = mainElement

    style.top = `${Number.parseFloat(style.top) - window.scrollY - top - dialog.clientTop + dialog.scrollTop}px`
    style.left = `${Number.parseFloat(style.left) - window.scrollX - left - dialog.clientLeft + dialog.scrollLeft}px`
  }

  _setupThemeObserver(): void {
    if (this._isInline || this._config.datepickerTheme) {
      return
    }

    const ancestor = this._getThemeAncestor() ?? document.documentElement

    this._themeObserver = new MutationObserver(() => {
      this._syncThemeAttribute(this._calendar?.context?.mainElement)
    })

    this._themeObserver.observe(ancestor, {
      attributes: true,
      attributeFilter: ['data-bs-theme'],
    })
  }

  // The plugin ignores focus and mounts the popup on <body>, so close it
  // ourselves when focus leaves both the element and the calendar.
  _setupDismissOnFocus(): void {
    if (this._isInline) {
      return
    }

    this._onFocusIn = (event: Event): void => {
      if (!this._isShown) {
        return
      }

      const { target } = event
      const mainElement = this._calendar?.context?.mainElement

      if (target instanceof Node && (this._element.contains(target) || mainElement?.contains(target) || this._toggleElement?.contains(target))) {
        return
      }

      void this.hide()
    }
  }

  _silently(callback: () => void): void {
    this._isSilent = true
    callback()
    this._isSilent = false
  }

  _handlePluginShow(): void {
    const calendar = this._calendar
    if (!calendar) {
      return
    }

    if (!this._isSilent && !this._isShown) {
      // Opened by the plugin itself: right after `hide()` on a trigger click it
      // must stay closed, otherwise it gets the same cancelable `show` event.
      const prevented = this._skipPluginShow || (!this._isShowing && (this._ignoresFocus() || EventHandler.trigger(this._element, EVENT_SHOW)?.defaultPrevented))

      if (prevented) {
        this._silently(() => calendar.hide())
        return
      }
    }

    const wasShown = this._isShown
    this._isShown = true
    const { mainElement } = calendar.context
    this._syncThemeAttribute(mainElement)
    this._reparentIntoDialog(mainElement)
    this._positionPopup()
    window.removeEventListener('resize', this._onResize)
    window.addEventListener('resize', this._onResize)
    if (this._getDialog()) {
      document.addEventListener('keydown', this._onDialogKeydown, true)
    }
    if (this._onFocusIn) {
      EventHandler.off(document, EVENT_FOCUSIN, this._onFocusIn)
      EventHandler.on(document, EVENT_FOCUSIN, this._onFocusIn)
    }
    linkPopup(calendar.context.mainElement, this._element)
    this._updateRangeStatus()

    if (this._toggleElement) {
      mainElement.id ||= getUID('datepicker-')
      this._toggleElement.setAttribute('aria-controls', mainElement.id)
      this._toggleElement.setAttribute('aria-expanded', 'true')
    }

    this._offDialogHide?.()
    this._offDialogHide = onDialogHide(this._element, () => void this.hide())

    if (!wasShown) {
      EventHandler.trigger(this._element, EVENT_SHOWN)
    }

    this._resolveShown?.()
  }

  _handlePluginHide(): void {
    const calendar = this._calendar
    if (!calendar || this._isSilent || !this._isShown) {
      return
    }

    // Closed by the plugin itself (Escape, a click outside): `hide` is still
    // cancelable, the popup opens again before the browser paints.
    if (!this._isHiding && EventHandler.trigger(this._element, EVENT_HIDE)?.defaultPrevented) {
      this._silently(() => calendar.show())
      return
    }

    this._isShown = false
    window.removeEventListener('resize', this._onResize)
    document.removeEventListener('keydown', this._onDialogKeydown, true)
    if (this._onFocusIn) {
      EventHandler.off(document, EVENT_FOCUSIN, this._onFocusIn)
    }
    this._offDialogHide?.()
    this._toggleElement?.setAttribute('aria-expanded', 'false')

    // The plugin gives the focus back to the input
    if (this._openedByToggle && document.activeElement === this._element) {
      this._toggleElement!.focus()
    }

    this._openedByToggle = false
    EventHandler.trigger(this._element, EVENT_HIDDEN)
  }

  // The extensions the loaded library exports, after the ones the caller
  // registered in `vcpOptions` themselves.
  /** @internal */
  _calendarExtensions(own: readonly CalendarExtension[] = []): CalendarExtension[] {
    const library = window.VanillaCalendarPro as Record<string, unknown> | undefined
    const extensions = [...own]

    for (const name of EXTENSION_NAMES) {
      const extension = library?.[name] as CalendarExtension | undefined
      if (extension && typeof extension === 'object' && !extensions.includes(extension)) {
        extensions.push(extension)
      }
    }

    return extensions
  }

  /** @internal */
  _buildCalendarOptions(): Options {
    // The plugin uses 'system' for auto-detection, Bootstrap and Tabler use 'auto'
    const theme = this._getEffectiveTheme()
    const vcpTheme = !theme || theme === 'auto' ? 'system' : theme

    const vcpOptions = this._config.vcpOptions as Options
    const extensions = this._calendarExtensions(vcpOptions.extensions)

    const calendarOptions: Options = {
      ...vcpOptions,
      ...(extensions.length > 0 ? { extensions } : {}),
      // A button trigger opens on click. Opening it on focus as well makes the
      // click that gave it the focus close the popup again.
      ...(!this._ignoresFocus() && (this._isInput || vcpOptions.openOnFocus !== undefined) ? {} : { openOnFocus: false }),
      inputMode: !this._isInline,
      positionToInput: this._config.placement,
      firstWeekday: this._config.firstWeekday,
      locale: this._config.locale,
      selectionDatesMode: this._config.selectionMode,
      selectedDates: this._config.selectedDates,
      displayMonthsCount: this._config.displayMonthsCount,
      enableWeekNumbers: this._config.weekNumbers || Boolean(vcpOptions.enableWeekNumbers),
      type: this._config.displayMonthsCount > 1 ? 'multiple' : 'default',
      selectedTheme: vcpTheme,
      themeAttrDetect: '[data-bs-theme]',
      onClickDate: (self, event) => this._handleDateClick(self, event),
      onInit: (self) => {
        this._syncThemeAttribute(self.context.mainElement)
        this._reparentIntoDialog(self.context.mainElement)
      },
      onShow: () => this._handlePluginShow(),
      onHide: () => this._handlePluginHide(),
    }

    const [firstSelected] = this._config.selectedDates
    if (firstSelected) {
      const firstDate = this._parseDate(firstSelected)
      // `getMonth()` is always 0-11, which TypeScript cannot narrow on its own
      calendarOptions.selectedMonth = firstDate.getMonth() as Range<12>
      calendarOptions.selectedYear = firstDate.getFullYear()
    }

    if (this._config.dateMin) {
      calendarOptions.dateMin = this._config.dateMin as Options['dateMin']
    }

    if (this._config.dateMax) {
      calendarOptions.dateMax = this._config.dateMax as Options['dateMax']
    }

    return calendarOptions
  }

  /** @internal */
  _handleDateClick(self: Calendar, event: MouseEvent): void {
    const selectedDates = validDates(self.context.selectedDates)
    this._selectedDates = selectedDates
    this._pendingRange = this._config.selectionMode === 'multiple-ranged' && selectedDates.length === 1
    this._updateRangeStatus()

    // Written even when empty: clicking the picked day again deselects it, and
    // the field must not keep submitting the old date.
    this._writeSelection(selectedDates)

    const args: ChangeEventArgs = { dates: selectedDates, event }
    EventHandler.trigger(this._element, EVENT_CHANGE, args)

    this._maybeHideAfterSelection(selectedDates)
  }

  _maybeHideAfterSelection(selectedDates: string[]): void {
    if (this._isInline) {
      return
    }

    const shouldHide = (this._config.selectionMode === 'single' && selectedDates.length > 0) || (this._config.selectionMode === 'multiple-ranged' && selectedDates.length >= 2)

    if (shouldHide) {
      window.clearTimeout(this._hideTimeout)
      this._hideTimeout = window.setTimeout(() => void this.hide(), HIDE_DELAY)
    }
  }

  _parseDate(dateStr: string): Date {
    const [year = 0, month = 1, day = 1] = dateStr.split('-').map(Number)
    return localDate(year, month, day)
  }

  _formatDate(dateStr: string): string {
    const date = this._parseDate(dateStr)
    const locale = this._config.locale === 'default' ? undefined : this._config.locale
    const { dateFormat } = this._config

    // Token pattern, independent of the locale
    if (typeof dateFormat === 'string') {
      return formatPattern(date, this._formatPattern()!)
    }

    if (typeof dateFormat === 'function') {
      return dateFormat(date, locale)
    }

    if (dateFormat && typeof dateFormat === 'object') {
      return new Intl.DateTimeFormat(locale, dateFormat).format(date)
    }

    return date.toLocaleDateString(locale)
  }

  _formatPattern(): string | null {
    const { dateFormat } = this._config

    if (typeof dateFormat !== 'string') {
      return null
    }

    return dateFormat.toLowerCase() === 'iso' ? ISO_FORMAT : dateFormat
  }

  _dateSeparator(): string {
    return this._config.selectionMode === 'multiple-ranged' ? ' – ' : ', '
  }

  _formatDateForInput(selectedDates: string[]): string {
    const dates = validDates(selectedDates)
    if (dates.length === 0) {
      return ''
    }

    if (dates.length === 1) {
      return this._formatDate(dates[0])
    }

    // For date ranges, use en-dash; for multiple dates, use comma
    return dates.map((date) => this._formatDate(date)).join(this._dateSeparator())
  }

  _parseInputValue(): void {
    const value = this._element.value.trim()
    if (!value) {
      return
    }

    const written = writtenSelections.get(this._element)
    if (written && written.text.trim() === value) {
      this._select(written.dates)
      return
    }

    // A pattern reads back what it wrote, e.g. a value the server sent again
    const dates = this._readDates(value, this._formatPattern())
    if (dates) {
      this._select(dates)
      return
    }

    // `YYYY-MM-DD` is read as a local date: `new Date('2020-06-20')` would be
    // UTC midnight and land on the previous day west of Greenwich.
    if (!DATE_PATTERN.test(value)) {
      return
    }

    const date = this._parseDate(value)
    if (Number.isNaN(date.getTime())) {
      return
    }

    this._select([this._toIsoDate(date)])
  }

  // The dates the text stands for, or null when the pattern does not read it.
  _readDates(value: string, pattern: string | null): string[] | null {
    if (!pattern) {
      return null
    }

    const parts = this._config.selectionMode === 'single' ? [value] : value.split(this._dateSeparator().trim())
    const dates = parts.map((part) => parsePattern(part.trim(), pattern))
    return dates.every(Boolean) ? (dates as string[]) : null
  }

  // The numeric pattern of the locale, e.g. `D.M.YYYY`, for reading a typed
  // date when no `dateFormat` is set. Null when it does not read its own
  // output back: another calendar, other digits, a two-digit year.
  _localePattern(): string | null {
    if (this._config.dateFormat !== null) {
      return null
    }

    const locale = this._config.locale === 'default' ? undefined : this._config.locale
    const tokens: Record<string, string> = { day: 'D', month: 'M', year: 'YYYY' }
    const pattern = new Intl.DateTimeFormat(locale)
      .formatToParts(new Date(2000, 10, 22))
      .map(({ type, value }) => tokens[type] ?? value)
      .join('')

    return parsePattern(this._formatDate('2000-11-22'), pattern) === '2000-11-22' ? pattern : null
  }

  // A date typed or pasted into the field becomes the selection, like a
  // picked one. Text that cannot be read goes back to the selection when a
  // bound input submits it, so the form never sends another date than shown.
  // So does a date that cannot be picked: a disabled one, or one outside
  // `dateMin` and `dateMax`.
  _handleInputChange(event: Event): void {
    const value = this._element.value.trim()
    const pattern = this._formatPattern() ?? this._localePattern()
    const written = writtenSelections.get(this._element)
    const dates = value ? (written?.text.trim() === value ? written.dates : (this._readDates(value, pattern) ?? this._readDates(value, ISO_FORMAT))) : []

    const refused = dates?.some((date) => !this._isInRange(date) || this._isDisabledDate(date))

    if (!dates || refused) {
      if (this._boundInput || refused) {
        this._writeSelection(this._selectedDates)
      } else if (pattern) {
        // Without a pattern the text may be a date written the way the field shows it
        this._setInputError(this._config.invalidDateMessage)
      }

      return
    }

    this._select(dates)
    this._writeSelection(dates)

    const args: ChangeEventArgs = { dates, event }
    EventHandler.trigger(this._element, EVENT_CHANGE, args)
  }

  _isInRange(date: string): boolean {
    const { dateMin, dateMax } = this._config
    const vcpOptions = this._config.vcpOptions as Options
    const min = this._limit(dateMin ?? vcpOptions.dateMin)
    const max = this._limit(dateMax ?? vcpOptions.dateMax)

    return (!min || date >= min) && (!max || date <= max)
  }

  // The same answer the plugin gives when it draws the day: `enableDates` wins
  // over the lists of disabled dates and weekdays.
  _isDisabledDate(date: string): boolean {
    const { disableAllDates, disableDates, disableDatesPast, disableToday, disableWeekdays, enableDates } = this._config.vcpOptions as Partial<Options>
    const today = this._toIsoDate(new Date())
    const includes = (dates: Options['disableDates'] | undefined): boolean =>
      (dates ?? []).some((entry) => {
        // `2026-06-01:2026-06-10` is a range
        const [from, to] = typeof entry === 'string' ? entry.split(':') : []
        return from && to && DATE_PATTERN.test(from) && DATE_PATTERN.test(to) ? date >= from && date <= to : this._limit(entry as DateAny) === date
      })

    if ((disableDatesPast && date < today) || (disableToday && date === today)) {
      return true
    }

    if (includes(enableDates)) {
      return false
    }

    return Boolean(disableAllDates) || includes(disableDates) || Boolean(disableWeekdays?.includes(this._parseDate(date).getDay() as Range<7>))
  }

  // A limit as `YYYY-MM-DD`; the plugin reads `today` as well
  _limit(value: DateAny | null | undefined): string | null {
    if (value === null || value === undefined) {
      return null
    }

    const date = this._toIsoDate(value === 'today' ? new Date() : value)
    return DATE_PATTERN.test(date) ? date : null
  }

  _select(dates: string[]): void {
    this._selectedDates = [...dates]
    this._pendingRange = false
    // The calendar opens on the month of the selection, not on today.
    this._calendar?.set({ selectedDates: this._selectedDates, ...this._monthOf(this._selectedDates[0]) })
    this._updateRangeStatus()
  }

  _toIsoDate(value: Date | number | string): string {
    if (typeof value === 'string' && DATE_PATTERN.test(value)) {
      return value
    }

    const date = value instanceof Date ? value : typeof value === 'string' && DATE_PATTERN.test(value) ? this._parseDate(value) : new Date(value)
    if (Number.isNaN(date.getTime())) {
      return String(value)
    }

    const year = pad(date.getFullYear(), 4)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  /** @internal */
  _monthOf(value: string | undefined): Pick<Options, 'selectedMonth' | 'selectedYear'> {
    if (!value || !DATE_PATTERN.test(value)) {
      return {}
    }

    const date = this._parseDate(value)
    // `getMonth()` is always 0-11, which TypeScript cannot narrow on its own
    return { selectedMonth: date.getMonth() as Range<12>, selectedYear: date.getFullYear() }
  }
}

/**
 * Data API implementation
 */

// js-docs-start datepicker-init
// Render on load what cannot wait for a focus or a click: inline calendars,
// and fields with preselected dates or a value, so they show it right away.
registerPlugin(Datepicker, {
  selector: SELECTOR_DATA_TOGGLE,
  filter: (element) => {
    return Manipulator.getAttribute(element, 'inline') === 'true' || Manipulator.hasAttribute(element, 'selected-dates') || Manipulator.hasAttribute(element, 'bound-input') || Manipulator.hasAttribute(element, 'toggle-element') || Boolean((element as HTMLInputElement).value)
  },
  triggers: [
    {
      // Inputs open on focus, and inline ones are always visible
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      when: (trigger) => trigger.tagName !== 'INPUT' && Manipulator.getAttribute(trigger, 'inline') !== 'true',
      preventDefault: 'always',
      action: ({ trigger }) => void Datepicker.getOrCreateInstance(trigger).toggle(),
    },
    {
      event: EVENT_FOCUSIN_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      when: (trigger) => trigger.tagName === 'INPUT',
      action: ({ trigger }) => void Datepicker.getOrCreateInstance(trigger).show(trigger),
    },
  ],
})
// js-docs-end datepicker-init

export default Datepicker
export type { ComponentConfig as DatepickerConfig, ComponentConfigInput as DatepickerConfigInput, ChangeEventArgs as DatepickerChangeEventArgs }
