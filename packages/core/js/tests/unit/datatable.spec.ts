import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import Datatable from '../../src/datatable'
import { clearFixture, getFixture } from '../helpers/fixture'

const ROWS: Array<[string, string, number, string]> = [
  ['Item 10', 'Berlin', 30, '2026-03-01'],
  ['item 2', 'Ålesund', 4, '2026-01-15'],
  ['Item 1', 'amsterdam', 100, '2026-02-10'],
  ['Item 3', 'Zurich', 4, '2025-12-31'],
  ['Item 20', 'Berlin', 7, '2026-01-01'],
]

const markup = (attributes = '', rows = ROWS): string => `
  <div id="table" data-bs-toggle="datatable" ${attributes}>
    <input type="search" data-bs-datatable-search>
    <table>
      <thead>
        <tr>
          <th><button type="button" class="table-sort" data-sort="sort-name">Name</button></th>
          <th><button type="button" data-bs-datatable-sort="city">City</button></th>
          <th><button type="button" class="table-sort" data-sort="sort-amount">Amount</button></th>
          <th><button type="button" data-tblr-datatable-sort="date">Date</button></th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(([name, city, amount, date]) => `<tr><td class="sort-name">${name}</td><td>${city}</td><td class="sort-amount">${amount} pcs</td><td data-bs-datatable-value="${date}">Some day</td></tr>`).join('')}
      </tbody>
    </table>
    <p data-bs-datatable-empty hidden>Nothing found</p>
    <p id="info"><span data-bs-datatable-show="from"></span>-<span data-bs-datatable-show="to"></span> of <span data-bs-datatable-show="matched"></span> (<span data-bs-datatable-show="total"></span>), <span data-bs-datatable-show="per-page"></span> per page, page <span data-bs-datatable-show="page"></span>/<span data-bs-datatable-show="pages"></span></p>
    <button type="button" id="two" data-bs-datatable-per-page="2">2</button>
    <button type="button" id="all" data-bs-datatable-per-page="0">All</button>
    <select id="size" data-bs-datatable-per-page><option value="0">All</option><option value="2">2</option><option value="3">3</option></select>
    <ul class="pagination" data-bs-datatable-pagination></ul>
  </div>`

describe('Datatable', () => {
  let fixtureEl: HTMLElement

  const el = (): HTMLElement => fixtureEl.querySelector('#table')!
  const names = (): string[] => Array.from(fixtureEl.querySelectorAll('tbody tr'), (row) => row.children[0].textContent ?? '')
  const sortButton = (index: number): HTMLElement => fixtureEl.querySelectorAll<HTMLElement>('thead button')[index]
  const pageLinks = (): string[] => Array.from(fixtureEl.querySelectorAll('.pagination .page-item'), (item) => (item.textContent ?? '').trim() || item.querySelector('a')!.getAttribute('data-bs-datatable-page')!)
  const info = (): string => fixtureEl.querySelector('#info')!.textContent ?? ''
  const type = (value: string): void => {
    const input = fixtureEl.querySelector<HTMLInputElement>('input[type="search"]')!
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const create = (attributes = '', config?: Record<string, unknown>): Datatable => {
    fixtureEl.innerHTML = markup(attributes)
    return new Datatable(el(), config)
  }

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Datatable.VERSION).toBe('string')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Datatable.DATA_KEY).toBe('bs.datatable')
    })
  })

  describe('constructor', () => {
    it('should leave the rows as they are with no options', () => {
      const table = create()

      expect(names()).toEqual(['Item 10', 'item 2', 'Item 1', 'Item 3', 'Item 20'])
      expect(table.getState()).toMatchObject({ page: 1, pages: 1, perPage: 0, total: 5, matched: 5, from: 1, to: 5, query: '', sort: '' })
    })

    it('should do nothing without a body', () => {
      fixtureEl.innerHTML = '<div id="table"></div>'
      const table = new Datatable(el())

      expect(() => table.sort('x')).not.toThrow()
      expect(table.getState().total).toBe(0)
    })

    it('should read the sort, the order and the page size from data attributes', () => {
      const table = create('data-bs-sort="sort-name" data-bs-order="desc" data-bs-per-page="2"')

      expect(names()).toEqual(['Item 20', 'Item 10'])
      expect(table.getState()).toMatchObject({ pages: 3, perPage: 2, sort: 'sort-name', order: 'desc' })
      expect(sortButton(0).classList.contains('desc')).toBe(true)
    })

    it('should not fire update when it starts', () => {
      fixtureEl.innerHTML = markup('data-bs-per-page="2"')
      let fired = false
      el().addEventListener('update.bs.datatable', () => (fired = true))
      new Datatable(el())

      expect(fired).toBe(false)
    })

    it('should prefer the marked body to a tbody before it, and take a number as the sort key', () => {
      fixtureEl.innerHTML = '<div id="table" data-bs-sort="2024"><button class="table-sort" data-sort="2024">Year</button><table><tbody><tr><td>keep</td></tr></tbody></table><ul data-bs-datatable-body><li><span class="2024">b</span></li><li><span class="2024">a</span></li></ul></div>'
      const table = new Datatable(el())

      expect(table.getState()).toMatchObject({ total: 2, sort: '2024' })
      expect(Array.from(fixtureEl.querySelectorAll('li'), (item) => item.textContent)).toEqual(['a', 'b'])
    })

    it('should use a body marked with the class or the attribute', () => {
      fixtureEl.innerHTML = '<div id="table"><button class="table-sort" data-sort="name">Name</button><ul data-bs-datatable-body><li><span class="name">b</span></li><li><span class="name">a</span></li></ul></div>'
      new Datatable(el()).sort('name')

      expect(Array.from(fixtureEl.querySelectorAll('li'), (item) => item.textContent)).toEqual(['a', 'b'])
    })
  })

  describe('sort', () => {
    it('should sort text the natural way, without case', () => {
      create().sort('sort-name')

      expect(names()).toEqual(['Item 1', 'item 2', 'Item 3', 'Item 10', 'Item 20'])
    })

    it('should turn the order around on a second call, and start again on another column', () => {
      const table = create()
      table.sort('sort-name')
      table.sort('sort-name')
      expect(names()[0]).toBe('Item 20')

      table.sort('city')
      expect(table.getState()).toMatchObject({ sort: 'city', order: 'asc' })
    })

    it('should take the order that is given', () => {
      const table = create()
      table.sort('sort-name', 'desc')
      table.sort('sort-name', 'desc')

      expect(names()[0]).toBe('Item 20')
    })

    it('should find the cell by the column of the button when no cell has the key as a class', () => {
      create().sort('city')

      expect(names()).toEqual(['item 2', 'Item 1', 'Item 10', 'Item 20', 'Item 3'])
    })

    it('should put numbers before text, and rows with no value last in both orders', () => {
      const values = ['1f', '', '2', '1e3', 'b', '-3x', '-5', '-3']
      fixtureEl.innerHTML = `<div id="table"><button class="table-sort" data-sort="v">V</button><ul data-bs-datatable-body>${values.map((value) => `<li><span class="v">${value}</span></li>`).join('')}</ul></div>`
      const read = (): string[] => Array.from(fixtureEl.querySelectorAll('.v'), (cell) => cell.textContent ?? '')
      const table = new Datatable(el())

      table.sort('v', 'asc')
      const ascending = read()
      expect(ascending.slice(0, 4)).toEqual(['-5', '-3', '2', '1e3'])
      expect(ascending.at(-1)).toBe('')
      expect(ascending.slice(4, 7).sort()).toEqual(['-3x', '1f', 'b'])

      table.sort('v', 'desc')
      expect(read()).toEqual([...ascending.slice(0, 7).reverse(), ''])
    })

    it('should sort by the value attribute of a cell', () => {
      create().sort('date')

      expect(names()).toEqual(['Item 3', 'Item 20', 'item 2', 'Item 1', 'Item 10'])
    })

    it('should sort numbers as numbers and keep equal rows in the order of the markup', () => {
      fixtureEl.innerHTML = markup().replaceAll(' pcs', '')
      const table = new Datatable(el())
      table.sort('sort-amount')
      expect(names()).toEqual(['item 2', 'Item 3', 'Item 20', 'Item 10', 'Item 1'])

      table.sort('sort-amount', 'desc')
      expect(names()).toEqual(['Item 1', 'Item 10', 'Item 20', 'item 2', 'Item 3'])
    })

    it('should sort numbers with a unit the natural way', () => {
      create().sort('sort-amount')

      expect(names()).toEqual(['item 2', 'Item 3', 'Item 20', 'Item 10', 'Item 1'])
    })

    it('should put the rows back for an empty key', () => {
      const table = create()
      table.sort('sort-name', 'desc')
      table.sort('')

      expect(names()).toEqual(['Item 10', 'item 2', 'Item 1', 'Item 3', 'Item 20'])
      expect(fixtureEl.querySelectorAll('.asc, .desc, [aria-sort]')).toHaveLength(0)
    })

    it('should sort on a click, mark the button and set aria-sort', () => {
      create()
      sortButton(0).click()

      expect(names()[0]).toBe('Item 1')
      expect(sortButton(0).classList.contains('asc')).toBe(true)
      expect(sortButton(0).closest('th')!.getAttribute('aria-sort')).toBe('ascending')

      sortButton(0).click()
      expect(sortButton(0).classList.contains('desc')).toBe(true)
      expect(sortButton(0).classList.contains('asc')).toBe(false)
      expect(sortButton(0).closest('th')!.getAttribute('aria-sort')).toBe('descending')

      sortButton(3).click()
      expect(sortButton(0).classList.contains('desc')).toBe(false)
      expect(sortButton(0).closest('th')!.hasAttribute('aria-sort')).toBe(false)
      expect(sortButton(3).closest('th')!.getAttribute('aria-sort')).toBe('ascending')
      expect(names()[0]).toBe('Item 3')
    })

    it('should go back to the first page', () => {
      const table = create('data-bs-per-page="2"')
      table.page(3)
      table.sort('sort-name')

      expect(table.getState().page).toBe(1)
    })
  })

  describe('search', () => {
    it('should keep the rows that have every word, in any column and any case', () => {
      const table = create()
      table.search('  BERLIN item ')

      expect(names()).toEqual(['Item 10', 'Item 20'])
      expect(table.getState()).toMatchObject({ matched: 2, total: 5, query: 'BERLIN item' })
    })

    it('should search while the user types in the field', () => {
      create()
      type('zur')
      expect(names()).toEqual(['Item 3'])

      type('')
      expect(names()).toHaveLength(5)
    })

    it('should show the empty state when nothing matches', () => {
      create()
      const empty = fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-empty]')!
      type('nothing like this')

      expect(names()).toEqual([])
      expect(empty.hidden).toBe(false)
      expect(info()).toContain('0-0 of 0 (5)')

      type('item')
      expect(empty.hidden).toBe(true)
    })

    it('should use a field outside the table', () => {
      fixtureEl.innerHTML = `<input id="outside">${markup()}`
      new Datatable(el(), { search: '#outside' })
      const input = fixtureEl.querySelector<HTMLInputElement>('#outside')!
      input.value = 'amsterdam'
      input.dispatchEvent(new Event('input', { bubbles: true }))

      expect(names()).toEqual(['Item 1'])
    })

    it('should start with the text the field already has', () => {
      fixtureEl.innerHTML = markup().replace('data-bs-datatable-search', 'data-bs-datatable-search value="zurich"')
      new Datatable(el())

      expect(names()).toEqual(['Item 3'])
    })

    it('should keep the sort', () => {
      const table = create()
      table.sort('sort-name', 'desc')
      table.search('berlin')

      expect(names()).toEqual(['Item 20', 'Item 10'])
    })
  })

  describe('pages', () => {
    it('should cut the rows into pages', () => {
      const table = create('data-bs-per-page="2"')
      expect(names()).toEqual(['Item 10', 'item 2'])

      table.page(3)
      expect(names()).toEqual(['Item 20'])
      expect(table.getState()).toMatchObject({ page: 3, pages: 3, from: 5, to: 5 })
    })

    it('should keep the page inside the range', () => {
      const table = create('data-bs-per-page="2"')
      table.page(99)
      expect(table.getState().page).toBe(3)

      table.page(-4)
      expect(table.getState().page).toBe(1)
    })

    it('should build the page links, with the current one marked', () => {
      create('data-bs-per-page="2"')

      expect(pageLinks()).toEqual(['previous', '1', '2', '3', 'next'])
      expect(fixtureEl.querySelector('.page-item.active')!.textContent).toBe('1')
      expect(fixtureEl.querySelector('[aria-current="page"]')!.getAttribute('aria-label')).toBe('Page 1')
      expect(fixtureEl.querySelector('.page-item')!.classList.contains('disabled')).toBe(true)
      expect(fixtureEl.querySelector('[data-bs-datatable-page="previous"]')!.getAttribute('aria-label')).toBe('Previous page')
    })

    it('should leave pages out with a gap mark', () => {
      fixtureEl.innerHTML = markup(
        'data-bs-per-page="1"',
        Array.from({ length: 12 }, (_, index) => [`Row ${index}`, 'x', index, '2026-01-01'] as [string, string, number, string]),
      )
      const table = new Datatable(el())
      table.page(6)

      expect(pageLinks()).toEqual(['previous', '1', '…', '5', '6', '7', '…', '12', 'next'])
    })

    it('should change the page on a click', () => {
      const table = create('data-bs-per-page="2"')
      fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-page="2"]')!.click()
      expect(table.getState().page).toBe(2)

      fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-page="next"]')!.click()
      expect(table.getState().page).toBe(3)

      fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-page="next"]')!.click()
      expect(table.getState().page).toBe(3)

      fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-page="previous"]')!.click()
      expect(names()).toEqual(['Item 1', 'Item 3'])
    })

    it('should keep focus on the page link that was used', () => {
      const table = create('data-bs-per-page="2"')
      const next = (): HTMLElement => fixtureEl.querySelector<HTMLElement>('[data-bs-datatable-page="next"]')!
      next().focus()
      next().click()
      expect(document.activeElement).toBe(next())

      // On the last page "next" is disabled, so focus goes to the current page
      next().click()
      expect(table.getState().page).toBe(3)
      expect(document.activeElement).toBe(fixtureEl.querySelector('[aria-current="page"]'))
    })

    it('should hide the page links when there is one page', () => {
      const table = create('data-bs-per-page="2"')
      const pagination = fixtureEl.querySelector<HTMLElement>('.pagination')!
      expect(pagination.hidden).toBe(false)

      table.perPage(0)
      expect(pagination.hidden).toBe(true)
      expect(names()).toHaveLength(5)
    })

    it('should change the page size from a button and from a select', () => {
      const table = create()
      fixtureEl.querySelector<HTMLElement>('#two')!.click()

      expect(table.getState().perPage).toBe(2)
      expect(fixtureEl.querySelector('#two')!.classList.contains('active')).toBe(true)
      expect(fixtureEl.querySelector('#all')!.classList.contains('active')).toBe(false)
      expect(fixtureEl.querySelector<HTMLSelectElement>('#size')!.value).toBe('2')

      const select = fixtureEl.querySelector<HTMLSelectElement>('#size')!
      select.value = '3'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      expect(table.getState()).toMatchObject({ perPage: 3, pages: 2 })

      // A click on the select only opens it
      select.click()
      expect(table.getState().perPage).toBe(3)
    })

    it('should write the numbers into the text', () => {
      const table = create('data-bs-per-page="2"')
      table.page(2)

      expect(info()).toBe('3-4 of 5 (5), 2 per page, page 2/3')
    })

    it('should use the labels from the options', () => {
      create('data-bs-per-page="2"', { labelPage: 'Strona', labelNext: 'Dalej', labelPrevious: 'Wstecz' })

      expect(fixtureEl.querySelector('[data-bs-datatable-page="2"]')!.getAttribute('aria-label')).toBe('Strona 2')
      expect(fixtureEl.querySelector('[data-bs-datatable-page="next"]')!.getAttribute('aria-label')).toBe('Dalej')
    })
  })

  describe('column widths', () => {
    const LONG: typeof ROWS = [...ROWS, ['Item 30 with a name that is a lot longer than the others', 'Llanfairpwllgwyngyll', 1, '2024-01-01']]
    const widths = (): number[] => Array.from(fixtureEl.querySelectorAll('th'), (cell) => Math.round(cell.getBoundingClientRect().width))
    const createLong = (width = '900px'): Datatable => {
      fixtureEl.innerHTML = markup('data-bs-per-page="2"', LONG)
      el().style.width = width
      fixtureEl.querySelector('table')!.style.cssText = 'width: 100%; white-space: nowrap'
      // As in Tabler's stylesheet, which the tests do not load
      for (const cell of fixtureEl.querySelectorAll<HTMLElement>('th, td')) {
        cell.style.boxSizing = 'border-box'
      }
      return new Datatable(el())
    }

    // The second width is less than the table needs, so it overflows
    for (const width of ['900px', '200px']) {
      it(`should keep the columns when the rows change, in a wrapper of ${width}`, () => {
        const table = createLong(width)
        const before = widths()

        table.sort('sort-name', 'desc')
        expect(widths()).toEqual(before)
        table.page(3)
        expect(widths()).toEqual(before)
        table.search('berlin')
        expect(widths()).toEqual(before)
        table.search('no such row')
        expect(widths()).toEqual(before)
      })
    }

    it('should fit the columns again when the wrapper changes width', async () => {
      const table = createLong()
      const total = (): number => fixtureEl.querySelector('table')!.getBoundingClientRect().width

      el().style.width = '700px'
      await expect.poll(total).toBeCloseTo(700, 0)
      expect(names()).toHaveLength(2)

      const before = widths()
      table.sort('sort-name', 'desc')
      expect(widths()).toEqual(before)
    })

    it('should fit the columns when a hidden table is shown', async () => {
      fixtureEl.innerHTML = markup('data-bs-per-page="2" style="display: none"', LONG)
      const table = new Datatable(el())
      expect(fixtureEl.querySelector('th')!.style.minWidth).toBe('')

      el().style.display = ''
      await expect.poll(() => fixtureEl.querySelector('th')!.style.minWidth).not.toBe('')

      const before = widths()
      table.sort('sort-name', 'desc')
      expect(widths()).toEqual(before)
    })

    it('should give the header cells their own min-width back on dispose', () => {
      fixtureEl.innerHTML = markup()
      const [first, second] = fixtureEl.querySelectorAll('th')
      first.style.minWidth = '50px'
      new Datatable(el()).dispose()

      expect(first.style.minWidth).toBe('50px')
      expect(second.style.minWidth).toBe('')
    })
  })

  describe('events', () => {
    it('should fire update with the state after every change', () => {
      const table = create('data-bs-per-page="2"')
      const states: Array<Record<string, unknown>> = []
      el().addEventListener('update.bs.datatable', (event) => {
        const { page, matched, sort, query } = event as Event & Record<string, unknown>
        states.push({ page, matched, sort, query })
      })

      table.page(2)
      table.sort('city')
      table.search('berlin')
      table.search('berlin')

      expect(states).toEqual([
        { page: 2, matched: 5, sort: '', query: '' },
        { page: 1, matched: 5, sort: 'city', query: '' },
        { page: 1, matched: 2, sort: 'city', query: 'berlin' },
      ])
    })
  })

  describe('refresh', () => {
    it('should take in new rows and drop removed ones, also when other rows are on another page', () => {
      const table = create('data-bs-per-page="2"')
      const body = fixtureEl.querySelector('tbody')!
      body.insertAdjacentHTML('beforeend', '<tr><td class="sort-name">Item 0</td><td>Oslo</td><td class="sort-amount">1 pcs</td><td data-bs-datatable-value="2027-01-01">x</td></tr>')
      body.firstElementChild!.remove()
      table.refresh()

      expect(table.getState().total).toBe(5)
      table.perPage(0)
      expect(names()).toEqual(['item 2', 'Item 1', 'Item 3', 'Item 20', 'Item 0'])
    })

    it('should search the new text of a changed row', () => {
      const table = create()
      fixtureEl.querySelector('tbody td')!.textContent = 'Renamed'
      table.search('renamed')
      expect(names()).toEqual(['Renamed'])

      fixtureEl.querySelector('tbody td')!.textContent = 'Again'
      table.refresh()
      table.search('again')
      expect(names()).toEqual(['Again'])
    })
  })

  describe('dispose', () => {
    it('should put all rows back and clean the headers', () => {
      const table = create('data-bs-per-page="2"')
      table.sort('sort-name', 'desc')
      table.dispose()

      expect(names()).toEqual(['Item 10', 'item 2', 'Item 1', 'Item 3', 'Item 20'])
      expect(fixtureEl.querySelectorAll('.asc, .desc, [aria-sort]')).toHaveLength(0)

      sortButton(0).click()
      type('berlin')
      expect(names()).toHaveLength(5)
    })
  })
})
