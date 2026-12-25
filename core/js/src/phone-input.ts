/**
 * --------------------------------------------------------------------------
 * Tabler phone-input.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import { registerPlugin } from './bootstrap/util/component-functions'
import Combobox, { removeSavedControls } from './combobox'
import { countryOfDial, formatNumber, formatOfCountry, KEEP_ZERO, PHONE_COUNTRIES, TRUNK_ZERO } from './phone-countries'
import { onFormReset } from './util/form-reset'
import type { PhoneCountry } from './phone-countries'
import Manipulator from './bootstrap/dom/manipulator'

type ComponentConfig = {
  autoDetect: boolean
  container: string | HTMLElement | null
  country: string
  countryLabel: string
  format: boolean
  hiddenInput: string | null
  locale: string | null
  onlyCountries: string[] | string | null
  preferredCountries: string[] | string
  searchPlaceholder: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'phoneInput'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_COUNTRY_CHANGE = `countrychange${EVENT_KEY}`

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'phone-input')

const MAX_DIAL_LENGTH = 4
const MIN_DIGITS = 4
const MAX_DIGITS = 15

// A number in the international form starts with `+` or with the prefix 00
const INTERNATIONAL = /^\s*(\+|\D*00)/

const Default: ComponentConfig = {
  autoDetect: true,
  container: null,
  country: 'us',
  countryLabel: 'Country',
  format: true,
  hiddenInput: null,
  locale: null,
  onlyCountries: null,
  preferredCountries: [],
  searchPlaceholder: 'Search…',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  autoDetect: 'boolean',
  container: '(string|element|null)',
  country: 'string',
  countryLabel: 'string',
  format: 'boolean',
  hiddenInput: '(string|null)',
  locale: '(string|null)',
  onlyCountries: '(array|string|null)',
  preferredCountries: '(array|string)',
  searchPlaceholder: 'string',
}

// A list of country codes as an array or as a string like "de,at,ch"
const toCodes = (value: string[] | string): string[] => (Array.isArray(value) ? value : value.split(',')).map((code) => String(code).trim().toLowerCase()).filter(Boolean)

// Servers often write `en_US`, which `Intl` rejects
const toLocale = (value: string): string => {
  try {
    return Intl.getCanonicalLocales(value.replace(/_/g, '-'))[0] ?? 'en'
  } catch {
    return 'en'
  }
}

/**
 * Class definition
 *
 * A telephone `<input>` gets a country picker in front of it. The picker is a
 * Combobox built from a hidden `<select>`; the input itself keeps the national
 * number, and `getNumber()` (or the optional hidden input) gives the full
 * number in the international format.
 */

class PhoneInput extends BaseComponent {
  declare _element: HTMLInputElement
  declare _config: ComponentConfig
  _countries: PhoneCountry[]
  _names: Map<string, string>
  _country: PhoneCountry
  _select: HTMLSelectElement
  _combobox: Combobox
  _wrapper: HTMLElement
  _hidden: HTMLInputElement | null
  _initialCountry: PhoneCountry
  _offFormReset: () => void
  _disabledObserver: MutationObserver
  // The digits the field held after it was last formatted
  _digits: string

  constructor(element: HTMLInputElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._names = new Map()
    this._countries = this._listCountries()
    this._country = this._countries.find((country) => country.iso === this._config.country.toLowerCase()) ?? this._countries[0]
    this._initialCountry = this._country
    this._replaceSavedControls()
    this._hidden = null
    this._digits = ''

    this._select = this._createSelect()
    this._wrapper = this._wrap()
    this._combobox = this._createCombobox()

    if (this._config.hiddenInput) {
      this._hidden = Object.assign(document.createElement('input'), { type: 'hidden', name: this._config.hiddenInput })
      this._wrapper.append(this._hidden)
    }

    this._updateDisabled()
    this._disabledObserver = new MutationObserver(() => this._updateDisabled())
    this._disabledObserver.observe(this._element, { attributeFilter: ['disabled'] })

    this._select.addEventListener('change', this._onCountryChange)
    this._element.addEventListener('input', this._onInput)
    this._offFormReset = onFormReset(
      (form) => form === this._element.form,
      () => {
        this._applyCountry(this._initialCountry)
        this._onInput()
      },
    )

    this._onInput()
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
  // The full number in the international format, e.g. "+48600100200", or an empty string
  getNumber(): string {
    const international = this._internationalDigits()
    if (international !== null) {
      return international ? `+${international}` : ''
    }

    const digits = this._nationalDigits()
    return digits ? `+${this._country.dial}${digits}` : ''
  }

  // Lower-case ISO code of the chosen country
  getCountry(): string {
    return this._country.iso
  }

  getDialCode(): string {
    return this._country.dial
  }

  setCountry(iso: string): void {
    const country = this._countries.find((item) => item.iso === iso.toLowerCase())

    if (country) {
      this._applyCountry(country)
    }
  }

  // Accepts a number with a dial code, e.g. "+48 600 100 200"
  setNumber(number: string): void {
    this._element.value = number
    this._onInput()
  }

  // A quick length check (4 to 15 digits in total), not a full numbering plan check
  isValid(): boolean {
    const international = this._internationalDigits()
    if (international !== null) {
      const { dial } = this._country
      return international.startsWith(dial) && international.length - dial.length >= MIN_DIGITS && international.length <= MAX_DIGITS
    }

    const digits = this._nationalDigits()
    return digits.length >= MIN_DIGITS && this._country.dial.length + digits.length <= MAX_DIGITS
  }

  dispose(): void {
    this._offFormReset()
    this._disabledObserver.disconnect()
    this._select.removeEventListener('change', this._onCountryChange)
    this._element.removeEventListener('input', this._onInput)
    // `dispose(root)` reaches the select before the input, so the picker may be gone already
    if (Combobox.getInstance(this._select) === this._combobox) {
      this._combobox.dispose()
    }

    this._hidden?.remove()
    this._wrapper.replaceWith(this._element)

    super.dispose()
  }

  // Private
  _listCountries(): PhoneCountry[] {
    const only = this._config.onlyCountries === null ? null : toCodes(this._config.onlyCountries)
    const preferred = toCodes(this._config.preferredCountries)
    const locale = toLocale(this._config.locale || document.documentElement.lang)
    let display: Intl.DisplayNames | null

    try {
      display = new Intl.DisplayNames([locale], { type: 'region' })
    } catch {
      display = null
    }

    const allowed = PHONE_COUNTRIES.filter((country) => !only || only.includes(country.iso))
    const countries = allowed.length > 0 ? allowed : [...PHONE_COUNTRIES]

    for (const { iso } of countries) {
      let name = iso.toUpperCase()

      try {
        name = display?.of(name) ?? name
      } catch {
        // keep the code when the browser does not know the region
      }

      this._names.set(iso, name)
    }

    const rank = (iso: string): number => {
      const index = preferred.indexOf(iso)
      return index === -1 ? Number.POSITIVE_INFINITY : index
    }

    return countries.sort((a, b) => {
      const [rankA, rankB] = [rank(a.iso), rank(b.iso)]
      return rankA === rankB ? this._names.get(a.iso)!.localeCompare(this._names.get(b.iso)!, locale) : rankA - rankB
    })
  }

  _createSelect(): HTMLSelectElement {
    const input = this._element
    const size = input.classList.contains('form-control-sm') ? ' form-select-sm' : input.classList.contains('form-control-lg') ? ' form-select-lg' : ''
    const select = document.createElement('select')

    select.className = `form-select${size}`
    select.disabled = input.disabled
    select.setAttribute('aria-label', this._config.countryLabel)

    for (const { iso, dial } of this._countries) {
      const option = Object.assign(document.createElement('option'), { value: iso, textContent: this._names.get(iso), selected: iso === this._country.iso })

      option.dataset.hint = `+${dial}`
      option.dataset.display = `+${dial}`
      option.dataset.customProperties = `<span class='flag flag-xs flag-country-${iso}'></span>`
      select.append(option)
    }

    return select
  }

  // HTML saved while the plugin was running still holds the picker, without an
  // instance. It is built again, with the country that was chosen in it.
  _replaceSavedControls(): void {
    const group = this._element.parentElement
    const wrapper = group?.matches('.phone-input-group') ? group.closest('.phone-input') : null

    if (!wrapper) {
      return
    }

    const toggle = wrapper.querySelector('.combobox-toggle')
    const item = wrapper.querySelector<HTMLElement>('.phone-input-menu .dropdown-item.selected')

    this._country = this._countries.find((country) => country.iso === item?.dataset.bsValue) ?? this._country

    if (toggle) {
      removeSavedControls(toggle)
    }

    wrapper.replaceWith(this._element)
  }

  _wrap(): HTMLElement {
    const wrapper = Object.assign(document.createElement('div'), { className: 'phone-input' })
    const group = Object.assign(document.createElement('div'), { className: 'input-group phone-input-group' })

    this._element.replaceWith(wrapper)
    group.append(this._element)
    wrapper.append(this._select, group)

    return wrapper
  }

  _createCombobox(): Combobox {
    const combobox = new Combobox(this._select, { container: this._config.container, searchPlaceholder: this._config.searchPlaceholder })
    const group = this._element.parentElement!

    group.prepend(combobox._toggle)

    if (combobox._menu.parentElement === this._wrapper) {
      combobox._toggle.after(combobox._menu)
    }

    combobox._menu.classList.add('phone-input-menu')

    return combobox
  }

  _nationalDigits(): string {
    const digits = this._element.value.replace(/\D/g, '')
    return KEEP_ZERO.has(this._country.iso) ? digits : digits.replace(/^0+/, '')
  }

  // The digits of a number still written with its own dial code, which no country in the list took over
  _internationalDigits(): string | null {
    const { value } = this._element
    const prefix = INTERNATIONAL.exec(value)

    if (!prefix || !(this._config.autoDetect || prefix[1] === '+')) {
      return null
    }

    return value.replace(/\D/g, '').slice(prefix[1] === '+' ? 0 : 2)
  }

  _pickCountry(dial: string): PhoneCountry | undefined {
    const candidates = this._countries.filter((country) => country.dial === dial)

    if (candidates.length === 0) {
      return undefined
    }

    return candidates.find((country) => country === this._country) ?? candidates.find((country) => country.iso === countryOfDial(dial)) ?? candidates[0]
  }

  _applyCountry(country: PhoneCountry): void {
    const changed = country !== this._country

    this._country = country
    this._select.value = country.iso
    this._combobox.sync()
    this._formatValue()
    this._updateHidden()

    if (changed) {
      EventHandler.trigger(this._element, EVENT_COUNTRY_CHANGE, { country: country.iso, dialCode: country.dial })
    }
  }

  _updateHidden(): void {
    if (this._hidden) {
      this._hidden.value = this.getNumber()
    }
  }

  // The picker and the hidden field follow the phone field, so a disabled one submits nothing
  _updateDisabled(): void {
    const { disabled } = this._element

    if (this._hidden) {
      this._hidden.disabled = disabled
    }

    if (this._select.disabled !== disabled) {
      this._select.disabled = disabled
      this._combobox.sync()
    }
  }

  _onCountryChange = (): void => {
    const country = this._countries.find((item) => item.iso === this._select.value)

    if (country) {
      this._applyCountry(country)
      // the combobox puts the focus back on its own field right after this event
      queueMicrotask(() => this._element?.focus())
    }
  }

  _onInput = (event?: Event): void => {
    const value = this._element.value

    const prefix = INTERNATIONAL.exec(value)

    if (this._config.autoDetect && prefix) {
      const digits = value.replace(/\D/g, '').slice(prefix[1] === '+' ? 0 : 2)

      for (let length = 1; length <= Math.min(MAX_DIAL_LENGTH, digits.length); length++) {
        const country = this._pickCountry(digits.slice(0, length))

        if (country) {
          const rest = digits.slice(length)

          this._applyCountry(country)
          this._element.value = this._config.format && rest && TRUNK_ZERO.has(country.iso) && !rest.startsWith('0') ? `0${rest}` : rest
          break
        }
      }
    } else if (!this._config.format) {
      const cleaned = value.replace(/[^\d\s\-().]/g, '')

      if (cleaned !== value) {
        this._element.value = cleaned
      }
    }

    this._formatValue((event as InputEvent | undefined)?.inputType === 'deleteContentForward')
    this._updateHidden()
  }

  // Writes the digits in the way people write numbers in the chosen country and keeps the cursor next to the same digit.
  _formatValue(deletesForward = false): void {
    if (!this._config.format) {
      return
    }

    const input = this._element
    const value = input.value

    // a dial code that is still being typed stays as it is
    if (INTERNATIONAL.test(value) && (this._config.autoDetect || value.trimStart().startsWith('+'))) {
      return
    }

    const caret = input.selectionStart ?? value.length
    const digitsBefore = value.slice(0, caret).replace(/\D/g, '').length
    let digits = value.replace(/\D/g, '')

    // Delete in front of a separator removes only the separator, which comes right back, so take the digit after it
    if (deletesForward && digits === this._digits) {
      digits = digits.slice(0, digitsBefore) + digits.slice(digitsBefore + 1)
    }

    this._digits = digits
    const formatted = formatNumber(digits, formatOfCountry(this._country.iso))

    if (formatted === value) {
      return
    }

    input.value = formatted

    if (document.activeElement === input) {
      let position = 0

      for (let seen = 0; position < formatted.length && seen < digitsBefore; position++) {
        seen += /\d/.test(formatted[position]) ? 1 : 0
      }

      input.setSelectionRange(position, position)
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start phone-input-init
registerPlugin(PhoneInput, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end phone-input-init

export default PhoneInput
export type { ComponentConfig as PhoneInputConfig, ComponentConfigInput as PhoneInputConfigInput }
