/**
 * --------------------------------------------------------------------------
 * Bootstrap combobox.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import { flip, offset as offsetMiddleware, shift, type Boundary, type Placement } from '@floating-ui/dom'
import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { eventActionOnPlugin, registerPlugin } from './bootstrap/util/component-functions'
import FloatingUi, { type FloatingConfig } from './bootstrap/util/floating-ui'
import { getElement, getNextActiveElement, isDisabled, isRTL, isVisible } from './bootstrap/util/index'
import { linkPopup, onDialogHide } from './bootstrap/util/popup'
import { DefaultAllowlist, DefaultIconAllowlist, sanitizeHtml } from './bootstrap/util/sanitizer'
import { onFormReset } from './util/form-reset'
import type { DelegatedEvent } from './bootstrap/dom/event-handler'
import type { AllowList, SanitizeFn } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

type ComponentConfig = {
  allowCustom: boolean
  allowList: AllowList
  // A string is Popper's `clippingParents`, kept for v5 markup and mapped to `clippingAncestors`.
  boundary: Exclude<Boundary, string> | string
  clearable: boolean
  clearLabel: string
  container: string | HTMLElement | null
  create: boolean | CreateFunction
  createOnBlur: boolean
  createText: string
  errorText: string
  // A hidden input of the page that takes the value, one input for each value with `multiple`
  input: string | HTMLInputElement | null
  load: LoadFunction | null
  loadDelay: number
  loadingText: string
  maxItems: number | null
  minLength: number
  multiple: boolean
  name: string | null
  noResultsText: string
  offset: number[] | string
  placeholder: string
  placement: string | null
  removeLabel: string
  render: Partial<Record<RenderName, RenderFunction>> | null
  sanitize: boolean
  sanitizeFn: SanitizeFn | null
  search: boolean | null
  searchNormalize: boolean
  searchPlaceholder: string
  separator: string | null
  sortable: boolean
  tagsOverflow: 'count' | 'wrap'
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type ComboboxValue = string | string[] | null

type CreatedOption = { value: string; label?: string } | null

type RenderData = { value: string; label: string; hint: string | null; disabled: boolean; dataset: DOMStringMap }

type RenderFunction = (data: RenderData) => string | Node

type RenderName = 'option' | 'tag' | 'value'

type CreateFunction = (text: string) => CreatedOption | Promise<CreatedOption>

type LoadedOption = { value: string; label?: string; hint?: string; display?: string; customProperties?: string; disabled?: boolean }

type LoadResult = LoadedOption[] | { items: LoadedOption[]; hasMore?: boolean }

type LoadFunction = (query: string, context: { page: number; signal: AbortSignal }) => LoadResult | Promise<LoadResult>

/**
 * Constants
 */

const NAME = 'combobox'
const DATA_KEY = 'bs.combobox'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const ESCAPE_KEY = 'Escape'
const TAB_KEY = 'Tab'
const ARROW_UP_KEY = 'ArrowUp'
const ARROW_DOWN_KEY = 'ArrowDown'
const ARROW_LEFT_KEY = 'ArrowLeft'
const ARROW_RIGHT_KEY = 'ArrowRight'
const HOME_KEY = 'Home'
const END_KEY = 'End'
const ENTER_KEY = 'Enter'
// Safari sends the confirming Enter after `isComposing` is off again, with this code
const KEY_CODE_COMPOSING = 229
const SPACE_KEY = ' '
const BACKSPACE_KEY = 'Backspace'
const DELETE_KEY = 'Delete'

const EVENT_CHANGE = `change${EVENT_KEY}`
const EVENT_CREATE = `create${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SORT = `sort${EVENT_KEY}`
const EVENT_POINTERDOWN = `pointerdown${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_LOAD = `load${EVENT_KEY}`
const EVENT_LOADED = `loaded${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_MOUSEDOWN = `mousedown${EVENT_KEY}`
const EVENT_KEYDOWN = `keydown${EVENT_KEY}`
const EVENT_FOCUSIN = `focusin${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_CLICK_OUTSIDE = `click${EVENT_KEY}.outside`
const EVENT_KEYUP_OUTSIDE = `keyup${EVENT_KEY}.outside`

const CLASS_NAME_SHOW = 'show'
const CLASS_NAME_SELECTED = 'selected'
const CLASS_NAME_FOCUS = 'focus'
const CLASS_NAME_PLACEHOLDER = 'combobox-placeholder'
const CLASS_NAME_TAGS = 'combobox-tags'
const CLASS_NAME_HAS_TAGS = 'combobox-has-tags'
const CLASS_NAME_HAS_INDICATOR = 'combobox-has-indicator'
const CLASS_NAME_TAGS_WRAP = 'combobox-tags-wrap'
const CLASS_NAME_TAG_MORE = 'combobox-tag-more'
const CLASS_NAME_TAG_REMOVE = 'combobox-tag-remove'
const CLASS_NAME_CLEAR = 'combobox-clear'
const CLASS_NAME_CLEARABLE = 'combobox-clearable'
const CLASS_NAME_CONTROL = 'combobox-control'
const CLASS_NAME_ACTIONS = 'combobox-actions'
const CLASS_NAME_SORTABLE = 'combobox-sortable'
const CLASS_NAME_DRAGGING = 'combobox-tag-dragging'
const CLASS_NAME_HIDDEN = 'd-none'
const CLASS_NAME_NATIVE = 'combobox-native'
const CLASS_NAMES_STATE = ['is-valid', 'is-invalid', 'is-valid-lite', 'is-invalid-lite']

const DISALLOWED_ATTRIBUTES = ['allowList', 'load', 'render', 'sanitize', 'sanitizeFn'] as const

// Written by the plugin on the input of the `input` option and on the ones it adds
const ATTRIBUTE_INPUT = 'data-bs-combobox-input'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'combobox')
const SELECTOR_MENU = '.menu'
const SELECTOR_ITEM = `.menu-item${Manipulator.dataSelector('value')}`
const SELECTOR_LIST_CHILD = '.menu-item, .menu-header, .menu-divider'
const SELECTOR_CREATE = '.combobox-create'
const SELECTOR_ACTION_ITEM = `${SELECTOR_ITEM}, ${SELECTOR_CREATE}`
const SELECTOR_VISIBLE_ITEMS = `${SELECTOR_ITEM}:not(.disabled):not(:disabled), ${SELECTOR_CREATE}`
const SELECTOR_ITEM_LABEL = '.menu-item-label, .menu-item-content > span:first-child'
const SELECTOR_ITEM_INDICATOR = '.menu-item-indicator'
const SELECTOR_VALUE = '.combobox-value'
const SELECTOR_TAG = '.combobox-tag'
const SELECTOR_SEARCH_INPUT = '.combobox-search-input'
const SELECTOR_FOCUS_TRAP = '.dialog, .drawer'
const SELECTOR_NO_RESULTS = '.combobox-no-results'

const CHECK_ICON = '<svg xmlns="http://www.w3.org/2000/svg" class="menu-item-check icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5l10 -10" /></svg>'

const getItemAttribute = (item: HTMLElement, name: string): string | null => Manipulator.getAttribute(item, name)

const getItemValue = (item: HTMLElement): string | undefined => getItemAttribute(item, 'value') ?? undefined

let uidCounter = 0

const nextUid = (): string => {
  let uid: string

  do {
    uid = `${NAME}-${++uidCounter}`
  } while (document.getElementById(`${uid}-list`))

  return uid
}

const activeMenus = new WeakSet<Element>()

// The menu of a toggle from saved HTML, which `container` may have moved away
const findSavedMenu = (toggle: Element): HTMLElement | null => {
  const id = toggle.getAttribute('aria-controls')
  const menu = id ? document.getElementById(id)?.closest<HTMLElement>('.combobox-menu') : null

  return menu && !activeMenus.has(menu) ? menu : null
}

// HTML saved while the plugin was running, such as a page from the history cache,
// still holds the controls it built. They have no instance, so new ones replace them.
const removeSavedControls = (toggle: Element): void => {
  // `clearable` and `sortable` wrap the toggle
  const controls = toggle.closest(`.${CLASS_NAME_CONTROL}`) ?? toggle
  const next = controls.nextElementSibling
  const menu = next?.matches('.combobox-menu') ? next : findSavedMenu(toggle)

  menu?.remove()
  controls.remove()
}

const Default: ComponentConfig = {
  allowCustom: false,
  allowList: { ...DefaultIconAllowlist, ...DefaultAllowlist, span: ['style'] },
  boundary: 'clippingParents',
  clearable: false,
  clearLabel: 'Clear',
  container: null,
  create: false,
  createOnBlur: false,
  createText: 'Add "%s"',
  errorText: 'Could not load the results',
  input: null,
  load: null,
  loadDelay: 300,
  loadingText: 'Loading…',
  maxItems: null,
  minLength: 0,
  multiple: false,
  name: null,
  noResultsText: 'No results found',
  offset: [0, 2],
  placeholder: '',
  placement: null,
  removeLabel: 'Remove',
  render: null,
  sanitize: true,
  sanitizeFn: null,
  search: null,
  searchNormalize: false,
  searchPlaceholder: 'Search…',
  separator: null,
  sortable: false,
  tagsOverflow: 'count',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  allowCustom: 'boolean',
  allowList: 'object',
  boundary: '(string|element)',
  clearable: 'boolean',
  clearLabel: 'string',
  container: '(string|element|null)',
  create: '(boolean|function|asyncfunction)',
  createOnBlur: 'boolean',
  createText: 'string',
  errorText: 'string',
  input: '(null|element)',
  load: '(null|function|asyncfunction)',
  loadDelay: 'number',
  loadingText: 'string',
  maxItems: '(number|null)',
  minLength: 'number',
  multiple: 'boolean',
  name: '(string|null)',
  noResultsText: 'string',
  offset: '(array|string)',
  placeholder: 'string',
  placement: '(string|null)',
  removeLabel: 'string',
  render: '(object|null)',
  sanitize: 'boolean',
  sanitizeFn: '(null|function)',
  search: '(boolean|null)',
  searchNormalize: 'boolean',
  searchPlaceholder: 'string',
  separator: '(string|null)',
  sortable: 'boolean',
  tagsOverflow: 'string',
}

/**
 * Class definition
 *
 * Two modes share one implementation. On a `<button>` the items are written in
 * the markup; on a `<select>` the toggle and the menu are built from its
 * `<option>`s and the select stays in the DOM as the real form field.
 */

class Combobox extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _select: HTMLSelectElement | null
  _offFormReset: (() => void) | null
  _offDialogHide: (() => void) | null
  _clearsDefault: boolean
  _initialItems: HTMLElement[]
  _highlighted: HTMLElement | null
  _uid: string
  _toggle: HTMLElement
  _menu: HTMLElement
  _valueDisplay: HTMLElement
  _searchInput: HTMLInputElement | null
  _list: HTMLElement
  _noResults: HTMLElement | null
  _hiddenInput: HTMLInputElement | null
  // The inputs of the other values, next to the one of the `input` option
  _extraInputs: HTMLInputElement[]
  _inputDisabled: boolean
  _inputObserver: MutationObserver | null
  _floatingUi: FloatingUi
  _optionByItem: Map<HTMLElement, HTMLOptionElement>
  _isSyncing: boolean
  _resizeObserver: ResizeObserver | null
  _clear: HTMLElement | null
  _control: HTMLElement | null
  _summary: HTMLElement | null
  _live: HTMLElement | null
  _order: HTMLElement[] = []
  _itemByRemove = new WeakMap<HTMLElement, HTMLElement>()
  _itemByTag = new WeakMap<HTMLElement, HTMLElement>()
  _createItem: HTMLElement | null
  _status: HTMLElement | null
  _loadController: AbortController | null
  _loadTimer: ReturnType<typeof setTimeout> | undefined
  _loadQuery: string
  _loadPage: number
  _hasMore: boolean
  _nextId: number

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._select = this._element instanceof HTMLSelectElement ? this._element : null
    this._offFormReset = null
    this._offDialogHide = null
    this._clearsDefault = false
    this._initialItems = []
    this._highlighted = null
    this._uid = nextUid()
    this._optionByItem = new Map()
    this._hiddenInput = null
    this._extraInputs = []
    this._inputDisabled = false
    this._inputObserver = null
    this._floatingUi = new FloatingUi()
    this._isSyncing = false
    this._resizeObserver = null
    this._nextId = 0

    if (this._select) {
      const saved = this._select.nextElementSibling
      const savedToggle = saved?.matches(`.${CLASS_NAME_CONTROL}`) ? saved.querySelector('.combobox-toggle') : saved
      if (savedToggle?.matches('.combobox-toggle')) {
        removeSavedControls(savedToggle)
        this._select.classList.remove(CLASS_NAME_NATIVE)
      }

      this._toggle = this._createToggle(this._select)
      this._valueDisplay = SelectorEngine.findOne(SELECTOR_VALUE, this._toggle) as HTMLElement
      this._menu = document.createElement('div')
      this._menu.className = 'menu'
      this._list = this._createList()
      this._noResults = null
      this._searchInput = null
      this._buildMenu()
      this._select.after(this._toggle)
      this._toggle.after(this._menu)
    } else {
      this._toggle = this._element
      this._menu = SelectorEngine.next(this._toggle, SELECTOR_MENU)[0] || findSavedMenu(this._toggle) || SelectorEngine.findOne(SELECTOR_MENU, this._toggle.parentNode as Element)
      this._valueDisplay = SelectorEngine.findOne(SELECTOR_VALUE, this._toggle) as HTMLElement
      this._searchInput = SelectorEngine.findOne(SELECTOR_SEARCH_INPUT, this._menu) as HTMLInputElement | null
      this._noResults = SelectorEngine.findOne(SELECTOR_NO_RESULTS, this._menu)
      this._list = this._createList()
      this._createHiddenInput()
    }

    this._menu.classList.add('combobox-menu')
    activeMenus.add(this._menu)
    linkPopup(this._menu, this._toggle)
    this._clear = null
    this._control = null
    this._summary = null
    this._live = null
    this._createItem = null

    if (this._canCreate()) {
      this._createItem = Object.assign(document.createElement('button'), {
        type: 'button',
        className: `menu-item combobox-create ${CLASS_NAME_HIDDEN}`,
        id: `${this._uid}-create`,
        role: 'option',
        ariaSelected: 'false',
      })
      this._list.after(this._createItem)
      this._list.setAttribute('aria-owns', this._createItem.id)
    }

    this._status = null
    this._loadController = null
    this._loadTimer = undefined
    this._loadQuery = ''
    this._loadPage = 0
    this._hasMore = false

    if (this._config.load) {
      this._status = Object.assign(document.createElement('div'), { className: `combobox-status ${CLASS_NAME_HIDDEN}`, role: 'status' })
      this._menu.append(this._status)
      this._list.addEventListener('scroll', this._loadMore)
    }

    if (this._config.clearable || this._isSortable()) {
      this._createControl()
    }

    const container = this._config.container ? getElement(this._config.container) : null
    container?.append(this._menu)

    this._setAriaAttributes()
    this._syncInitialSelection()
    this._initialItems = this._getSelectedItems()
    this._addEventListeners()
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
  toggle(): void {
    if (this._isShown()) {
      this.hide()
    } else {
      this.show()
    }
  }

  show(): void {
    if (isDisabled(this._toggle) || this._isShown()) {
      return
    }

    if (EventHandler.trigger(this._element, EVENT_SHOW)?.defaultPrevented) {
      return
    }

    this._menu.style.minWidth = ''
    this._menu.style.minWidth = `${Math.max(Number.parseFloat(getComputedStyle(this._menu).minWidth) || 0, this._toggle.offsetWidth)}px`
    this._floatingUi.calculate(this._toggle, this._menu, this._getFloatingConfig())

    this._menu.classList.add(CLASS_NAME_SHOW)
    this._toggle.classList.add(CLASS_NAME_SHOW)
    this._toggle.setAttribute('aria-expanded', 'true')

    if (this._searchInput) {
      this._searchInput.value = ''
    }

    if (this._searchInput || this._config.load) {
      this._search('')
    }

    this._placeMenu()

    this._searchInput?.focus()
    this._scrollToSelected()
    this._addOutsideListeners()
    EventHandler.trigger(this._element, EVENT_SHOWN)
  }

  hide(): void {
    if (!this._isShown()) {
      return
    }

    if (EventHandler.trigger(this._element, EVENT_HIDE)?.defaultPrevented) {
      return
    }

    this._floatingUi.stop()
    this._highlight(null)
    this._cancelLoad()

    this._menu.classList.remove(CLASS_NAME_SHOW)
    this._toggle.classList.remove(CLASS_NAME_SHOW)
    this._toggle.setAttribute('aria-expanded', 'false')

    this._removeOutsideListeners()
    EventHandler.trigger(this._element, EVENT_HIDDEN)
  }

  update(): void {
    this._floatingUi.update()
  }

  // Re-reads the chosen option of the `<select>` without rebuilding the menu.
  sync(): void {
    this._syncInitialSelection()
  }

  // Rebuilds the menu from the `<select>` after its options changed, or re-reads its value after it was set from code.
  // Without a `<select>` it re-reads the items written in the markup.
  refresh(): void {
    if (this._select) {
      this._buildMenu()
    } else {
      this._list.append(...SelectorEngine.children(this._menu, SELECTOR_LIST_CHILD))

      for (const item of SelectorEngine.find(SELECTOR_ITEM, this._menu)) {
        item.setAttribute('aria-selected', String(item.classList.contains(CLASS_NAME_SELECTED)))
      }

      this._setAriaAttributes()
    }

    this._syncInitialSelection()

    // The items may be new: filter them again and drop the highlight of an old one.
    this._filterItems(this._searchInput?.value ?? '')
  }

  clear(): void {
    this.setValue(null)
  }

  // Selects one more value. Returns its item, or `null` when nothing was selected.
  add(value: string): HTMLElement | null {
    const existing = this._findItem(value)

    if (isDisabled(this._toggle) || this._isFull() || (existing ? isDisabled(existing) || existing.classList.contains(CLASS_NAME_SELECTED) : !this._config.allowCustom || !value.trim())) {
      return null
    }

    const item = existing ?? this._addOption(value, value)

    if (!item) {
      return null
    }

    this._setSelected(item)

    // A `change` listener may have disposed the instance
    return this._element ? item : null
  }

  // Takes a value, its item or its tag. Returns whether the value was removed.
  remove(value: string | HTMLElement): boolean {
    const item = typeof value === 'string' ? this._findItem(value) : (this._itemByTag.get(value) ?? value)

    if (!item || isDisabled(this._toggle) || isDisabled(item) || !this._getSelectedItems().includes(item)) {
      return false
    }

    this._removeItem(item)
    return true
  }

  focus(): void {
    this._toggle.focus()
  }

  // The value as a list, also when only one can be chosen
  getValues(): string[] {
    return this._getSelectedItems().map((item) => getItemValue(item)!)
  }

  getValue(): ComboboxValue {
    const values = this.getValues()

    return this._config.multiple ? values : (values[0] ?? null)
  }

  setValue(value: ComboboxValue, { silent = false }: { silent?: boolean } = {}): void {
    const { maxItems, multiple } = this._config
    const values = new Set((value === null ? [] : [value]).flat().map(String))
    const limit = multiple ? (maxItems ?? Infinity) : 1
    const items = SelectorEngine.find(SELECTOR_ITEM, this._menu)
    const selected = items.filter((item) => values.has(getItemValue(item)!)).slice(0, limit)
    const list = [...values]
    const order = [...selected].sort((a, b) => list.indexOf(getItemValue(a)!) - list.indexOf(getItemValue(b)!))
    const current = this._getSelectedItems()

    if (items.every((item) => item.classList.contains(CLASS_NAME_SELECTED) === selected.includes(item)) && (!this._isSortable() || order.every((item, index) => item === current[index]))) {
      return
    }

    this._order = order

    for (const item of items) {
      item.classList.toggle(CLASS_NAME_SELECTED, selected.includes(item))
      item.setAttribute('aria-selected', String(selected.includes(item)))
    }

    this._commit(selected[0] ?? null, silent)
  }

  dispose(): void {
    this._floatingUi.stop()
    this._cancelLoad()
    this._list.removeEventListener('scroll', this._loadMore)
    this._status?.remove()
    this._highlight(null)
    this._menu.classList.remove(CLASS_NAME_SHOW)
    this._toggle.classList.remove(CLASS_NAME_SHOW)
    this._toggle.setAttribute('aria-expanded', 'false')
    this._removeOutsideListeners()
    this._offFormReset?.()
    this._disposeHiddenInput()

    EventHandler.off(this._menu, EVENT_KEY)
    EventHandler.off(this._toggle, EVENT_KEY)
    this._searchInput?.removeEventListener('input', this._onSearchInput)
    this._searchInput?.removeEventListener('compositionend', this._onSearchInput)
    this._searchInput?.removeEventListener('paste', this._onPaste)
    this._searchInput?.removeEventListener('blur', this._onSearchBlur)
    this._resizeObserver?.disconnect()
    activeMenus.delete(this._menu)

    this._createItem?.remove()
    this._list.removeAttribute('aria-owns')
    this._toggle.classList.remove(CLASS_NAME_CLEARABLE)
    this._control?.replaceWith(this._toggle)

    if (this._select) {
      this._select.removeEventListener('change', this._onNativeChange)
      this._select.removeEventListener('focus', this._onNativeFocus)
      this._select.classList.remove(CLASS_NAME_NATIVE)
      this._select.removeAttribute('aria-hidden')
      this._select.removeAttribute('tabindex')
      this._toggle.remove()
      this._menu.remove()
    } else if (this._config.container) {
      // Back next to the toggle, where a new instance looks for it
      this._menu.remove()
      this._toggle.after(this._menu)
    }

    super.dispose()
  }

  // Private
  _getConfig(config?: ComponentConfigInput): ComponentConfig {
    const merged: Record<string, unknown> = this._mergeConfigObj(config, this._element)

    for (const name of DISALLOWED_ATTRIBUTES) {
      merged[name] = config?.[name] ?? Default[name]
    }

    if (merged.input) {
      const input = getElement(merged.input)

      if (!(input instanceof HTMLInputElement) || input.type !== 'hidden') {
        throw new TypeError(`${NAME.toUpperCase()}: Option "input" must reference a hidden input.`)
      }

      merged.input = input
    }

    this._typeCheckConfig(merged)
    return merged as ComponentConfig
  }

  // A long menu opens at the chosen item instead of at the top.
  _scrollToSelected(): void {
    const [selected] = this._getSelectedItems()

    if (selected && this._list.scrollHeight > this._list.clientHeight) {
      this._list.scrollTop = Math.max(0, selected.offsetTop - (this._list.clientHeight - selected.offsetHeight) / 2)
    }
  }

  // The items sit in their own wrapper, so only the list scrolls and the search field stays in place above it.
  _createList(): HTMLElement {
    const existing = SelectorEngine.findOne('.combobox-list', this._menu)

    if (existing) {
      return existing
    }

    const list = Object.assign(document.createElement('div'), { className: 'combobox-list' })
    const search = this._searchInput?.closest('.combobox-search')

    for (const child of Array.from(this._menu.children)) {
      if (child !== search && child !== this._noResults) {
        list.append(child)
      }
    }

    this._menu.insertBefore(list, this._noResults)

    return list
  }

  _isShown(): boolean {
    return this._menu.classList.contains(CLASS_NAME_SHOW)
  }

  _isMultipleTags(): boolean {
    return this._select !== null && this._config.multiple
  }

  // Floating UI parks the menu at the top of its offset parent and places it in a microtask. Put it next to
  // the toggle now, or the browser scrolls the page to the parked menu when the search field or an item takes focus.
  _placeMenu(): void {
    const toggle = this._toggle.getBoundingClientRect()
    const menu = this._menu.getBoundingClientRect()
    const fitsBelow = toggle.bottom + menu.height <= document.documentElement.clientHeight
    const top = fitsBelow || toggle.top < menu.height ? toggle.bottom : toggle.top - menu.height

    this._menu.style.top = `${top - menu.top}px`
    this._menu.style.left = `${toggle.left - menu.left}px`
  }

  _getFloatingConfig(): FloatingConfig {
    const { container, offset, placement } = this._config
    const boundary = FloatingUi.getBoundary(this._config.boundary)

    return {
      placement: (placement || (isRTL() ? 'bottom-end' : 'bottom-start')) as Placement,
      strategy: container ? 'fixed' : 'absolute',
      middleware: [offsetMiddleware(FloatingUi.parseOffset(offset, this._toggle)), flip({ boundary }), shift({ boundary })],
    }
  }

  _createToggle(select: HTMLSelectElement): HTMLElement {
    const multiple = select.multiple
    const toggle = document.createElement('button')

    toggle.type = 'button'
    toggle.className = `${select.className} form-select combobox-toggle`
    toggle.append(Object.assign(document.createElement('span'), { className: 'combobox-value' }))

    if (select.disabled) {
      toggle.disabled = true
    }

    const label = select.id ? document.querySelector(`label[for="${CSS.escape(select.id)}"]`) : null

    if (label) {
      label.id ||= `${select.id}-label`
      toggle.setAttribute('aria-labelledby', label.id)
    } else if (select.hasAttribute('aria-label')) {
      toggle.setAttribute('aria-label', select.getAttribute('aria-label')!)
    }

    select.classList.add(CLASS_NAME_NATIVE)
    select.tabIndex = -1
    select.setAttribute('aria-hidden', 'true')

    const emptyOption = Array.from(select.options).find((option) => option.value === '')
    this._config.multiple = multiple
    this._config.placeholder ||= select.dataset.placeholder || ''

    this._clearsDefault = this._config.placeholder !== '' && !multiple
    this._clearDefaultSelection()

    this._config.placeholder ||= emptyOption?.textContent?.trim() || ''

    return toggle
  }

  // A single `<select>` always picks its first enabled option. With a placeholder, that default is cleared; a value set from code is kept.
  _clearDefaultSelection(): void {
    const select = this._select!
    const options = Array.from(select.options)

    if (!this._clearsDefault || options.some((option) => option.defaultSelected)) {
      return
    }

    const first = options.findIndex((option) => !option.disabled && !(option.parentElement as HTMLOptGroupElement | null)?.disabled)

    if (select.selectedIndex === first) {
      select.selectedIndex = -1
    }
  }

  _buildMenu(): void {
    const select = this._select!

    for (const element of SelectorEngine.find(`${SELECTOR_ITEM}, .menu-header`, this._list)) {
      element.remove()
    }

    this._optionByItem.clear()

    for (const child of Array.from(select.children)) {
      if (child instanceof HTMLOptGroupElement) {
        this._list.append(Object.assign(document.createElement('div'), { className: 'menu-header', textContent: child.label }))

        for (const option of Array.from(child.children)) {
          this._appendOption(option as HTMLOptionElement, child.disabled)
        }
      } else if (child instanceof HTMLOptionElement) {
        this._appendOption(child, false)
      }
    }

    if (!this._searchInput && this._config.search !== false) {
      this._createSearch()
    }
  }

  _appendOption(option: HTMLOptionElement, groupDisabled: boolean): void {
    if (option.value === '') {
      return
    }

    const item = document.createElement('button')
    item.type = 'button'
    item.className = 'menu-item'
    item.dataset.bsValue = option.value
    item.disabled = option.disabled || groupDisabled
    this._optionByItem.set(item, option)

    if (option.dataset.display) {
      item.dataset.bsDisplay = option.dataset.display
    }

    const rendered = this._render('option', item)

    if (rendered) {
      item.append(...rendered)
    } else {
      const custom = option.dataset.customProperties

      if (custom) {
        const indicator = document.createElement('span')
        indicator.className = 'menu-item-indicator'
        indicator.innerHTML = this._sanitize(custom)
        item.append(indicator)
      }

      item.append(Object.assign(document.createElement('span'), { className: 'menu-item-label', textContent: option.textContent }))

      if (option.dataset.hint) {
        item.append(Object.assign(document.createElement('span'), { className: 'menu-item-hint', textContent: option.dataset.hint }))
      }
    }

    item.insertAdjacentHTML('beforeend', CHECK_ICON)

    this._list.append(item)
  }

  _render(name: RenderName, item: HTMLElement): Node[] | null {
    const render = this._config.render?.[name]

    if (!render) {
      return null
    }

    const option = this._optionByItem.get(item)
    const rendered = render({
      value: getItemValue(item)!,
      label: this._getItemLabel(item),
      hint: option ? (option.dataset.hint ?? null) : (SelectorEngine.findOne('.menu-item-hint', item)?.textContent ?? null),
      disabled: isDisabled(item),
      dataset: (option ?? item).dataset,
    })

    if (typeof rendered !== 'string') {
      return [rendered]
    }

    const template = document.createElement('template')

    template.innerHTML = this._sanitize(rendered)
    return Array.from(template.content.childNodes)
  }

  _sanitize(html: string): string {
    const { allowList, sanitize, sanitizeFn } = this._config

    return sanitize ? sanitizeHtml(html, allowList, sanitizeFn ?? undefined) : html
  }

  _createSearch(): void {
    const wrapper = Object.assign(document.createElement('div'), { className: 'combobox-search' })
    const input = Object.assign(document.createElement('input'), {
      type: 'text',
      className: 'form-control form-control-sm combobox-search-input',
      placeholder: this._config.searchPlaceholder,
      autocomplete: 'off',
    })
    input.setAttribute('aria-label', this._config.searchPlaceholder)
    wrapper.append(input)
    this._menu.prepend(wrapper)

    this._noResults = Object.assign(document.createElement('div'), {
      className: `combobox-no-results ${CLASS_NAME_HIDDEN}`,
      textContent: this._config.noResultsText,
    })
    this._menu.append(this._noResults)
    this._searchInput = input
    input.addEventListener('input', this._onSearchInput)
  }

  _setAriaAttributes(): void {
    const toggle = this._toggle
    const list = this._list

    list.id ||= `${this._uid}-list`
    list.setAttribute('role', 'listbox')
    this._menu.removeAttribute('role')

    toggle.setAttribute('role', 'combobox')
    toggle.setAttribute('aria-haspopup', 'listbox')
    toggle.setAttribute('aria-expanded', String(this._isShown()))
    toggle.setAttribute('aria-controls', list.id)

    for (const name of ['aria-labelledby', 'aria-label']) {
      const value = toggle.getAttribute(name)

      if (value) {
        list.setAttribute(name, value)
      }
    }

    if (this._config.multiple) {
      list.setAttribute('aria-multiselectable', 'true')
    }

    if (this._select) {
      this._toggleAttribute(toggle, 'aria-required', this._select.required)
      this._toggleAttribute(toggle, 'aria-invalid', this._select.matches('.is-invalid, .is-invalid-lite'))
    }

    if (this._searchInput) {
      this._searchInput.setAttribute('role', 'combobox')
      this._searchInput.setAttribute('aria-expanded', 'true')
      this._searchInput.setAttribute('aria-controls', list.id)
      this._searchInput.setAttribute('aria-autocomplete', 'list')
    }

    this._noResults?.setAttribute('role', 'status')

    let header: HTMLElement | null = null

    for (const element of SelectorEngine.find(`.menu-header, ${SELECTOR_ITEM}`, list)) {
      if (element.matches('.menu-header')) {
        element.id ||= `${this._uid}-group-${this._nextId++}`
        element.setAttribute('role', 'presentation')
        header = element
        continue
      }

      element.id ||= `${this._uid}-option-${this._nextId++}`
      element.setAttribute('role', 'option')

      if (!element.hasAttribute('aria-selected')) {
        element.setAttribute('aria-selected', String(element.classList.contains(CLASS_NAME_SELECTED)))
      }

      if (element.hasAttribute('disabled')) {
        element.setAttribute('aria-disabled', 'true')
      }

      if (header) {
        element.setAttribute('aria-describedby', header.id)
      }
    }
  }

  _toggleAttribute(element: HTMLElement, name: string, on: boolean): void {
    if (on) {
      element.setAttribute(name, 'true')
    } else {
      element.removeAttribute(name)
    }
  }

  _createHiddenInput(): void {
    const { input, name } = this._config

    if (input) {
      this._hiddenInput = input as HTMLInputElement
      this._restoreSavedInput(this._hiddenInput)
      this._inputDisabled = this._hiddenInput.disabled
      this._inputObserver = new MutationObserver((records) => {
        this._readInputDisabled(records)
        this._updateHiddenInput()
      })
      this._inputObserver.observe(this._toggle, { attributeFilter: ['class', 'disabled'] })
      this._inputObserver.observe(this._hiddenInput, { attributeFilter: ['disabled'] })
      return
    }

    if (!name) {
      return
    }

    const saved = this._toggle.previousElementSibling
    if (saved instanceof HTMLInputElement && saved.type === 'hidden' && saved.name === name) {
      this._hiddenInput = saved
      return
    }

    this._hiddenInput = document.createElement('input')
    this._hiddenInput.type = 'hidden'
    this._hiddenInput.name = name
    this._toggle.before(this._hiddenInput)
  }

  // Saved HTML holds the inputs of the other values, and the state this plugin gave to the first one
  _restoreSavedInput(input: HTMLInputElement): void {
    if (input.hasAttribute(ATTRIBUTE_INPUT)) {
      input.disabled = input.getAttribute(ATTRIBUTE_INPUT) === 'disabled'
    }

    while (input.nextElementSibling?.getAttribute(ATTRIBUTE_INPUT) === 'extra') {
      input.nextElementSibling.remove()
    }
  }

  // The page can turn its own input off and on
  _readInputDisabled(records: MutationRecord[]): void {
    if (records.some((record) => record.target === this._hiddenInput)) {
      this._inputDisabled = this._hiddenInput!.disabled
    }
  }

  _disposeHiddenInput(): void {
    this._readInputDisabled(this._inputObserver?.takeRecords() ?? [])
    this._inputObserver?.disconnect()

    for (const extra of this._extraInputs) {
      extra.remove()
    }

    if (this._config.input && this._hiddenInput) {
      this._hiddenInput.disabled = this._inputDisabled
      this._hiddenInput.removeAttribute(ATTRIBUTE_INPUT)
    } else {
      this._hiddenInput?.remove()
    }

    this._hiddenInput = null
  }

  _syncInitialSelection(): void {
    if (this._select) {
      for (const [item, option] of this._optionByItem) {
        const selected = option.selected && option.value !== ''
        item.classList.toggle(CLASS_NAME_SELECTED, selected)
        item.setAttribute('aria-selected', String(selected))
      }

      this._setAriaAttributes()
      ;(this._toggle as HTMLButtonElement).disabled = this._select.disabled

      for (const className of CLASS_NAMES_STATE) {
        this._toggle.classList.toggle(className, this._select.classList.contains(className))
      }
    }

    this._updateToggleText()
    this._updateHiddenInput()
  }

  _onNativeChange = (): void => {
    if (!this._isSyncing) {
      this._syncInitialSelection()
    }
  }

  _onNativeFocus = (): void => {
    this._toggle.focus()
  }

  _onSearchInput = (event: Event): void => {
    const input = this._searchInput!
    const { loadDelay, separator } = this._config

    if (separator && this._canCreate() && input.value.includes(separator) && !(event as InputEvent).isComposing) {
      const parts = input.value.split(separator)

      // The text after the last separator is still being typed
      input.value = parts.pop()!
      this._addTexts(parts)
    }

    // A `change` listener may have disposed the instance
    if (this._element) {
      this._search(input.value, loadDelay)
    }
  }

  _onPaste = (event: ClipboardEvent): void => {
    const { separator } = this._config
    const text = event.clipboardData?.getData('text') ?? ''

    if (separator && this._canCreate() && text.includes(separator)) {
      event.preventDefault()
      this._addTexts(text.split(separator))
    }
  }

  _onSearchBlur = (event: FocusEvent): void => {
    // The field keeps the focus when the user goes to another window
    if (!this._menu.contains(event.relatedTarget as Node | null) && document.activeElement !== this._searchInput) {
      this._addSearchText()
    }
  }

  // The text left in the search field becomes a value when the user moves on
  _addSearchText(): void {
    const text = this._searchInput?.value

    if (text?.trim() && this._config.createOnBlur && this._canCreate() && this._isShown()) {
      this._searchInput!.value = ''
      this._addTexts([text])

      if (this._element) {
        this._search('')
      }
    }
  }

  _addTexts(texts: string[]): void {
    for (const text of texts.map((part) => part.trim())) {
      // A `change` listener may have disposed the instance
      if (!text || !this._element) {
        continue
      }

      // As in the menu, the label of an item stands for that item
      const query = this._normalizeText(text.toLowerCase())
      const item = SelectorEngine.find(SELECTOR_ITEM, this._list).find((element) => this._normalizeText(this._getItemLabel(element).toLowerCase()) === query)

      if (item) {
        this.add(getItemValue(item)!)
      } else {
        void this._create(text, false)
      }
    }
  }

  _search(query: string, delay = 0): void {
    if (!this._config.load) {
      this._filterItems(query)
      return
    }

    this._cancelLoad()
    this._loadTimer = setTimeout(() => void this._load(query.trim()), delay)
  }

  _cancelLoad(): void {
    clearTimeout(this._loadTimer)
    this._loadController?.abort()
    this._loadController = null
    this._setStatus(null)
  }

  _setStatus(text: string | null): void {
    if (this._status) {
      this._status.textContent = text
      this._status.classList.toggle(CLASS_NAME_HIDDEN, text === null)
    }
  }

  async _load(query: string, page = 1): Promise<void> {
    const { load, minLength } = this._config
    const controller = new AbortController()

    this._cancelLoad()
    this._loadQuery = query

    if (query.length < minLength) {
      this._hasMore = false
      this._setLoadedItems([], true)
      this._filterItems(query)
      return
    }

    if (EventHandler.trigger(this._element, EVENT_LOAD, { query, page })?.defaultPrevented) {
      return
    }

    this._loadController = controller
    this._noResults?.classList.add(CLASS_NAME_HIDDEN)
    this._setStatus(this._config.loadingText)

    let result: LoadResult

    try {
      result = await load!(query, { page, signal: controller.signal })
    } catch {
      if (this._loadController === controller) {
        this._loadController = null
        this._setStatus(this._config.errorText)
      }

      return
    }

    if (this._loadController !== controller) {
      return
    }

    const items = Array.isArray(result) ? result : result.items

    this._loadController = null
    this._loadPage = page
    this._hasMore = !Array.isArray(result) && result.hasMore === true
    this._setStatus(null)
    this._setLoadedItems(items, page === 1)
    this._filterItems(query)
    EventHandler.trigger(this._element, EVENT_LOADED, { query, page, items })
    this._loadMore()
  }

  _loadMore = (): void => {
    const list = this._list

    if (this._hasMore && !this._loadController && this._isShown() && list.scrollTop + list.clientHeight >= list.scrollHeight - 32) {
      void this._load(this._loadQuery, this._loadPage + 1)
    }
  }

  // Chosen items that are not in the new results stay in the menu, hidden, so the value and the tags keep them.
  _setLoadedItems(options: LoadedOption[], replace: boolean): void {
    const items = new Map(SelectorEngine.find(SELECTOR_ITEM, this._list).map((item) => [getItemValue(item), item]))

    if (replace) {
      for (const header of SelectorEngine.find('.menu-header', this._list)) {
        header.remove()
      }

      for (const item of items.values()) {
        if (item.classList.contains(CLASS_NAME_SELECTED)) {
          item.classList.add(CLASS_NAME_HIDDEN)
        } else {
          this._optionByItem.get(item)?.remove()
          this._optionByItem.delete(item)
          item.remove()
        }
      }
    }

    for (const data of options) {
      const value = String(data.value)
      const existing = items.get(value)

      if (existing?.isConnected) {
        existing.classList.remove(CLASS_NAME_HIDDEN)
        this._list.append(existing)
        continue
      }

      if (!value) {
        continue
      }

      const option = new Option(data.label ?? value, value)

      option.disabled = data.disabled === true

      for (const name of ['hint', 'display', 'customProperties'] as const) {
        if (data[name]) {
          option.dataset[name] = data[name]
        }
      }

      this._select?.append(option)
      this._appendOption(option, false)
      items.set(value, this._list.lastElementChild as HTMLElement)
    }

    this._syncOptions()
    this._setAriaAttributes()
  }

  _syncOptions(): void {
    if (!this._select) {
      return
    }

    for (const [element, option] of this._optionByItem) {
      option.selected = element.classList.contains(CLASS_NAME_SELECTED)
    }

    if (this._getSelectedItems().length === 0) {
      this._select.value = ''
    }

    if (this._isSortable()) {
      this._orderOptions()
    }
  }

  _addEventListeners(): void {
    EventHandler.on(this._menu, EVENT_CLICK, SELECTOR_ACTION_ITEM, (event: DelegatedEvent<MouseEvent>) => {
      const item = event.delegateTarget

      if (isDisabled(item)) {
        return
      }

      event.preventDefault()
      this._selectItem(item)
    })

    EventHandler.on(this._toggle, EVENT_KEYDOWN, (event: KeyboardEvent) => this._handleToggleKeydown(event))
    EventHandler.on(this._menu, EVENT_KEYDOWN, (event: KeyboardEvent) => this._handleMenuKeydown(event))
    EventHandler.on(this._menu, EVENT_FOCUSIN, SELECTOR_ITEM, () => this._highlight(null))

    // A menu moved out of a dialog would lose the focus to the focus trap of the dialog
    EventHandler.on(this._menu, EVENT_FOCUSIN, (event: FocusEvent) => {
      const trap = this._toggle.closest(SELECTOR_FOCUS_TRAP)

      if (trap && !trap.contains(this._menu)) {
        event.stopPropagation()
      }
    })

    this._searchInput?.addEventListener('input', this._onSearchInput)

    if (this._config.separator) {
      this._searchInput?.addEventListener('compositionend', this._onSearchInput)
      this._searchInput?.addEventListener('paste', this._onPaste)
    }

    if (this._config.createOnBlur) {
      this._searchInput?.addEventListener('blur', this._onSearchBlur)
      // Safari does not focus a clicked button, so the blur would not tell that the focus stays in the menu
      EventHandler.on(this._menu, EVENT_MOUSEDOWN, SELECTOR_ACTION_ITEM, (event: MouseEvent) => event.preventDefault())
    }

    if (this._config.multiple && typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._layoutValue())
      this._resizeObserver.observe(this._valueDisplay)
    }

    if (this._select) {
      this._select.addEventListener('change', this._onNativeChange)
      this._select.addEventListener('focus', this._onNativeFocus)
      this._offFormReset = onFormReset(
        (form) => form === this._select!.form,
        () => {
          this._clearDefaultSelection()
          this._syncInitialSelection()
        },
      )
    }

    if (this._select) {
      EventHandler.on(this._toggle, EVENT_CLICK, () => this.toggle())
    } else {
      this._offFormReset = onFormReset(
        (form) => form === (this._hiddenInput?.form ?? this._toggle.closest('form')),
        () => this._restoreInitialSelection(),
      )
    }
  }

  // The items written in the markup are not form fields, so a form reset leaves them as they are
  _restoreInitialSelection(): void {
    for (const item of SelectorEngine.find(SELECTOR_ITEM, this._menu)) {
      const selected = this._initialItems.includes(item)
      item.classList.toggle(CLASS_NAME_SELECTED, selected)
      item.setAttribute('aria-selected', String(selected))
    }

    this._syncInitialSelection()
  }

  _createControl(): void {
    const toggle = this._toggle
    const control = Object.assign(document.createElement('div'), { className: CLASS_NAME_CONTROL })
    const sizes = Array.from(toggle.classList).filter((name) => name.startsWith('form-select'))
    const actions = Object.assign(document.createElement('div'), { className: [CLASS_NAME_ACTIONS, ...sizes].join(' ') })

    this._control = control
    toggle.before(control)
    control.append(toggle, actions)

    if (this._isMultipleTags()) {
      this._summary = Object.assign(document.createElement('span'), { className: 'visually-hidden' })
      toggle.append(this._summary)
      actions.append(this._valueDisplay)
    }

    if (this._config.clearable) {
      this._clear = this._createCloseButton(CLASS_NAME_CLEAR, this._config.clearLabel)
      toggle.classList.add(CLASS_NAME_CLEARABLE)
      actions.append(this._clear)
    }

    if (this._isSortable()) {
      this._live = Object.assign(document.createElement('span'), { className: 'visually-hidden', ariaLive: 'polite' })
      control.classList.add(CLASS_NAME_SORTABLE)
      control.append(this._live)
      this._valueDisplay.setAttribute('role', 'list')
      EventHandler.on(actions, EVENT_KEYDOWN, SELECTOR_TAG, (event: DelegatedEvent<KeyboardEvent>) => this._handleTagKeydown(event))
      EventHandler.on(actions, EVENT_POINTERDOWN, SELECTOR_TAG, (event: DelegatedEvent<PointerEvent>) => this._handleTagPointerdown(event))
    }

    actions.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button')

      if (!button) {
        return
      }

      if (button === this._clear) {
        this.clear()
      } else {
        this._removeItem(this._itemByRemove.get(button))
      }

      this._toggle.focus()
    })
  }

  _isSortable(): boolean {
    return this._config.sortable && this._isMultipleTags() && this._config.tagsOverflow === 'wrap'
  }

  _handleTagKeydown(event: DelegatedEvent<KeyboardEvent>): void {
    const { key } = event
    const horizontal = key === ARROW_LEFT_KEY || key === ARROW_RIGHT_KEY

    if (!event.altKey || !(horizontal || key === ARROW_UP_KEY || key === ARROW_DOWN_KEY) || isDisabled(this._toggle)) {
      return
    }

    event.preventDefault()

    const item = this._itemByTag.get(event.delegateTarget)!
    const forward = horizontal ? (key === ARROW_RIGHT_KEY) !== isRTL() : key === ARROW_DOWN_KEY
    const order = this._getSelectedItems()
    const from = order.indexOf(item)
    const to = Math.max(0, Math.min(order.length - 1, from + (forward ? 1 : -1)))

    if (from === to) {
      return
    }

    order.splice(to, 0, ...order.splice(from, 1))
    this._setOrder(order)
    this._live!.textContent = `${this._getItemLabel(item)}, position ${to + 1} of ${order.length}`
    SelectorEngine.find(SELECTOR_TAG, this._valueDisplay)[to].focus()
  }

  // The dragged tag is moved in the DOM while the pointer travels; the order is read back from the tags on release.
  _handleTagPointerdown(event: DelegatedEvent<PointerEvent>): void {
    const tag = event.delegateTarget
    const { clientX, clientY } = event
    let dragging = false

    if (event.button !== 0 || (event.target as HTMLElement).closest('button') || isDisabled(this._toggle)) {
      return
    }

    const move = (moveEvent: PointerEvent): void => {
      if (!dragging && Math.hypot(moveEvent.clientX - clientX, moveEvent.clientY - clientY) < 4) {
        return
      }

      dragging = true
      tag.classList.add(CLASS_NAME_DRAGGING)

      const target = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY)?.closest<HTMLElement>(SELECTOR_TAG)

      if (!target || target === tag || target.parentElement !== tag.parentElement) {
        return
      }

      const rect = target.getBoundingClientRect()
      const after = moveEvent.clientX > rect.left + rect.width / 2 !== isRTL()

      if ((after ? target.nextElementSibling : target.previousElementSibling) !== tag) {
        target[after ? 'after' : 'before'](tag)
      }
    }

    const end = (endEvent: PointerEvent): void => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', end)
      document.removeEventListener('pointercancel', end)

      if (!this._menu) {
        return
      }

      if (!dragging) {
        if (endEvent.type === 'pointerup') {
          this.toggle()
        }

        return
      }

      const order = SelectorEngine.find(SELECTOR_TAG, this._valueDisplay).map((element) => this._itemByTag.get(element)!)

      if (endEvent.type === 'pointerup' && order.some((item, index) => item !== this._order[index])) {
        this._setOrder(order)
      } else {
        this._updateToggleText()
      }
    }

    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', end)
    document.addEventListener('pointercancel', end)
  }

  _setOrder(order: HTMLElement[]): void {
    this._order = order
    this._commit(null)
    EventHandler.trigger(this._element, EVENT_SORT, { value: order.map((item) => getItemValue(item)) })
  }

  // Puts the chosen `<option>`s in the order of the tags, in the places they already take, so the form sends the values in that order.
  _orderOptions(): void {
    const options = this._getSelectedItems().map((item) => this._optionByItem.get(item)!)
    const slots = [...options].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))

    if (slots.every((option, index) => option === options[index])) {
      return
    }

    const markers = slots.map((option) => {
      const marker = document.createComment('')

      option.replaceWith(marker)
      return marker
    })

    for (const [index, marker] of markers.entries()) {
      marker.replaceWith(options[index])
    }
  }

  _onOutsideClick = (event: MouseEvent): void => {
    const path = event.composedPath()

    if (!path.includes(this._control ?? this._toggle) && !path.includes(this._menu)) {
      this.hide()
    }
  }

  _onOutsideKeyup = (event: KeyboardEvent): void => {
    if (event.key === TAB_KEY && !this._menu.contains(document.activeElement) && document.activeElement !== this._toggle) {
      this.hide()
    }
  }

  _addOutsideListeners(): void {
    EventHandler.on(document, EVENT_CLICK_OUTSIDE, this._onOutsideClick)
    EventHandler.on(document, EVENT_KEYUP_OUTSIDE, this._onOutsideKeyup)
    this._offDialogHide = onDialogHide(this._toggle, () => this.hide())
  }

  _removeOutsideListeners(): void {
    EventHandler.off(document, EVENT_CLICK_OUTSIDE, this._onOutsideClick)
    EventHandler.off(document, EVENT_KEYUP_OUTSIDE, this._onOutsideKeyup)
    this._offDialogHide?.()
    this._offDialogHide = null
  }

  _findItem(value: string): HTMLElement | undefined {
    return SelectorEngine.find(SELECTOR_ITEM, this._menu).find((item) => getItemValue(item) === value)
  }

  _canCreate(): boolean {
    return Boolean(this._config.create) || this._config.allowCustom
  }

  _isFull(): boolean {
    const { maxItems, multiple } = this._config

    return multiple && maxItems !== null && this._getSelectedItems().length >= maxItems
  }

  _selectItem(item: HTMLElement): void {
    const { multiple } = this._config

    if (item === this._createItem) {
      void this._create(this._searchInput!.value.trim())
      return
    }

    const selected = !multiple || !item.classList.contains(CLASS_NAME_SELECTED)

    if (selected && this._isFull()) {
      return
    }

    this._setSelected(item, selected)

    // A `change` listener may have disposed the instance
    if (!multiple && this._element) {
      this.hide()
      this._toggle.focus()
    }
  }

  _setSelected(item: HTMLElement, selected = true): void {
    if (!this._config.multiple) {
      for (const previous of this._getSelectedItems()) {
        previous.classList.remove(CLASS_NAME_SELECTED)
        previous.setAttribute('aria-selected', 'false')
      }
    }

    item.classList.toggle(CLASS_NAME_SELECTED, selected)
    item.setAttribute('aria-selected', String(selected))
    this._commit(item)
  }

  // `close` is off for a text the user did not pick in the menu: the search field and the focus stay as they are.
  async _create(text: string, close = true): Promise<void> {
    const { create } = this._config

    if (this._isFull()) {
      return
    }

    const created = typeof create === 'function' ? await create(text) : { value: text }

    if (!created || !this._menu || this._isFull()) {
      return
    }

    const value = String(created.value)

    if (!value) {
      return
    }

    const existing = this._findItem(value)

    if (existing && isDisabled(existing)) {
      return
    }

    const item = existing ?? this._addOption(value, created.label ?? value)

    if (!item) {
      return
    }

    if (close && this._searchInput) {
      if (document.activeElement === this._createItem) {
        this._searchInput.focus()
      }

      this._searchInput.value = ''
      this._search('')
    }

    if (item.classList.contains(CLASS_NAME_SELECTED)) {
      return
    }

    if (close) {
      this._selectItem(item)
    } else {
      this._setSelected(item)
    }
  }

  // Returns `null` when a listener prevented the `create` event.
  _addOption(value: string, label: string): HTMLElement | null {
    if (EventHandler.trigger(this._element, EVENT_CREATE, { value, label })?.defaultPrevented) {
      return null
    }

    let item: HTMLElement

    if (this._select) {
      const option = new Option(label, value)

      this._select.append(option)
      this._appendOption(option, false)
      item = this._list.lastElementChild as HTMLElement
    } else {
      item = Object.assign(document.createElement('button'), { type: 'button', className: 'menu-item', textContent: label })
      item.dataset.bsValue = value
      this._list.append(item)
    }

    this._setAriaAttributes()

    if (this._isShown() && this._searchInput) {
      this._filterItems(this._searchInput.value)
    }

    return item
  }

  _removeItem(item?: HTMLElement): void {
    if (item?.classList.contains(CLASS_NAME_SELECTED)) {
      item.classList.remove(CLASS_NAME_SELECTED)
      item.setAttribute('aria-selected', 'false')
      this._commit(this._config.multiple ? item : null)
    }
  }

  _removeLastValue(): void {
    const selected = this._getSelectedItems()
    const last = selected[selected.length - 1]

    this._removeItem(last)
  }

  _commit(item: HTMLElement | null, silent = false): void {
    this._updateToggleText()
    this._updateHiddenInput()

    const selectedValues = this._getSelectedItems().map((element) => getItemValue(element))

    this._syncOptions()
    this._floatingUi.update()

    if (silent) {
      return
    }

    this._isSyncing = true
    EventHandler.trigger(this._element, EVENT_CHANGE, {
      value: this._config.multiple ? selectedValues : item ? getItemValue(item) : null,
      item,
    })

    if (this._select) {
      this._select.dispatchEvent(new Event('change', { bubbles: true }))
    }

    this._isSyncing = false

    // A `change` listener may have disposed the instance
    for (const type of this._config?.input ? ['input', 'change'] : []) {
      this._hiddenInput?.dispatchEvent(new Event(type, { bubbles: true }))
    }
  }

  _getItemLabel(item: HTMLElement): string {
    const label = this._optionByItem.get(item) ?? SelectorEngine.findOne(SELECTOR_ITEM_LABEL, item)
    return (label ?? item).textContent.trim()
  }

  _labelNodes(item: HTMLElement): Node[] {
    const nodes: Node[] = []
    const indicator = SelectorEngine.findOne(SELECTOR_ITEM_INDICATOR, item)

    if (indicator) {
      nodes.push(indicator.cloneNode(true))
    }

    nodes.push(Object.assign(document.createElement('span'), { className: 'text-truncate', textContent: getItemAttribute(item, 'display') ?? this._getItemLabel(item) }))

    for (const addon of SelectorEngine.children(item, 'kbd, .badge')) {
      nodes.push(addon.cloneNode(true))
    }

    return nodes
  }

  _createCloseButton(className: string, label: string): HTMLElement {
    return Object.assign(document.createElement('button'), { type: 'button', className: `btn-close ${className}`, title: label, ariaLabel: label })
  }

  _updateToggleText(): void {
    const selectedItems = this._getSelectedItems()

    this._clear?.classList.toggle(CLASS_NAME_HIDDEN, selectedItems.length === 0)

    if (this._summary) {
      this._summary.textContent = selectedItems.map((item) => this._getItemLabel(item)).join(', ') || this._config.placeholder
    }

    if (selectedItems.length === 0) {
      this._showPlaceholder()
      return
    }

    this._valueDisplay.classList.remove(CLASS_NAME_PLACEHOLDER)
    this._valueDisplay.classList.toggle(CLASS_NAME_TAGS, this._isMultipleTags())
    this._valueDisplay.classList.toggle(CLASS_NAME_TAGS_WRAP, this._isMultipleTags() && this._config.tagsOverflow === 'wrap')
    this._toggle.classList.toggle(CLASS_NAME_HAS_TAGS, this._isMultipleTags())
    this._toggle.classList.remove(CLASS_NAME_HAS_INDICATOR)

    if (this._isMultipleTags()) {
      this._valueDisplay.replaceChildren(...selectedItems.map((item) => this._createTag(item)))
      this._layoutTags()
    } else if (this._config.multiple) {
      this._valueDisplay.replaceChildren(Object.assign(document.createElement('span'), { className: 'text-truncate' }))
      this._layoutList(selectedItems.map((item) => this._getItemLabel(item)))
    } else {
      this._valueDisplay.replaceChildren(...(this._render('value', selectedItems[0]) ?? this._labelNodes(selectedItems[0])))
      this._toggle.classList.toggle(CLASS_NAME_HAS_INDICATOR, this._valueDisplay.querySelector(SELECTOR_ITEM_INDICATOR) !== null)
    }
  }

  _layoutValue(): void {
    if (this._isMultipleTags()) {
      this._layoutTags()
    } else if (this._config.multiple) {
      this._layoutList(this._getSelectedItems().map((item) => this._getItemLabel(item)))
    }
  }

  // Lists the labels separated by commas and, when they do not fit, ends with "and N more".
  _layoutList(labels: string[]): void {
    const text = SelectorEngine.findOne('.text-truncate', this._valueDisplay)

    if (!text || labels.length === 0) {
      return
    }

    text.textContent = labels.join(', ')

    if (labels.length < 2 || text.clientWidth === 0 || text.scrollWidth <= text.clientWidth) {
      return
    }

    for (let shown = labels.length - 1; shown >= 1; shown--) {
      text.textContent = `${labels.slice(0, shown).join(', ')} and ${labels.length - shown} more`

      if (text.scrollWidth <= text.clientWidth) {
        return
      }
    }
  }

  // Keeps the tags on one line: the ones that do not fit are hidden and a "+N" tag counts them.
  _layoutTags(): void {
    if (!this._isMultipleTags() || this._config.tagsOverflow !== 'count') {
      return
    }

    const container = this._valueDisplay
    const tags = SelectorEngine.find('.combobox-tag', container)

    SelectorEngine.findOne(`.${CLASS_NAME_TAG_MORE}`, container)?.remove()

    for (const tag of tags) {
      tag.classList.remove(CLASS_NAME_HIDDEN)
    }

    if (tags.length < 2 || container.clientWidth === 0 || container.scrollWidth <= container.clientWidth) {
      return
    }

    const more = Object.assign(document.createElement('span'), { className: `tag ${CLASS_NAME_TAG_MORE}` })
    container.append(more)

    let hidden = 0

    while (hidden < tags.length - 1 && container.scrollWidth > container.clientWidth) {
      tags[tags.length - 1 - hidden].classList.add(CLASS_NAME_HIDDEN)
      hidden++
      more.textContent = `+${hidden}`
      more.title = `${hidden} more selected`
    }
  }

  _createTag(item: HTMLElement): HTMLElement {
    const tag = Object.assign(document.createElement('span'), { className: 'tag combobox-tag' })

    tag.append(...(this._render('tag', item) ?? this._labelNodes(item)))
    this._itemByTag.set(tag, item)

    if (this._isSortable()) {
      tag.tabIndex = 0
      tag.setAttribute('role', 'listitem')
      tag.setAttribute('aria-keyshortcuts', 'Alt+ArrowLeft Alt+ArrowRight')
    }

    if (this._config.clearable) {
      const remove = this._createCloseButton(CLASS_NAME_TAG_REMOVE, `${this._config.removeLabel} ${this._getItemLabel(item)}`)

      this._itemByRemove.set(remove, item)
      tag.append(remove)
    }

    return tag
  }

  _showPlaceholder(): void {
    this._valueDisplay.classList.remove(CLASS_NAME_TAGS)
    this._toggle.classList.remove(CLASS_NAME_HAS_TAGS, CLASS_NAME_HAS_INDICATOR)
    this._valueDisplay.classList.add(CLASS_NAME_PLACEHOLDER)
    this._valueDisplay.replaceChildren(this._config.placeholder)
  }

  _updateHiddenInput(): void {
    const input = this._hiddenInput

    if (!input) {
      return
    }

    const values = this.getValues()

    if (!this._config.input) {
      input.value = this._config.multiple ? values.join(',') : (values[0] ?? '')
      return
    }

    this._readInputDisabled(this._inputObserver?.takeRecords() ?? [])

    // A form sends one field for each value, and none for an empty list
    const disabled = this._inputDisabled || isDisabled(this._toggle)

    input.value = values[0] ?? ''
    input.disabled = disabled || (this._config.multiple && values.length === 0)
    input.setAttribute(ATTRIBUTE_INPUT, this._inputDisabled ? 'disabled' : 'enabled')

    for (const extra of this._extraInputs) {
      extra.remove()
    }

    this._extraInputs = values.slice(1).map((value) => {
      const extra = input.cloneNode() as HTMLInputElement

      extra.removeAttribute('id')
      extra.setAttribute(ATTRIBUTE_INPUT, 'extra')
      extra.value = value
      return extra
    })
    input.after(...this._extraInputs)
    // Forget the changes made here, so only the ones of the page are read
    this._inputObserver?.takeRecords()
  }

  _getSelectedItems(): HTMLElement[] {
    const items = SelectorEngine.find(`${SELECTOR_ITEM}.${CLASS_NAME_SELECTED}`, this._menu)

    if (!this._isSortable()) {
      return items
    }

    this._order = [...this._order.filter((item) => items.includes(item)), ...items.filter((item) => !this._order.includes(item))]
    return [...this._order]
  }

  _getVisibleItems(): HTMLElement[] {
    return SelectorEngine.find(SELECTOR_VISIBLE_ITEMS, this._menu).filter((item) => isVisible(item))
  }

  _filterItems(query: string): void {
    const normalizedQuery = this._normalizeText(query.toLowerCase().trim())
    let visibleCount = 0
    let header: HTMLElement | null = null
    let headerHasMatch = false

    for (const element of Array.from(this._list.children) as HTMLElement[]) {
      if (element.matches('.menu-header')) {
        header?.style.setProperty('display', headerHasMatch ? '' : 'none')
        header = element
        headerHasMatch = false
      } else if (element.matches(SELECTOR_ITEM)) {
        const text = this._config.render?.option ? this._getItemLabel(element) : element.textContent.trim()
        const matches = this._config.load ? !element.classList.contains(CLASS_NAME_HIDDEN) : !normalizedQuery || this._normalizeText(text.toLowerCase()).includes(normalizedQuery)
        element.style.display = matches ? '' : 'none'

        if (matches) {
          visibleCount++
          headerHasMatch = true
        }
      }
    }

    header?.style.setProperty('display', headerHasMatch ? '' : 'none')

    if (this._createItem) {
      const text = query.trim()
      const exists = SelectorEngine.find(SELECTOR_ITEM, this._list).some((item) => this._normalizeText(this._getItemLabel(item).toLowerCase()) === normalizedQuery)

      this._createItem.textContent = this._config.createText.replace('%s', text)
      this._createItem.classList.toggle(CLASS_NAME_HIDDEN, !text || exists)
      visibleCount += Number(text && !exists)
    }

    this._noResults?.classList.toggle(CLASS_NAME_HIDDEN, visibleCount > 0 || (this._config.load !== null && query.trim().length < this._config.minLength))
    this._highlight(normalizedQuery ? (this._getVisibleItems()[0] ?? null) : null)
    this._floatingUi.update()
  }

  // Marks the item that Enter picks while the focus stays in the search field.
  _highlight(item: HTMLElement | null): void {
    this._highlighted?.classList.remove(CLASS_NAME_FOCUS)
    this._highlighted = item
    item?.classList.add(CLASS_NAME_FOCUS)

    if (item) {
      this._searchInput?.setAttribute('aria-activedescendant', item.id)
    } else {
      this._searchInput?.removeAttribute('aria-activedescendant')
    }
  }

  _normalizeText(text: string): string {
    return this._config.searchNormalize ? text.normalize('NFD').replace(/[̀-ͯ]/g, '') : text
  }

  _focusItem(items: HTMLElement[], index: 'first' | 'last'): void {
    if (items.length > 0) {
      items[index === 'first' ? 0 : items.length - 1].focus()
    }
  }

  _handleToggleKeydown(event: KeyboardEvent): void {
    const { key } = event

    if (key === ESCAPE_KEY && this._isShown()) {
      event.preventDefault()
      event.stopPropagation()
      this.hide()
      return
    }

    if (key === ARROW_DOWN_KEY || key === ARROW_UP_KEY) {
      event.preventDefault()
      this.show()
      this._focusItem(this._getVisibleItems(), key === ARROW_DOWN_KEY ? 'first' : 'last')
      return
    }

    if ((key === ENTER_KEY || key === SPACE_KEY) && !this._isShown()) {
      event.preventDefault()
      this.show()
      return
    }

    if (key === BACKSPACE_KEY && this._isMultipleTags()) {
      event.preventDefault()
      this._removeLastValue()
      return
    }

    if ((key === BACKSPACE_KEY || key === DELETE_KEY) && this._config.clearable && !this._config.multiple && !isDisabled(this._toggle)) {
      event.preventDefault()
      this.clear()
      return
    }

    if (this._searchInput && key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !this._isShown()) {
      event.preventDefault()
      this.show()
      this._searchInput.value = key
      this._search(key, this._config.loadDelay)
    }
  }

  _handleMenuKeydown(event: KeyboardEvent): void {
    const { key } = event
    const target = event.target as HTMLElement

    // The key belongs to the input method: Enter confirms the composed text and Escape cancels it
    if (event.isComposing || event.keyCode === KEY_CODE_COMPOSING) {
      event.stopPropagation()
      return
    }

    if (key === ESCAPE_KEY) {
      event.preventDefault()
      event.stopPropagation()
      this.hide()
      this._toggle.focus()
      return
    }

    if (key === TAB_KEY) {
      this._addSearchText()

      // A `change` listener may have disposed the instance
      if (!this._element) {
        return
      }

      this.hide()

      if (!this._isShown()) {
        this._toggle.focus()
      }

      return
    }

    if (key === BACKSPACE_KEY && target === this._searchInput && this._searchInput.value === '' && this._isMultipleTags()) {
      this._removeLastValue()
      return
    }

    const items = this._getVisibleItems()
    const inSearch = target === this._searchInput

    if (key === ENTER_KEY && inSearch) {
      event.preventDefault()

      if (this._highlighted) {
        this._selectItem(this._highlighted)
      }

      return
    }

    if (key === ARROW_DOWN_KEY || key === ARROW_UP_KEY) {
      event.preventDefault()
      event.stopPropagation()

      if (key === ARROW_UP_KEY && this._searchInput && target === items[0]) {
        this._searchInput.focus()
      } else if (key === ARROW_DOWN_KEY && inSearch && this._highlighted) {
        getNextActiveElement(items, this._highlighted, true, false).focus()
      } else if (items.length > 0) {
        getNextActiveElement(items, target, key === ARROW_DOWN_KEY, !items.includes(target)).focus()
      }

      return
    }

    if (this._searchInput && !inSearch && (key === BACKSPACE_KEY || (key.length === 1 && key !== SPACE_KEY)) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this._searchInput.focus()
      return
    }

    if (key === HOME_KEY || key === END_KEY) {
      if (target.matches('input')) {
        return
      }

      event.preventDefault()
      this._focusItem(items, key === HOME_KEY ? 'first' : 'last')
      return
    }

    if ((key === ENTER_KEY || key === SPACE_KEY) && !target.matches('input')) {
      const item = target.closest<HTMLElement>(SELECTOR_ACTION_ITEM)

      if (item && !isDisabled(item)) {
        event.preventDefault()
        this._selectItem(item)
      }
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start combobox-init
eventActionOnPlugin(Combobox, EVENT_CLICK_DATA_API, `${SELECTOR_DATA_TOGGLE}:not(select)`, 'toggle')
registerPlugin(Combobox, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end combobox-init

export { removeSavedControls }
export default Combobox
export type { ComponentConfig as ComboboxConfig, ComponentConfigInput as ComboboxConfigInput }
