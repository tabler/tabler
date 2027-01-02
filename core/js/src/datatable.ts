/**
 * --------------------------------------------------------------------------
 * Tabler datatable.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import type { DelegatedEvent } from './bootstrap/dom/event-handler'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'

type DatatableOrder = 'asc' | 'desc'

type ComponentConfig = {
  perPage: number
  sort: string
  order: DatatableOrder
  search: string
  pageWindow: number
  labelPage: string
  labelPrevious: string
  labelNext: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

// js-docs-start datatable-state
type DatatableState = {
  /** The page that is shown, from 1 */
  page: number
  /** How many pages the matching rows fill */
  pages: number
  /** Rows on a page; 0 shows all of them */
  perPage: number
  /** All rows of the table */
  total: number
  /** Rows that match the search */
  matched: number
  /** Position of the first and of the last row on the page among the matching rows, from 1; 0 when none match */
  from: number
  to: number
  /** The search text */
  query: string
  /** The key of the column the rows are sorted by, or an empty string */
  sort: string
  order: DatatableOrder
}
// js-docs-end datatable-state

type Row = {
  element: HTMLElement
  // The place the row had in the markup: the order of an unsorted table, and what keeps a sort stable
  index: number
  text: string | null
}

/**
 * Constants
 */

const NAME = 'datatable'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_UPDATE = `update${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_CHANGE = `change${EVENT_KEY}`

const CLASS_NAME_ASC = 'asc'
const CLASS_NAME_DESC = 'desc'
const CLASS_NAME_ACTIVE = 'active'
const CLASS_NAME_DISABLED = 'disabled'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
// `.table-sort[data-sort]` is the header button Tabler has always had; it works as it is
const SELECTOR_SORT = `${Manipulator.dataSelector(`${NAME}-sort`)}, .table-sort[data-sort]`
const SELECTOR_SEARCH = Manipulator.dataSelector(`${NAME}-search`)
const SELECTOR_PER_PAGE = Manipulator.dataSelector(`${NAME}-per-page`)
const SELECTOR_PAGE = Manipulator.dataSelector(`${NAME}-page`)
const SELECTOR_PAGINATION = Manipulator.dataSelector(`${NAME}-pagination`)
const SELECTOR_SHOW = Manipulator.dataSelector(`${NAME}-show`)
const SELECTOR_EMPTY = Manipulator.dataSelector(`${NAME}-empty`)
// Tried in this order: the marked body, the class Tabler's tables have used, the first `tbody`
const SELECTORS_BODY = [Manipulator.dataSelector(`${NAME}-body`), '.table-tbody', 'tbody']

const ICON_PREVIOUS = '<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6l6 6"/></svg>'
const ICON_NEXT = '<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6"/></svg>'

const Default: ComponentConfig = {
  perPage: 0,
  sort: '',
  order: 'asc',
  search: '',
  pageWindow: 1,
  labelPage: 'Page',
  labelPrevious: 'Previous page',
  labelNext: 'Next page',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  perPage: 'number',
  sort: '(string|number)',
  order: 'string',
  search: 'string',
  pageWindow: 'number',
  labelPage: 'string',
  labelPrevious: 'string',
  labelNext: 'string',
}

// "Item 2" comes before "Item 10", and case and accents do not split a column in two
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

const compare = (a: string, b: string): number => {
  const numberA = a === '' ? Number.NaN : Number(a)
  const numberB = b === '' ? Number.NaN : Number(b)

  const isNumberA = !Number.isNaN(numberA)
  const isNumberB = !Number.isNaN(numberB)

  if (isNumberA && isNumberB) {
    return numberA - numberB
  }

  // Numbers come before text. Comparing a number with text as text would give an order with no end:
  // "2" < "1e3" as numbers, "1e3" < "1f" and "1f" < "2" as text.
  if (isNumberA !== isNumberB) {
    return isNumberA ? -1 : 1
  }

  return collator.compare(a, b)
}

/**
 * Class definition
 */

class Datatable extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _body: HTMLElement | null = null
  _rows: Row[] = []
  // The rows that are in the page now; the others are kept out of the document
  _shown: HTMLElement[] = []
  _searchInput: HTMLInputElement | null = null
  _page = 1
  _perPage = 0
  _query = ''
  _sort = ''
  _order: DatatableOrder = 'asc'
  _matched = 0
  _observer: ResizeObserver | null = null
  // The wrapper width the columns were measured at
  _width = 0
  // The header cells with a set width, and the inline `min-width` each had before
  _columns = new Map<HTMLElement, string>()

  _onResize = (): void => {
    if (this._element.getBoundingClientRect().width !== this._width) {
      this._fitColumns()
    }
  }

  _onInput = (event: Event): void => {
    const field = event.target instanceof Element ? event.target.closest(SELECTOR_SEARCH) : null
    const input = field ?? (event.target === this._searchInput ? this._searchInput : null)

    if (input instanceof HTMLInputElement) {
      this.search(input.value)
    }
  }

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    for (const selector of SELECTORS_BODY) {
      this._body = SelectorEngine.findOne(selector, this._element)
      if (this._body) {
        break
      }
    }

    if (!this._body) {
      return
    }

    this._perPage = Math.max(0, Math.trunc(this._config.perPage) || 0)
    this._sort = String(this._config.sort)
    this._order = this._config.order === 'desc' ? 'desc' : 'asc'
    this._rows = Array.from(this._body.children, (row, index) => ({ element: row as HTMLElement, index, text: null }))
    this._shown = this._rows.map((row) => row.element)

    EventHandler.on(this._element, EVENT_CLICK, SELECTOR_SORT, (event: DelegatedEvent) => this._onSort(event))
    EventHandler.on(this._element, EVENT_CLICK, SELECTOR_PAGE, (event: DelegatedEvent) => this._onPage(event))
    EventHandler.on(this._element, EVENT_CLICK, SELECTOR_PER_PAGE, (event: DelegatedEvent) => this._onPerPage(event))
    EventHandler.on(this._element, EVENT_CHANGE, SELECTOR_PER_PAGE, (event: DelegatedEvent) => this._onPerPage(event))
    // `input` bubbles, so one listener on the wrapper hears every search field in it
    this._element.addEventListener('input', this._onInput)

    // The search field can also be anywhere else on the page
    this._searchInput = (this._config.search ? SelectorEngine.findOne(this._config.search) : SelectorEngine.findOne(SELECTOR_SEARCH, this._element)) as HTMLInputElement | null
    if (this._searchInput && !this._element.contains(this._searchInput)) {
      this._searchInput.addEventListener('input', this._onInput)
    }

    this._query = this._searchInput?.value.trim() ?? ''
    // All rows are still in the page here, so this is the cheapest time to measure them
    this._fitColumns()
    this._render(false)

    // Also hears a table that was hidden at the start, in a tab or a dialog
    if (typeof ResizeObserver !== 'undefined') {
      this._observer = new ResizeObserver(this._onResize)
      this._observer.observe(this._element)
    }
    // A wrapper that grows with its content does not get narrower while the columns have a set width
    window.addEventListener('resize', this._onResize)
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
  // js-docs-start datatable-methods
  /** Sorts by a column. With no order it turns the order around when the rows are sorted by that column already. An empty key puts the rows back as they were. */
  sort(key: string, order?: DatatableOrder): void {
    this._order = order ?? (this._sort === key && this._order === 'asc' ? 'desc' : 'asc')
    this._sort = key
    this._page = 1
    this._render()
  }

  /** Keeps the rows that have every word of the text, in any column */
  search(query: string): void {
    const text = query.trim()
    if (text === this._query) {
      return
    }

    this._query = text
    this._page = 1
    this._render()
  }

  /** Shows a page, counted from 1 */
  page(page: number): void {
    this._page = Math.trunc(page) || 1
    this._render()
  }

  /** Sets how many rows a page has; 0 shows all rows */
  perPage(perPage: number): void {
    this._perPage = Math.max(0, Math.trunc(perPage) || 0)
    this._page = 1
    this._render()
  }

  /** Reads the rows again, after rows were added to the table or removed from it */
  refresh(): void {
    if (!this._body) {
      return
    }

    const shown = new Set(this._shown)
    const known = new Set(this._rows.map((row) => row.element))
    const present = new Set(Array.from(this._body.children))
    // A row that was in the page and is gone was removed; a row that is kept out of the page stays
    const rows = this._rows.filter((row) => !shown.has(row.element) || present.has(row.element))
    let index = rows.reduce((max, row) => Math.max(max, row.index), -1)

    for (const element of present) {
      if (!known.has(element as HTMLElement)) {
        rows.push({ element: element as HTMLElement, index: ++index, text: null })
      }
    }

    for (const row of rows) {
      row.text = null
    }

    this._rows = rows
    this._fitColumns()
    this._render()
  }

  /** What the table shows now: the page, the counts, the search text and the sort */
  getState(): DatatableState {
    const pages = this._pages()
    const from = this._matched === 0 ? 0 : (this._page - 1) * this._perPage + 1

    return {
      page: this._page,
      pages,
      perPage: this._perPage,
      total: this._rows.length,
      matched: this._matched,
      from,
      to: this._perPage ? Math.min(this._matched, this._page * this._perPage) : this._matched,
      query: this._query,
      sort: this._sort,
      order: this._order,
    }
  }
  // js-docs-end datatable-methods

  override dispose(): void {
    this._observer?.disconnect()
    this._observer = null
    window.removeEventListener('resize', this._onResize)
    this._releaseColumns()

    // All rows go back, in the order of the markup
    if (this._body) {
      this._body.replaceChildren(...[...this._rows].sort((a, b) => a.index - b.index).map((row) => row.element))
    }

    for (const button of SelectorEngine.find(SELECTOR_SORT, this._element)) {
      button.classList.remove(CLASS_NAME_ASC, CLASS_NAME_DESC)
      button.closest('th')?.removeAttribute('aria-sort')
    }

    this._element.removeEventListener('input', this._onInput)
    this._searchInput?.removeEventListener('input', this._onInput)

    this._body = null
    this._rows = []
    this._shown = []
    this._searchInput = null

    super.dispose()
  }

  // Private
  _onSort(event: DelegatedEvent): void {
    const key = this._key(event.delegateTarget)
    if (key) {
      this.sort(key)
    }
  }

  _onPage(event: DelegatedEvent): void {
    event.preventDefault()
    if (event.delegateTarget.getAttribute('aria-disabled') === 'true') {
      return
    }

    const value = Manipulator.getAttribute(event.delegateTarget, `${NAME}-page`)

    if (value === 'previous') {
      this.page(this._page - 1)
    } else if (value === 'next') {
      this.page(this._page + 1)
    } else {
      this.page(Number(value))
    }
  }

  // A `<select>` sets the number with its value, any other element with the value of its attribute
  _onPerPage(event: DelegatedEvent): void {
    const target = event.delegateTarget
    const isField = target instanceof HTMLSelectElement || target instanceof HTMLInputElement

    if (isField === (event.type === 'change')) {
      if (!isField) {
        event.preventDefault()
      }

      this.perPage(Number(isField ? target.value : Manipulator.getAttribute(target, `${NAME}-per-page`)))
    }
  }

  _key(button: Element): string {
    return Manipulator.getAttribute(button, `${NAME}-sort`) ?? button.getAttribute('data-sort') ?? ''
  }

  _pages(): number {
    return this._perPage ? Math.max(1, Math.ceil(this._matched / this._perPage)) : 1
  }

  // What a row is sorted by in a column: the cell with the key as a class, or else the cell under
  // the header button. The cell can carry the value in an attribute, when its text is not the
  // thing to sort by: a date, a number with a unit, a progress bar.
  _value(row: Row, key: string, column: number): string {
    let cell: Element | null = null

    try {
      cell = row.element.querySelector(`.${CSS.escape(key)}`)
    } catch {
      // Not a class name
    }

    cell ??= column >= 0 ? (row.element.children[column] ?? null) : null
    if (!cell) {
      return ''
    }

    return Manipulator.getAttribute(cell, `${NAME}-value`) ?? (cell.textContent ?? '').trim()
  }

  _sorted(rows: Row[]): Row[] {
    const key = this._sort
    if (!key) {
      return [...rows].sort((a, b) => a.index - b.index)
    }

    const button = SelectorEngine.find(SELECTOR_SORT, this._element).find((element) => this._key(element) === key)
    const header = button?.closest('th, td')
    const column = header?.parentElement ? Array.from(header.parentElement.children).indexOf(header) : -1
    const direction = this._order === 'desc' ? -1 : 1
    const values = new Map(rows.map((row) => [row, this._value(row, key, column)]))

    return [...rows].sort((a, b) => {
      const valueA = values.get(a) ?? ''
      const valueB = values.get(b) ?? ''

      // Rows with no value stay at the end in both orders
      if ((valueA === '') !== (valueB === '')) {
        return valueA === '' ? 1 : -1
      }

      return direction * compare(valueA, valueB) || a.index - b.index
    })
  }

  _render(notify = true): void {
    if (!this._body) {
      return
    }

    const terms = this._query.toLowerCase().split(/\s+/).filter(Boolean)
    const matching =
      terms.length === 0
        ? this._rows
        : this._rows.filter((row) => {
            row.text ??= (row.element.textContent ?? '').toLowerCase()
            return terms.every((term) => row.text?.includes(term))
          })

    this._matched = matching.length
    this._page = Math.min(Math.max(1, this._page), this._pages())

    const sorted = this._sorted(matching)
    const start = (this._page - 1) * this._perPage
    const visible = (this._perPage ? sorted.slice(start, start + this._perPage) : sorted).map((row) => row.element)

    this._shown = visible
    this._body.replaceChildren(...visible)
    this._renderHeaders()
    this._renderParts()

    if (notify) {
      EventHandler.trigger(this._element, EVENT_UPDATE, this.getState())
    }
  }

  // The browser sizes a column by the cells in the page, so the columns would change width with every
  // set of rows. Measure them once with all rows in place and keep that width.
  _fitColumns(): void {
    const head = this._body?.closest('table')?.tHead
    if (!this._body || !head) {
      return
    }

    this._releaseColumns()

    // The rows in the page are not moved, so focus in them is kept
    const hidden = this._rows.map((row) => row.element).filter((row) => row.parentNode !== this._body)
    this._body.append(...hidden)

    this._width = this._element.getBoundingClientRect().width
    const widths = Array.from(head.rows)
      .flatMap((row) => Array.from(row.cells))
      .filter((cell) => cell.colSpan === 1)
      .map((cell) => [cell, cell.getBoundingClientRect().width] as const)

    for (const row of hidden) {
      row.remove()
    }

    for (const [cell, width] of widths) {
      // Zero in a table that is not visible
      if (width > 0) {
        this._columns.set(cell, cell.style.minWidth)
        // `min-width` and not `width`: a column in a table that scrolls must not shrink to its rows
        cell.style.minWidth = `${width}px`
      }
    }
  }

  _releaseColumns(): void {
    for (const [cell, minWidth] of this._columns) {
      cell.style.minWidth = minWidth
    }

    this._columns.clear()
  }

  _renderHeaders(): void {
    for (const button of SelectorEngine.find(SELECTOR_SORT, this._element)) {
      const active = this._sort !== '' && this._key(button) === this._sort
      const header = button.closest('th')

      button.classList.toggle(CLASS_NAME_ASC, active && this._order === 'asc')
      button.classList.toggle(CLASS_NAME_DESC, active && this._order === 'desc')

      if (active) {
        header?.setAttribute('aria-sort', this._order === 'asc' ? 'ascending' : 'descending')
      } else {
        header?.removeAttribute('aria-sort')
      }
    }
  }

  // The parts around the table: numbers in the text, the page size that is on, the empty state and the page links
  _renderParts(): void {
    const state = this.getState()
    const numbers: Record<string, number> = { 'page': state.page, 'pages': state.pages, 'per-page': state.perPage, 'total': state.total, 'matched': state.matched, 'from': state.from, 'to': state.to }

    for (const element of SelectorEngine.find(SELECTOR_SHOW, this._element)) {
      const name = Manipulator.getAttribute(element, `${NAME}-show`) ?? ''
      if (name in numbers) {
        element.textContent = String(numbers[name])
      }
    }

    for (const element of SelectorEngine.find(SELECTOR_PER_PAGE, this._element)) {
      if (element instanceof HTMLSelectElement || element instanceof HTMLInputElement) {
        element.value = String(state.perPage)
      } else {
        element.classList.toggle(CLASS_NAME_ACTIVE, Number(Manipulator.getAttribute(element, `${NAME}-per-page`)) === state.perPage)
      }
    }

    for (const element of SelectorEngine.find(SELECTOR_EMPTY, this._element)) {
      element.hidden = state.matched > 0
    }

    for (const element of SelectorEngine.find(SELECTOR_PAGINATION, this._element)) {
      // The links are built again, so the one that had focus is found again by its target
      const active = document.activeElement
      const focused = active && element.contains(active) ? Manipulator.getAttribute(active, `${NAME}-page`) : null

      element.hidden = state.pages < 2
      element.replaceChildren(...this._pageItems(state.page, state.pages))

      if (focused !== null) {
        const links = SelectorEngine.find(SELECTOR_PAGE, element)
        const link = links.find((item) => Manipulator.getAttribute(item, `${NAME}-page`) === focused && item.getAttribute('aria-disabled') !== 'true')
        ;(link ?? links.find((item) => item.hasAttribute('aria-current')))?.focus()
      }
    }
  }

  // Previous, the first page, the pages around the current one, the last page and next,
  // with a gap mark where pages are left out
  _pageItems(page: number, pages: number): HTMLElement[] {
    const { pageWindow, labelPage, labelPrevious, labelNext } = this._config
    const around = Math.max(0, Math.trunc(pageWindow) || 0)
    const numbers: number[] = []

    for (let number = 1; number <= pages; number++) {
      if (number === 1 || number === pages || Math.abs(number - page) <= around) {
        numbers.push(number)
      }
    }

    const item = (target: number | 'previous' | 'next', disabled: boolean): HTMLElement => {
      const element = document.createElement('li')
      const link = document.createElement('a')
      const isNumber = typeof target === 'number'

      element.className = 'page-item'
      element.classList.toggle(CLASS_NAME_ACTIVE, isNumber && target === page)
      element.classList.toggle(CLASS_NAME_DISABLED, disabled)
      link.className = 'page-link'
      link.href = '#'
      link.setAttribute(`data-bs-${NAME}-page`, String(target))
      link.setAttribute('aria-label', isNumber ? `${labelPage} ${target}` : target === 'next' ? labelNext : labelPrevious)

      if (isNumber) {
        link.textContent = String(target)
      } else {
        link.innerHTML = target === 'next' ? ICON_NEXT : ICON_PREVIOUS
      }

      if (isNumber && target === page) {
        link.setAttribute('aria-current', 'page')
      }

      if (disabled) {
        link.setAttribute('aria-disabled', 'true')
        link.tabIndex = -1
      }

      element.append(link)
      return element
    }

    const gap = (): HTMLElement => {
      const element = document.createElement('li')
      element.className = `page-item ${CLASS_NAME_DISABLED}`
      element.setAttribute('aria-hidden', 'true')
      element.innerHTML = '<span class="page-link">&hellip;</span>'
      return element
    }

    const items = [item('previous', page <= 1)]

    for (const [index, number] of numbers.entries()) {
      if (index > 0 && number - numbers[index - 1] > 1) {
        items.push(gap())
      }

      items.push(item(number, false))
    }

    items.push(item('next', page >= pages))
    return items
  }
}

/**
 * Data API implementation
 */

// js-docs-start datatable-init
registerPlugin(Datatable, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end datatable-init

export default Datatable
export type { ComponentConfig as DatatableConfig, ComponentConfigInput as DatatableConfigInput, DatatableOrder, DatatableState }
