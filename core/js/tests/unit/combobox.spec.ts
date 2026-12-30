import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import Combobox from '../../src/combobox'
import '../../src/bootstrap/menu'

const markup = (attributes = '', extra = ''): string => `
  <form>
    <button class="form-select combobox-toggle" type="button" data-bs-toggle="combobox" data-bs-placeholder="Pick one" ${attributes}>
      <span class="combobox-value"></span>
    </button>
    <div class="menu">
      ${extra}
      <button class="menu-item" type="button" data-bs-value="a">Alpha</button>
      <button class="menu-item" type="button" data-bs-value="b">Bravo</button>
      <button class="menu-item" type="button" data-bs-value="c" disabled>Charlie</button>
    </div>
  </form>`

describe('Combobox', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  const setup = (attributes = '', extra = ''): { toggle: HTMLElement; menu: HTMLElement; combobox: Combobox } => {
    fixtureEl.innerHTML = markup(attributes, extra)
    const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
    return { toggle, menu: fixtureEl.querySelector<HTMLElement>('.menu')!, combobox: new Combobox(toggle) }
  }

  const item = (value: string): HTMLElement => fixtureEl.querySelector(`[data-bs-value="${value}"]`)!
  const key = (target: Element, name: string): void => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
  }

  describe('constructor', () => {
    it('should show the placeholder and set ARIA attributes', () => {
      const { toggle, menu } = setup()

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick one')
      expect(fixtureEl.querySelector('.combobox-value')!.classList.contains('combobox-placeholder')).toBe(true)
      expect(toggle.getAttribute('aria-haspopup')).toBe('listbox')
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(item('a').getAttribute('role')).toBe('option')
      expect(item('c').getAttribute('aria-disabled')).toBe('true')

      const list = menu.querySelector('.combobox-list')!
      expect(menu.hasAttribute('role')).toBe(false)
      expect(list.getAttribute('role')).toBe('listbox')
      expect(toggle.getAttribute('role')).toBe('combobox')
      expect(toggle.getAttribute('aria-controls')).toBe(list.id)
      expect(item('a').id).not.toBe('')
    })

    it('should copy the label of the toggle to the list', () => {
      const { menu } = setup('aria-label="Letter"')

      expect(menu.querySelector('.combobox-list')!.getAttribute('aria-label')).toBe('Letter')
    })

    it('should read a pre-selected item', () => {
      fixtureEl.innerHTML = markup('data-bs-name="letter"').replace('class="menu-item" type="button" data-bs-value="b"', 'class="menu-item selected" type="button" data-bs-value="b"')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      new Combobox(toggle)

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Bravo')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('b')
    })
  })

  describe('data-tblr alias', () => {
    it('should read data-tblr-toggle, data-tblr-value and data-tblr-display', () => {
      fixtureEl.innerHTML = markup('data-bs-name="letter"').replaceAll('data-bs-', 'data-tblr-').replace('data-tblr-value="b"', 'data-tblr-value="b" data-tblr-display="B"')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      const combobox = new Combobox(toggle)

      expect(fixtureEl.querySelector('[data-tblr-value="a"]')!.getAttribute('role')).toBe('option')

      combobox.show()
      fixtureEl.querySelector<HTMLElement>('[data-tblr-value="b"]')!.click()

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('B')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('b')
    })

    it('should open on click of a data-tblr-toggle', () => {
      fixtureEl.innerHTML = markup().replaceAll('data-bs-', 'data-tblr-')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!

      toggle.click()

      expect(toggle.getAttribute('aria-expanded')).toBe('true')
    })
  })

  describe('show / hide', () => {
    it('should toggle the menu and fire events', () => {
      const { toggle, menu, combobox } = setup()
      const shown = vi.fn()
      const hidden = vi.fn()
      toggle.addEventListener('shown.bs.combobox', shown)
      toggle.addEventListener('hidden.bs.combobox', hidden)

      combobox.show()
      expect(menu.classList.contains('show')).toBe(true)
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      expect(shown).toHaveBeenCalledOnce()

      combobox.hide()
      expect(menu.classList.contains('show')).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(hidden).toHaveBeenCalledOnce()
    })

    it('should not show when show.bs.combobox is prevented', () => {
      const { toggle, menu, combobox } = setup()
      toggle.addEventListener('show.bs.combobox', (event) => event.preventDefault())

      combobox.show()
      expect(menu.classList.contains('show')).toBe(false)
    })

    it('should open on click of the toggle', () => {
      const { toggle, menu } = setup()
      toggle.click()
      expect(menu.classList.contains('show')).toBe(true)
    })

    it('should not open a disabled toggle', () => {
      const { menu, combobox } = setup('disabled')
      combobox.show()
      expect(menu.classList.contains('show')).toBe(false)
    })

    it('should close on an outside click and on Escape', () => {
      const { toggle, menu, combobox } = setup()

      combobox.show()
      document.body.click()
      expect(menu.classList.contains('show')).toBe(false)

      combobox.show()
      key(item('a'), 'Escape')
      expect(menu.classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(toggle)
    })
  })

  describe('show / hide focus', () => {
    it('should stay open when hide.bs.combobox is prevented', () => {
      const { toggle, menu, combobox } = setup()
      toggle.addEventListener('hide.bs.combobox', (event) => event.preventDefault())
      combobox.show()
      combobox.hide()

      expect(menu.classList.contains('show')).toBe(true)
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
    })

    it('should return focus to the toggle on Escape', () => {
      const { toggle, menu, combobox } = setup()
      combobox.show()
      item('a').focus()
      key(item('a'), 'Escape')

      expect(menu.classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(toggle)
    })
  })

  describe('menu position on open', () => {
    // The focus call scrolls the page to the focused element, so the menu has to be placed by then
    const gapsOnFocus = (toggle: HTMLElement, menu: HTMLElement): number[] => {
      const gaps: number[] = []
      menu.addEventListener('focusin', () => {
        const toggleRect = toggle.getBoundingClientRect()
        const menuRect = menu.getBoundingClientRect()
        gaps.push(Math.min(Math.abs(menuRect.top - toggleRect.bottom), Math.abs(menuRect.bottom - toggleRect.top)))
      })
      return gaps
    }

    // Far from the top of the page, where the menu is parked before it is placed
    const moveDown = (): void => {
      fixtureEl.prepend(Object.assign(document.createElement('div'), { style: 'height: 400px' }))
    }

    it('should place the menu before it focuses the search field', () => {
      const { toggle, menu, combobox } = setup('', '<div class="combobox-search"><input type="text" class="combobox-search-input"></div>')
      const gaps = gapsOnFocus(toggle, menu)
      moveDown()

      combobox.show()

      expect(gaps).toHaveLength(1)
      expect(gaps[0]).toBeLessThan(2)
    })

    it('should place the menu before the keyboard focuses an item', () => {
      const { toggle, menu } = setup()
      const gaps = gapsOnFocus(toggle, menu)
      moveDown()

      key(toggle, 'ArrowDown')

      expect(gaps[0]).toBeLessThan(2)
    })
  })

  describe('selection', () => {
    it('should select an item, update text and hidden input, and close', () => {
      const { toggle, menu, combobox } = setup('data-bs-name="letter"')
      const change = vi.fn()
      toggle.addEventListener('change.bs.combobox', change)

      combobox.show()
      item('b').click()

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Bravo')
      expect(item('b').classList.contains('selected')).toBe(true)
      expect(item('b').getAttribute('aria-selected')).toBe('true')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('b')
      expect(menu.classList.contains('show')).toBe(false)
      expect(change).toHaveBeenCalledOnce()
      expect((change.mock.calls[0][0] as CustomEvent & { value: string }).value).toBe('b')
    })

    it('should replace the previous selection', () => {
      const { combobox } = setup()
      combobox.show()
      item('a').click()
      combobox.show()
      item('b').click()

      expect(item('a').classList.contains('selected')).toBe(false)
      expect(item('a').getAttribute('aria-selected')).toBe('false')
    })

    it('should ignore disabled items', () => {
      const { combobox } = setup()
      combobox.show()
      item('c').click()

      expect(item('c').classList.contains('selected')).toBe(false)
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick one')
    })

    it('should select with Enter on a focused item', () => {
      const { combobox } = setup()
      combobox.show()
      key(item('a'), 'Enter')
      expect(item('a').classList.contains('selected')).toBe(true)
    })

    it('should end the list with "and N more" when it does not fit', () => {
      const { menu, combobox } = setup('data-bs-multiple="true"')
      const value = fixtureEl.querySelector<HTMLElement>('.combobox-value')!
      Object.assign(value.style, { display: 'flex', width: '110px', overflow: 'hidden' })
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.click()

      const label = value.querySelector<HTMLElement>('.text-truncate')!
      Object.assign(label.style, { overflow: 'hidden', whiteSpace: 'nowrap', display: 'block', width: '60px' })
      combobox._layoutList(['Alpha', 'Bravo', 'Charlie'])

      expect(label.textContent).toMatch(/^Alpha and 2 more$/)
    })

    it('should join the values of a multiple markup combobox in the hidden input', () => {
      const { menu } = setup('data-bs-multiple="true" data-bs-name="letters"')
      item('a').click()
      item('b').click()

      expect(fixtureEl.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('a,b')
      expect(menu.querySelector('.combobox-list')!.getAttribute('aria-multiselectable')).toBe('true')
    })

    it('should support multiple selection and keep the menu open', () => {
      const { menu, combobox } = setup('data-bs-multiple="true" data-bs-name="letters"')

      combobox.show()
      item('a').click()
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Alpha')
      item('b').click()

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Alpha, Bravo')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letters"]')!.value).toBe('a,b')
      expect(menu.classList.contains('show')).toBe(true)

      item('a').click()
      expect(item('a').classList.contains('selected')).toBe(false)
    })
  })

  describe('keyboard', () => {
    it('should open on ArrowDown and focus the first item', () => {
      const { toggle, menu } = setup()
      key(toggle, 'ArrowDown')

      expect(menu.classList.contains('show')).toBe(true)
      expect(document.activeElement).toBe(item('a'))
    })

    it('should not hand arrow keys in the menu to the Menu data API', () => {
      const { combobox } = setup()
      const onError = vi.fn((event: Event) => event.preventDefault())
      window.addEventListener('error', onError)
      combobox.show()
      item('a').focus()

      key(item('a'), 'ArrowDown')
      key(item('b'), 'Escape')
      window.removeEventListener('error', onError)

      expect(onError).not.toHaveBeenCalled()
      expect(document.activeElement).toBe(fixtureEl.querySelector('.combobox-toggle'))
    })

    it('should move between enabled items with arrows, Home and End', () => {
      const { combobox } = setup()
      combobox.show()
      item('a').focus()

      key(item('a'), 'ArrowDown')
      expect(document.activeElement).toBe(item('b'))
      key(item('b'), 'Home')
      expect(document.activeElement).toBe(item('a'))
      key(item('a'), 'End')
      expect(document.activeElement).toBe(item('b'))
    })
  })

  describe('search', () => {
    const search = '<div class="combobox-search"><input type="text" class="combobox-search-input"></div><div class="combobox-no-results d-none">None</div>'

    it('should filter items and show the empty message', () => {
      setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      const empty = fixtureEl.querySelector('.combobox-no-results')!

      input.value = 'alp'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      expect(item('a').style.display).toBe('')
      expect(item('b').style.display).toBe('none')
      expect(empty.classList.contains('d-none')).toBe(true)

      input.value = 'zzz'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      expect(empty.classList.contains('d-none')).toBe(false)
    })

    it('should ignore accents when searchNormalize is on', () => {
      fixtureEl.innerHTML = markup('data-bs-search-normalize="true"', search).replace('Alpha', 'Ålpha')
      new Combobox(fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!

      input.value = 'alpha'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      expect(item('a').style.display).toBe('')
    })

    it('should describe the search field and the empty message for assistive technology', () => {
      const { menu } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!

      expect(input.getAttribute('role')).toBe('combobox')
      expect(input.getAttribute('aria-controls')).toBe(menu.querySelector('.combobox-list')!.id)
      expect(input.getAttribute('aria-autocomplete')).toBe('list')
      expect(fixtureEl.querySelector('.combobox-no-results')!.getAttribute('role')).toBe('status')
      expect(menu.querySelector('.combobox-list')!.contains(input)).toBe(false)
    })

    it('should point aria-activedescendant at the highlighted item', () => {
      const { combobox } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()

      type(input, 'bra')
      expect(input.getAttribute('aria-activedescendant')).toBe(item('b').id)

      type(input, '')
      expect(input.hasAttribute('aria-activedescendant')).toBe(false)
    })

    it('should open and start the search when typing on the closed toggle', () => {
      const { toggle, menu } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      toggle.focus()
      key(toggle, 'b')

      expect(menu.classList.contains('show')).toBe(true)
      expect(input.value).toBe('b')
      expect(item('a').style.display).toBe('none')
      expect(document.activeElement).toBe(input)
    })

    it('should leave Home and End to the search field', () => {
      const { combobox } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()

      const event = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
      input.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(input)
    })

    const type = (input: HTMLInputElement, value: string): void => {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }

    it('should highlight the first match and select it on Enter without submitting the form', () => {
      const { combobox, toggle } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      const submit = vi.fn((event: Event) => event.preventDefault())
      fixtureEl.querySelector('form')!.addEventListener('submit', submit)
      combobox.show()

      type(input, 'bra')
      expect(item('b').classList.contains('focus')).toBe(true)
      expect(item('a').classList.contains('focus')).toBe(false)

      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
      expect(submit).not.toHaveBeenCalled()
      expect(item('b').classList.contains('selected')).toBe(true)
      expect(item('b').classList.contains('focus')).toBe(false)
      expect(document.activeElement).toBe(toggle)
    })

    it('should not highlight an item or select on Enter with an empty search', () => {
      const { combobox, menu } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()

      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
      expect(menu.querySelector('.focus')).toBeNull()
      expect(menu.querySelector('.selected')).toBeNull()
      expect(menu.classList.contains('show')).toBe(true)
    })

    it('should move from the search field past the highlighted item on ArrowDown', () => {
      const { combobox } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()

      type(input, 'a')
      expect(item('a').classList.contains('focus')).toBe(true)

      key(input, 'ArrowDown')
      expect(document.activeElement).toBe(item('b'))
      expect(item('a').classList.contains('focus')).toBe(false)
    })

    it('should return to the search field on ArrowUp from the first item', () => {
      const { combobox } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()
      item('a').focus()

      key(item('a'), 'ArrowUp')
      expect(document.activeElement).toBe(input)
    })

    it('should move focus to the search field when typing on an item', () => {
      const { combobox } = setup('data-bs-search="true"', search)
      const input = fixtureEl.querySelector<HTMLInputElement>('.combobox-search-input')!
      combobox.show()
      item('b').focus()

      key(item('b'), ' ')
      expect(document.activeElement).not.toBe(input)

      combobox.show()
      item('b').focus()
      key(item('b'), 'x')
      expect(document.activeElement).toBe(input)
    })
  })

  describe('dispose', () => {
    it('should remove the hidden input and the instance', () => {
      const { toggle, combobox } = setup('data-bs-name="letter"')
      combobox.dispose()

      expect(fixtureEl.querySelector('input[name="letter"]')).toBeNull()
      expect(Combobox.getInstance(toggle)).toBeNull()
    })
  })
  describe('getValue / setValue', () => {
    it('should return null or an empty array when nothing is selected', () => {
      expect(setup().combobox.getValue()).toBeNull()
      expect(setup('data-bs-multiple="true"').combobox.getValue()).toEqual([])
    })

    it('should set a single value and fire change', () => {
      const { toggle, combobox } = setup('data-bs-name="letter"')
      const listener = vi.fn()
      toggle.addEventListener('change.bs.combobox', listener)

      combobox.setValue('b')

      expect(combobox.getValue()).toBe('b')
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Bravo')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('b')
      expect(item('b').getAttribute('aria-selected')).toBe('true')
      expect(listener).toHaveBeenCalledTimes(1)
      expect((listener.mock.calls[0][0] as Event & { value: string }).value).toBe('b')

      combobox.setValue('a')

      expect(item('b').classList.contains('selected')).toBe(false)
      expect(item('b').getAttribute('aria-selected')).toBe('false')
      expect(combobox.getValue()).toBe('a')
    })

    it('should not fire change when silent or when the value stays the same', () => {
      const { toggle, combobox } = setup()
      const listener = vi.fn()
      toggle.addEventListener('change.bs.combobox', listener)

      combobox.setValue('a', { silent: true })
      combobox.setValue('a')

      expect(combobox.getValue()).toBe('a')
      expect(listener).not.toHaveBeenCalled()
    })

    it('should clear the value with null', () => {
      const { toggle, combobox } = setup('data-bs-name="letter"')
      const listener = vi.fn()
      combobox.setValue('a')
      toggle.addEventListener('change.bs.combobox', listener)

      combobox.setValue(null)

      expect(combobox.getValue()).toBeNull()
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick one')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('')
      expect((listener.mock.calls[0][0] as Event & { value: null }).value).toBeNull()
    })

    it('should set several values, skip unknown ones and respect maxItems', () => {
      const { combobox } = setup('data-bs-multiple="true" data-bs-name="letters"')

      combobox.setValue(['b', 'x', 'a'])

      expect(combobox.getValue()).toEqual(['a', 'b'])
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letters"]')!.value).toBe('a,b')

      const limited = setup('data-bs-multiple="true" data-bs-max-items="1"').combobox
      limited.setValue(['a', 'b'])

      expect(limited.getValue()).toEqual(['a'])
    })

    it('should keep only the first value in a single combobox', () => {
      const { combobox } = setup()
      combobox.setValue(['b', 'a'])

      expect(combobox.getValue()).toBe('a')
    })

    it('should re-read items changed in the markup on refresh', () => {
      const { menu, combobox } = setup()
      menu.insertAdjacentHTML('beforeend', '<button class="menu-item selected" type="button" data-bs-value="d">Delta</button>')

      combobox.refresh()

      expect(item('d').parentElement).toBe(menu.querySelector('.combobox-list'))
      expect(item('d').getAttribute('role')).toBe('option')
      expect(item('d').getAttribute('aria-selected')).toBe('true')
      expect(combobox.getValue()).toBe('d')

      combobox.setValue('a')

      expect(combobox.getValue()).toBe('a')
    })
  })

  describe('clearable', () => {
    it('should not add a clear button by default', () => {
      const { combobox } = setup()
      combobox.setValue('a')

      expect(fixtureEl.querySelector('.combobox-clear')).toBeNull()
    })

    it('should show the clear button only when a value is selected', () => {
      const { toggle, combobox } = setup('data-bs-clearable="true" data-bs-clear-label="Reset"')
      const clear = fixtureEl.querySelector<HTMLElement>('.combobox-clear')!

      expect(toggle.classList.contains('combobox-clearable')).toBe(true)
      expect(clear.title).toBe('Reset')
      expect(clear.classList.contains('d-none')).toBe(true)

      combobox.setValue('a')

      expect(clear.classList.contains('d-none')).toBe(false)
    })

    it('should clear the value on click without opening the menu', () => {
      const { toggle, menu, combobox } = setup('data-bs-clearable="true" data-bs-name="letter"')
      const listener = vi.fn()
      combobox.setValue('a')
      toggle.addEventListener('change.bs.combobox', listener)

      fixtureEl.querySelector<HTMLElement>('.combobox-clear')!.click()

      expect(combobox.getValue()).toBeNull()
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick one')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('')
      expect(menu.classList.contains('show')).toBe(false)
      expect(listener).toHaveBeenCalledTimes(1)
    })

    it('should clear the value with clear()', () => {
      const { combobox } = setup('data-bs-multiple="true"')
      combobox.setValue(['a', 'b'])
      combobox.clear()

      expect(combobox.getValue()).toEqual([])
    })

    it('should clear a single value on Delete and Backspace', () => {
      const { toggle, combobox } = setup('data-bs-clearable="true"')

      combobox.setValue('a')
      key(toggle, 'Delete')
      expect(combobox.getValue()).toBeNull()

      combobox.setValue('b')
      key(toggle, 'Backspace')
      expect(combobox.getValue()).toBeNull()
    })

    it('should keep the value on Delete when not clearable', () => {
      const { toggle, combobox } = setup()
      combobox.setValue('a')
      key(toggle, 'Delete')

      expect(combobox.getValue()).toBe('a')
    })

    it('should keep the value on Delete when the toggle is disabled', () => {
      const { toggle, combobox } = setup('data-bs-clearable="true"')
      combobox.setValue('a')
      toggle.classList.add('disabled')
      key(toggle, 'Delete')

      expect(combobox.getValue()).toBe('a')
    })

    it('should render the clear button as a named button next to the toggle', () => {
      const { toggle } = setup('data-bs-clearable="true" data-bs-clear-label="Reset"')
      const clear = fixtureEl.querySelector<HTMLElement>('.combobox-clear')!

      expect(clear.tagName).toBe('BUTTON')
      expect(clear.getAttribute('aria-label')).toBe('Reset')
      expect(toggle.contains(clear)).toBe(false)
      expect(toggle.parentElement!.classList.contains('combobox-control')).toBe(true)
      expect(toggle.querySelector('button')).toBeNull()
    })

    it('should move the focus to the toggle after clearing', () => {
      const { toggle, combobox } = setup('data-bs-clearable="true"')
      combobox.setValue('a')
      fixtureEl.querySelector<HTMLElement>('.combobox-clear')!.click()

      expect(document.activeElement).toBe(toggle)
    })

    it('should remove the clear button on dispose', () => {
      const { toggle, combobox } = setup('data-bs-clearable="true"')
      combobox.dispose()

      expect(fixtureEl.querySelector('.combobox-clear')).toBeNull()
      expect(toggle.classList.contains('combobox-clearable')).toBe(false)
      expect(fixtureEl.querySelector('.combobox-control')).toBeNull()
      expect(fixtureEl.contains(toggle)).toBe(true)
    })
  })

  describe('native select', () => {
    const selectMarkup = (attributes = '', extra = ''): string => `
      <form>
        <label for="fruit">Fruit</label>
        <select id="fruit" class="form-select is-invalid" data-placeholder="Pick a fruit" ${attributes}>
          ${extra}
          <option value="a">Apple</option>
          <option value="b" data-custom-properties='<span class="avatar">B</span>'>Banana</option>
          <optgroup label="Citrus">
            <option value="c">Cherry</option>
            <option value="d" disabled>Date</option>
          </optgroup>
        </select>
      </form>`

    const setupSelect = (attributes = '', extra = '', config: Record<string, unknown> = {}): { select: HTMLSelectElement; toggle: HTMLElement; menu: HTMLElement; combobox: Combobox } => {
      fixtureEl.innerHTML = selectMarkup(attributes, extra)
      const select = fixtureEl.querySelector('select')!
      const combobox = new Combobox(select, config)
      return { select, toggle: fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!, menu: fixtureEl.querySelector<HTMLElement>('.menu')!, combobox }
    }

    it('should open a long menu at the chosen item', () => {
      const { menu, combobox } = setupSelect('', '', { search: false })
      const list = menu.querySelector<HTMLElement>('.combobox-list')!
      Object.assign(list.style, { maxHeight: '60px', overflowY: 'auto', position: 'relative' })
      for (const item of menu.querySelectorAll<HTMLElement>('.menu-item')) {
        Object.assign(item.style, { display: 'block', height: '30px' })
      }

      combobox._select!.value = 'c'
      combobox.sync()
      combobox.show()

      expect(list.scrollTop).toBeGreaterThan(0)
    })

    it('should make the menu at least as wide as the toggle', () => {
      const { toggle, menu, combobox } = setupSelect()

      toggle.style.display = 'block'
      toggle.style.width = '240px'
      combobox.show()

      expect(Number.parseFloat(menu.style.minWidth)).toBeGreaterThanOrEqual(240)
    })

    it('should build the toggle and menu from options and optgroups', () => {
      const { select, toggle, menu } = setupSelect()

      expect(select.classList.contains('combobox-native')).toBe(true)
      expect(toggle.classList.contains('combobox-toggle')).toBe(true)
      expect(toggle.classList.contains('is-invalid')).toBe(true)
      expect(toggle.getAttribute('aria-labelledby')).toBe('fruit-label')
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick a fruit')
      expect(menu.querySelectorAll('.menu-item')).toHaveLength(4)
      expect(menu.querySelector('.menu-header')!.textContent).toBe('Citrus')
      expect(menu.querySelector<HTMLButtonElement>('[data-bs-value="d"]')!.disabled).toBe(true)
      expect(menu.querySelector('.menu-item-indicator .avatar')).not.toBeNull()
      expect(menu.querySelector('.combobox-search-input')).not.toBeNull()
    })

    it('should skip the empty placeholder option and use its text as placeholder', () => {
      fixtureEl.innerHTML = '<select id="x"><option value="">Choose…</option><option value="a">Alpha</option></select>'
      const select = fixtureEl.querySelector('select')!
      new Combobox(select)

      expect(fixtureEl.querySelectorAll('.menu-item')).toHaveLength(1)
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Choose…')
    })

    it('should write the selection to the select and fire a native change', () => {
      const { select, menu, combobox } = setupSelect()
      const change = vi.fn()
      select.addEventListener('change', change)

      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()

      expect(select.value).toBe('c')
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Cherry')
      expect(change).toHaveBeenCalled()
      expect(menu.classList.contains('show')).toBe(false)
    })

    it('should show a shortcut and a badge of the item in the toggle', () => {
      fixtureEl.innerHTML = markup().replace('>Alpha</button>', '><span class="menu-item-label">Alpha</span><kbd class="ms-auto">ctrl + A</kbd><span class="badge">3</span></button>')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      new Combobox(toggle)
      item('a').click()

      expect(toggle.querySelector('.combobox-value kbd')!.textContent).toBe('ctrl + A')
      expect(toggle.querySelector('.combobox-value .badge')!.textContent).toBe('3')
      expect(toggle.querySelector('.combobox-value .text-truncate')!.textContent).toBe('Alpha')
    })

    it('should show the option markup in the toggle', () => {
      const { menu, toggle, combobox } = setupSelect()
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.click()

      expect(toggle.querySelector('.avatar')).not.toBeNull()
      expect(toggle.textContent).toContain('Banana')
    })

    it('should pick up a value set from code after refresh', () => {
      const { select, combobox } = setupSelect()
      select.value = 'a'
      combobox.refresh()

      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Apple')
    })

    it('should sync when the select fires change', () => {
      const { select, toggle } = setupSelect()
      select.value = 'b'
      select.dispatchEvent(new Event('change', { bubbles: true }))

      expect(toggle.textContent).toContain('Banana')
    })

    it('should render tags for multiple and deselect one from the menu', () => {
      const { select, toggle, menu, combobox } = setupSelect('multiple')
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()

      expect([...select.selectedOptions].map((option) => option.value)).toEqual(['a', 'c'])
      expect(fixtureEl.querySelectorAll('.combobox-tag')).toHaveLength(2)
      expect(menu.classList.contains('show')).toBe(true)

      expect(toggle.querySelector('.btn-close')).toBeNull()

      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      expect([...select.selectedOptions].map((option) => option.value)).toEqual(['c'])
    })

    it('should remove the last tag on Backspace', () => {
      const { select, toggle, menu, combobox } = setupSelect('multiple')
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()
      key(toggle, 'Backspace')

      expect([...select.selectedOptions].map((option) => option.value)).toEqual(['a'])
    })

    it('should collapse tags that do not fit into a +N tag', () => {
      const { toggle, menu, combobox } = setupSelect('multiple')
      const value = fixtureEl.querySelector<HTMLElement>('.combobox-value')!
      Object.assign(value.style, { display: 'flex', width: '90px', overflow: 'hidden' })
      combobox.show()

      for (const option of ['a', 'b', 'c']) {
        menu.querySelector<HTMLElement>(`[data-bs-value="${option}"]`)!.click()
      }

      for (const tag of fixtureEl.querySelectorAll<HTMLElement>('.combobox-tag')) {
        tag.style.flexShrink = '0'
      }

      combobox._layoutTags()

      const more = toggle.querySelector('.combobox-tag-more')!
      const hidden = toggle.querySelectorAll('.combobox-tag.d-none').length

      expect(hidden).toBeGreaterThan(0)
      expect(more.textContent).toBe(`+${hidden}`)
      expect(toggle.querySelectorAll('.combobox-tag:not(.d-none)').length).toBeGreaterThanOrEqual(1)
    })

    it('should keep every tag when tagsOverflow is wrap', () => {
      const { toggle, menu, combobox } = setupSelect('multiple', '', { tagsOverflow: 'wrap' })
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.click()

      expect(toggle.querySelector('.combobox-tag-more')).toBeNull()
      expect(toggle.querySelector('.combobox-tags-wrap')).not.toBeNull()
    })

    it('should respect maxItems', () => {
      const { select, menu, combobox } = setupSelect('multiple', '', { maxItems: 1 })
      combobox.show()
      menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()
      menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.click()

      expect([...select.selectedOptions].map((option) => option.value)).toEqual(['a'])
    })

    it('should hide a group header when search matches none of its items', () => {
      const { menu } = setupSelect()
      const input = menu.querySelector<HTMLInputElement>('.combobox-search-input')!
      input.value = 'apple'
      input.dispatchEvent(new Event('input', { bubbles: true }))

      expect(menu.querySelector<HTMLElement>('.menu-header')!.style.display).toBe('none')
    })

    it('should move the menu into the container', () => {
      setupSelect('', '', { container: 'body' })
      const menu = document.querySelector<HTMLElement>('body > .menu')

      expect(menu).not.toBeNull()
      menu!.remove()
    })

    it('should not build a search input when search is false', () => {
      const { menu } = setupSelect('', '', { search: false })
      expect(menu.querySelector('.combobox-search-input')).toBeNull()
    })

    it('should disable the toggle for a disabled select', () => {
      const { toggle, menu, combobox } = setupSelect('disabled')
      combobox.show()
      expect(menu.classList.contains('show')).toBe(false)
      expect(toggle.hasAttribute('disabled')).toBe(true)
    })

    it('should forward focus from the select to the toggle', () => {
      const { select, toggle } = setupSelect()
      select.focus()
      expect(document.activeElement).toBe(toggle)
    })

    it('should follow a form reset', async () => {
      const { select, toggle } = setupSelect('', '<option value="z" selected>Zucchini</option>')
      select.value = 'a'
      select.dispatchEvent(new Event('change'))
      expect(toggle.textContent).toBe('Apple')

      select.form!.reset()
      await new Promise((resolve) => setTimeout(resolve))

      expect(select.value).toBe('z')
      expect(toggle.textContent).toBe('Zucchini')
    })

    it('should go back to the placeholder on a form reset', async () => {
      const { select, toggle, menu } = setupSelect()
      menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.click()

      select.form!.reset()
      await new Promise((resolve) => setTimeout(resolve))

      expect(select.selectedIndex).toBe(-1)
      expect(toggle.textContent).toBe('Pick a fruit')
    })

    it('should keep a value set from code before init', () => {
      fixtureEl.innerHTML = selectMarkup()
      const select = fixtureEl.querySelector('select')!
      select.value = 'c'
      new Combobox(select)

      expect(select.value).toBe('c')
      expect(select.nextElementSibling!.textContent).toBe('Cherry')
    })

    it('should copy disabled and validation classes on refresh', () => {
      const { select, toggle, combobox } = setupSelect()
      select.disabled = true
      select.classList.replace('is-invalid', 'is-valid')
      combobox.refresh()

      expect(toggle.hasAttribute('disabled')).toBe(true)
      expect(toggle.classList.contains('is-valid')).toBe(true)
      expect(toggle.classList.contains('is-invalid')).toBe(false)
    })

    it('should keep aria-expanded when synced while open', () => {
      const { toggle, combobox } = setupSelect()
      combobox.show()
      combobox.sync()

      expect(toggle.getAttribute('aria-expanded')).toBe('true')
    })

    it.each(['Enter', ' '])('should open with "%s" on the toggle', (name) => {
      const { toggle, combobox } = setupSelect()
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
      toggle.dispatchEvent(event)

      expect(combobox._isShown()).toBe(true)
      // Without this the browser clicks the button and closes the menu again
      expect(event.defaultPrevented).toBe(true)
    })

    it('should close when Tab moves the focus out of the combobox', () => {
      const { toggle, combobox } = setupSelect()
      const outside = document.createElement('button')
      fixtureEl.append(outside)
      const tabTo = (element: HTMLElement): void => {
        element.focus()
        element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true }))
      }
      combobox.show()

      tabTo(toggle)
      expect(combobox._isShown()).toBe(true)

      tabTo(combobox._menu.querySelector<HTMLElement>('.menu-item')!)
      expect(combobox._isShown()).toBe(true)

      tabTo(outside)
      expect(combobox._isShown()).toBe(false)
    })

    it('should return focus to the toggle on Tab', () => {
      const { toggle, combobox } = setupSelect('', '', { container: 'body' })
      const menu = combobox._menu
      combobox.show()
      const first = menu.querySelector<HTMLElement>('.menu-item')!
      first.focus()
      key(first, 'Tab')

      expect(menu.classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(toggle)
      combobox.dispose()
    })

    it('should sanitize data-custom-properties', () => {
      const { menu } = setupSelect('', `<option value="x" data-custom-properties='<img src="x" onerror="alert(1)"><script>alert(1)</script><span class="avatar" style="color: red">X</span>'>X</option>`)
      const indicator = menu.querySelector('[data-bs-value="x"] .menu-item-indicator')!

      expect(indicator.querySelector('img')!.hasAttribute('onerror')).toBe(false)
      expect(indicator.querySelector('script')).toBeNull()
      expect(indicator.querySelector('.avatar')!.getAttribute('style')).toBe('color: red')
    })

    it('should not read sanitize options from data attributes', () => {
      const { combobox } = setupSelect('data-bs-sanitize="false"')
      expect(combobox._config.sanitize).toBe(true)
    })

    it('should skip sanitizing when sanitize is false', () => {
      const { menu } = setupSelect('', `<option value="x" data-custom-properties='<b data-x="1">X</b>'>X</option>`, { sanitize: false })
      expect(menu.querySelector('[data-bs-value="x"] b')!.getAttribute('data-x')).toBe('1')
    })

    it('should name the toggle and the list from the label', () => {
      const { toggle, menu } = setupSelect()
      const label = fixtureEl.querySelector('label')!

      expect(label.id).not.toBe('')
      expect(toggle.getAttribute('aria-labelledby')).toBe(label.id)
      expect(menu.querySelector('.combobox-list')!.getAttribute('aria-labelledby')).toBe(label.id)
    })

    it('should fall back to the aria-label of the select', () => {
      fixtureEl.innerHTML = '<select aria-label="Fruit"><option value="a">Apple</option></select>'
      const select = fixtureEl.querySelector('select')!
      new Combobox(select)

      expect((select.nextElementSibling as HTMLElement).getAttribute('aria-label')).toBe('Fruit')
    })

    it('should mark a multiple select as multiselectable', () => {
      const { menu } = setupSelect('multiple')

      expect(menu.querySelector('.combobox-list')!.getAttribute('aria-multiselectable')).toBe('true')
    })

    it('should tie the options of a group to its header', () => {
      const { menu } = setupSelect()
      const header = menu.querySelector<HTMLElement>('.menu-header')!

      expect(header.getAttribute('role')).toBe('presentation')
      expect(menu.querySelector('[data-bs-value="c"]')!.getAttribute('aria-describedby')).toBe(header.id)
      expect(menu.querySelector('[data-bs-value="a"]')!.hasAttribute('aria-describedby')).toBe(false)
    })

    it('should disable the options of a disabled group', () => {
      fixtureEl.innerHTML = '<select><option value="a">Apple</option><optgroup label="Citrus" disabled><option value="c">Cherry</option></optgroup></select>'
      new Combobox(fixtureEl.querySelector('select')!)
      const option = fixtureEl.querySelector<HTMLButtonElement>('[data-bs-value="c"]')!

      expect(option.disabled).toBe(true)
      expect(option.getAttribute('aria-disabled')).toBe('true')
    })

    it('should expose the required and invalid state on the toggle', () => {
      const { select, toggle, combobox } = setupSelect('required')

      expect(toggle.getAttribute('aria-required')).toBe('true')
      expect(toggle.getAttribute('aria-invalid')).toBe('true')

      select.required = false
      select.classList.remove('is-invalid')
      combobox.refresh()

      expect(toggle.hasAttribute('aria-required')).toBe(false)
      expect(toggle.hasAttribute('aria-invalid')).toBe(false)
    })

    it('should remove the last tag on Backspace in an empty search field', () => {
      const { select, menu, combobox } = setupSelect('multiple')
      select.options[0].selected = true
      select.options[1].selected = true
      combobox.refresh()
      combobox.show()

      key(menu.querySelector('.combobox-search-input')!, 'Backspace')

      expect(Array.from(select.selectedOptions).map((option) => option.value)).toEqual(['a'])
    })

    it('should set the value of the select from code', () => {
      const { select, combobox } = setupSelect()
      const listener = vi.fn()
      select.addEventListener('change', listener)

      combobox.setValue('b')

      expect(select.value).toBe('b')
      expect(combobox.getValue()).toBe('b')
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toContain('Banana')
      expect(listener).toHaveBeenCalledTimes(1)

      combobox.setValue('a', { silent: true })

      expect(select.value).toBe('a')
      expect(listener).toHaveBeenCalledTimes(1)

      combobox.setValue(null)

      expect(select.selectedOptions.length).toBe(0)
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick a fruit')
    })

    it('should set several values of a multiple select from code', () => {
      const { select, combobox } = setupSelect('multiple')

      combobox.setValue(['a', 'b'])

      expect(Array.from(select.selectedOptions).map((option) => option.value)).toEqual(['a', 'b'])
      expect(combobox.getValue()).toEqual(['a', 'b'])

      combobox.setValue([])

      expect(select.selectedOptions.length).toBe(0)
    })

    it('should remove one tag with its remove button', () => {
      const { select, menu, combobox } = setupSelect('multiple data-bs-clearable="true" data-bs-remove-label="Delete"')
      combobox.setValue(['a', 'b'])

      const remove = fixtureEl.querySelectorAll<HTMLElement>('.combobox-tag-remove')
      expect(remove.length).toBe(2)
      expect(remove[0].title).toBe('Delete Apple')

      remove[0].click()

      expect(Array.from(select.selectedOptions).map((option) => option.value)).toEqual(['b'])
      expect(fixtureEl.querySelectorAll('.combobox-tag').length).toBe(1)
      expect(menu.classList.contains('show')).toBe(false)
    })

    it('should remove the tag that was clicked when options share a value', () => {
      const { combobox } = setupSelect('multiple data-bs-clearable="true"', '<option value="a">Avocado</option>')
      combobox.setValue(['a'])

      const remove = fixtureEl.querySelectorAll<HTMLElement>('.combobox-tag-remove')
      expect(remove.length).toBe(2)

      remove[1].click()

      const tags = fixtureEl.querySelectorAll('.combobox-tag')
      expect(tags.length).toBe(1)
      expect(tags[0].textContent).toBe('Avocado')
    })

    it('should render tag remove buttons as named buttons outside the toggle', () => {
      const { toggle, combobox } = setupSelect('multiple data-bs-clearable="true"')
      combobox.setValue(['a', 'b'])

      const remove = fixtureEl.querySelector<HTMLElement>('.combobox-tag-remove')!

      expect(remove.tagName).toBe('BUTTON')
      expect(remove.getAttribute('aria-label')).toBe('Remove Apple')
      expect(toggle.querySelector('button')).toBeNull()
      expect(toggle.textContent).toBe('Apple, Banana')
    })

    it('should remove the control wrapper of a select on dispose', () => {
      const { combobox } = setupSelect('data-bs-clearable="true"')
      combobox.dispose()

      expect(fixtureEl.querySelector('.combobox-control')).toBeNull()
      expect(fixtureEl.querySelector('.combobox-toggle')).toBeNull()
    })

    it('should not add remove buttons to tags by default', () => {
      const { combobox } = setupSelect('multiple')
      combobox.setValue(['a', 'b'])

      expect(fixtureEl.querySelector('.combobox-tag-remove')).toBeNull()
    })

    it('should clear a clearable select with the clear button', () => {
      const { select, menu, combobox } = setupSelect('data-bs-clearable="true"')
      combobox.setValue('b')

      fixtureEl.querySelector<HTMLElement>('.combobox-clear')!.click()

      expect(select.selectedOptions.length).toBe(0)
      expect(fixtureEl.querySelector('.combobox-value')!.textContent).toBe('Pick a fruit')
      expect(menu.classList.contains('show')).toBe(false)
    })

    describe('create', () => {
      const typeText = (menu: HTMLElement, text: string): HTMLInputElement => {
        const input = menu.querySelector<HTMLInputElement>('.combobox-search-input')!
        input.value = text
        input.dispatchEvent(new Event('input', { bubbles: true }))
        return input
      }

      const createItem = (menu: HTMLElement): HTMLElement => menu.querySelector<HTMLElement>('.combobox-create')!

      it('should not add a create item by default', () => {
        const { menu } = setupSelect()

        expect(createItem(menu)).toBeNull()
      })

      it('should offer to add text that matches no option', () => {
        const { menu, combobox } = setupSelect('data-bs-create="true"')
        combobox.show()

        expect(createItem(menu).classList.contains('d-none')).toBe(true)

        typeText(menu, 'Fig')

        expect(createItem(menu).classList.contains('d-none')).toBe(false)
        expect(createItem(menu).textContent).toBe('Add "Fig"')
        expect(menu.querySelector('.combobox-no-results')!.classList.contains('d-none')).toBe(true)

        typeText(menu, 'apple')

        expect(createItem(menu).classList.contains('d-none')).toBe(true)
      })

      it('should add the option to the select and choose it on Enter', async () => {
        const { select, toggle, menu, combobox } = setupSelect('data-bs-create="true"')
        const listener = vi.fn()
        toggle.previousElementSibling!.addEventListener('create.bs.combobox', listener)
        combobox.show()

        key(typeText(menu, 'Fig'), 'Enter')

        await vi.waitFor(() => expect(select.value).toBe('Fig'))
        expect(select.options[select.options.length - 1].textContent).toBe('Fig')
        expect(toggle.querySelector('.combobox-value')!.textContent).toBe('Fig')
        expect(menu.querySelector('[data-bs-value="Fig"]')!.getAttribute('role')).toBe('option')
        expect(listener).toHaveBeenCalledTimes(1)
        expect((listener.mock.calls[0][0] as Event & { value: string; label: string }).label).toBe('Fig')
      })

      it('should add a tag in a multiple select and keep the menu open', async () => {
        const { select, menu, combobox } = setupSelect('multiple data-bs-create="true"')
        combobox.show()
        const input = typeText(menu, 'Fig')

        createItem(menu).click()

        await vi.waitFor(() => expect(Array.from(select.selectedOptions).map((option) => option.value)).toEqual(['Fig']))
        expect(input.value).toBe('')
        expect(createItem(menu).classList.contains('d-none')).toBe(true)
        expect(menu.classList.contains('show')).toBe(true)
      })

      it('should move the focus to the search field when the focused create item is used in a multiple select', async () => {
        const { select, menu, combobox } = setupSelect('multiple data-bs-create="true"')
        combobox.show()
        const input = typeText(menu, 'Fig')
        createItem(menu).focus()
        createItem(menu).click()

        await vi.waitFor(() => expect(select.options.length).toBe(5))
        expect(document.activeElement).toBe(input)
      })

      it('should use the create function and its promise', async () => {
        const { select, toggle, menu, combobox } = setupSelect('', '', {
          create: async (text: string) => ({ value: text.toLowerCase(), label: `${text}!` }),
          createText: 'New: %s',
        })
        combobox.show()
        typeText(menu, 'Fig')

        expect(createItem(menu).textContent).toBe('New: Fig')

        createItem(menu).click()

        await vi.waitFor(() => expect(select.value).toBe('fig'))
        expect(toggle.querySelector('.combobox-value')!.textContent).toBe('Fig!')
      })

      it('should add nothing when the create function returns null', async () => {
        const create = vi.fn(() => null)
        const { select, menu, combobox } = setupSelect('', '', { create })
        const count = select.options.length
        combobox.show()
        typeText(menu, 'Fig')
        createItem(menu).click()

        await vi.waitFor(() => expect(create).toHaveBeenCalledWith('Fig'))
        expect(select.options.length).toBe(count)
      })

      it('should select the existing option when the created value is taken', async () => {
        const { select, menu, combobox } = setupSelect('', '', { create: () => ({ value: 'b' }) })
        const count = select.options.length
        combobox.show()
        typeText(menu, 'Fig')
        createItem(menu).click()

        await vi.waitFor(() => expect(select.value).toBe('b'))
        expect(select.options.length).toBe(count)
      })

      it('should not select a disabled option returned by the create function', async () => {
        const { select, combobox } = setupSelect('', '', { create: () => ({ value: 'd' }) })
        await combobox._create('Fig')

        expect(select.value).not.toBe('d')
      })

      it('should add nothing when the created value is empty', async () => {
        const { select, combobox } = setupSelect('', '', { create: () => ({ value: '', label: 'Fig' }) })
        const count = select.options.length
        await combobox._create('Fig')

        expect(select.options.length).toBe(count)
        expect(combobox.getValue()).toBeNull()
      })

      it('should do nothing when disposed while the create function is pending', async () => {
        let resolve!: (option: { value: string }) => void
        const { select, combobox } = setupSelect('', '', { create: () => new Promise((done) => (resolve = done)) })
        const count = select.options.length
        const pending = combobox._create('Fig')
        combobox.dispose()
        resolve({ value: 'fig' })

        await expect(pending).resolves.toBeUndefined()
        expect(select.options.length).toBe(count)
      })

      it('should add nothing when maxItems is reached while the create function is pending', async () => {
        let resolve!: (option: { value: string }) => void
        const { select, combobox } = setupSelect('multiple', '', { maxItems: 1, create: () => new Promise((done) => (resolve = done)) })
        const count = select.options.length
        const pending = combobox._create('Fig')
        combobox.setValue(['a'])
        resolve({ value: 'fig' })
        await pending

        expect(select.options.length).toBe(count)
        expect(combobox.getValue()).toEqual(['a'])
      })

      it('should expose the create item as an option owned by the listbox', () => {
        const { menu } = setupSelect('data-bs-create="true"')
        const list = menu.querySelector('.combobox-list')!

        expect(createItem(menu).getAttribute('role')).toBe('option')
        expect(createItem(menu).getAttribute('aria-selected')).toBe('false')
        expect(list.getAttribute('aria-owns')).toBe(createItem(menu).id)
      })

      it('should add nothing when the create event is prevented', async () => {
        const { select, menu, combobox } = setupSelect('data-bs-create="true"')
        const listener = vi.fn((event: Event) => event.preventDefault())
        select.addEventListener('create.bs.combobox', listener)
        const count = select.options.length
        combobox.show()
        typeText(menu, 'Fig')
        createItem(menu).click()

        await vi.waitFor(() => expect(listener).toHaveBeenCalled())
        expect(select.options.length).toBe(count)
      })

      it('should add an item to a combobox written in the markup', async () => {
        const { menu, combobox } = setup('data-bs-create="true" data-bs-name="letter"', '<input class="combobox-search-input" type="text">')
        combobox.show()
        typeText(menu, 'Delta')
        createItem(menu).click()

        await vi.waitFor(() => expect(combobox.getValue()).toBe('Delta'))
        expect(item('Delta').parentElement).toBe(menu.querySelector('.combobox-list'))
        expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('Delta')

        combobox.dispose()

        expect(createItem(menu)).toBeNull()
      })
    })

    describe('render', () => {
      it('should render options with a function and keep the check mark', () => {
        const option = vi.fn((data: { value: string; label: string }) => `<strong class="custom">${data.label}</strong>`)
        const { menu } = setupSelect('', '', { render: { option } })
        const banana = menu.querySelector<HTMLElement>('[data-bs-value="b"]')!

        expect(banana.querySelector('.custom')!.textContent).toBe('Banana')
        expect(banana.querySelector('.menu-item-label')).toBeNull()
        expect(banana.querySelector('.avatar')).toBeNull()
        expect(banana.querySelector('.menu-item-check')).not.toBeNull()
        expect(option).toHaveBeenCalledTimes(4)
      })

      it('should pass the value, label, hint, disabled state and dataset', () => {
        const option = vi.fn(() => '')
        setupSelect('', '<option value="x" data-hint="Hint" data-color="red" disabled>Extra</option>', { render: { option } })

        expect(option.mock.calls[0][0]).toMatchObject({ value: 'x', label: 'Extra', hint: 'Hint', disabled: true })
        expect((option.mock.calls[0][0] as { dataset: DOMStringMap }).dataset.color).toBe('red')
      })

      it('should sanitize a returned string and keep a returned element as it is', () => {
        const { menu } = setupSelect('', '', {
          render: {
            option: (data: { value: string; label: string }) => {
              if (data.value === 'a') {
                return `<img src="x" onerror="alert(1)"><script>alert(1)</script>${data.label}`
              }

              const element = document.createElement('em')
              element.setAttribute('onclick', 'void 0')
              element.textContent = data.label
              return element
            },
          },
        })
        const apple = menu.querySelector<HTMLElement>('[data-bs-value="a"]')!

        expect(apple.querySelector('script')).toBeNull()
        expect(apple.querySelector('img')!.hasAttribute('onerror')).toBe(false)
        expect(menu.querySelector('[data-bs-value="b"] em')!.hasAttribute('onclick')).toBe(true)
      })

      it('should search by the plain label, not by the rendered markup', () => {
        const { menu, combobox } = setupSelect('', '', { render: { option: (data: { label: string }) => `<span>zzz ${data.label}</span>` } })
        combobox.show()
        const input = menu.querySelector<HTMLInputElement>('.combobox-search-input')!

        input.value = 'zzz'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        expect(menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.style.display).toBe('none')

        input.value = 'app'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        expect(menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.style.display).toBe('')
        expect(menu.querySelector<HTMLElement>('[data-bs-value="b"]')!.style.display).toBe('none')
      })

      it('should render the selected value with a function', () => {
        const { toggle, combobox } = setupSelect('', '', { render: { value: (data: { label: string }) => `<b>${data.label}!</b>` } })
        combobox.setValue('b')

        expect(toggle.querySelector('.combobox-value')!.innerHTML).toBe('<b>Banana!</b>')
        expect(toggle.querySelector('.avatar')).toBeNull()
      })

      it('should render tags with a function', () => {
        const { combobox } = setupSelect('multiple', '', { clearable: true, render: { tag: (data: { value: string }) => `<i>${data.value}</i>` } })
        combobox.setValue(['a', 'b'])
        const tags = fixtureEl.querySelectorAll('.combobox-tag')

        expect(tags.length).toBe(2)
        expect(tags[1].querySelector('i')!.textContent).toBe('b')
        expect(tags[1].querySelector('.combobox-tag-remove')).not.toBeNull()
      })

      it('should not read render from a data attribute', () => {
        const { toggle, combobox } = setupSelect('data-bs-render="{}"')
        combobox.setValue('a')

        expect(toggle.querySelector('.combobox-value')!.textContent).toBe('Apple')
      })
    })

    describe('sortable', () => {
      const sortable = 'multiple data-bs-sortable="true" data-bs-tags-overflow="wrap"'

      const tags = (): HTMLElement[] => Array.from(fixtureEl.querySelectorAll<HTMLElement>('.combobox-tag'))

      // `document.elementFromPoint()` finds nothing in the off-screen fixture.
      beforeEach(() => {
        Object.assign(fixtureEl.style, { position: 'fixed', top: '0', left: '0' })
      })

      afterEach(() => {
        Object.assign(fixtureEl.style, { position: 'absolute', top: '-10000px', left: '-10000px' })
      })

      const labels = (): string[] => tags().map((tag) => tag.querySelector('.text-truncate')!.textContent)

      const altKey = (target: Element, name: string): void => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: name, altKey: true, bubbles: true, cancelable: true }))
      }

      const pointer = (target: EventTarget, type: string, at: Element): void => {
        const rect = at.getBoundingClientRect()

        target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: rect.right - 2, clientY: rect.top + rect.height / 2 }))
      }

      it('should keep the order of the options by default', () => {
        const { menu, combobox } = setupSelect('multiple data-bs-tags-overflow="wrap"')
        menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()
        menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()

        expect(combobox.getValue()).toEqual(['a', 'c'])
        expect(tags()[0].hasAttribute('tabindex')).toBe(false)
        expect(fixtureEl.querySelector('.combobox-control')).toBeNull()
      })

      it('should stay off when tags are counted', () => {
        const { menu, combobox } = setupSelect('multiple data-bs-sortable="true"')
        menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()
        menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()

        expect(combobox.getValue()).toEqual(['a', 'c'])
        expect(fixtureEl.querySelector('.combobox-sortable')).toBeNull()
      })

      it('should keep the tags and the options in the order they were chosen', () => {
        const { select, menu, combobox } = setupSelect(sortable)
        select.name = 'fruit'
        menu.querySelector<HTMLElement>('[data-bs-value="c"]')!.click()
        menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.click()

        expect(labels()).toEqual(['Cherry', 'Apple'])
        expect(combobox.getValue()).toEqual(['c', 'a'])
        expect(Array.from(select.options).map((option) => option.value)).toEqual(['c', 'b', 'a', 'd'])
        expect(new FormData(select.form!).getAll('fruit')).toEqual(['c', 'a'])
        expect(Array.from(menu.querySelectorAll<HTMLElement>('.menu-item')).map((item) => item.dataset.bsValue)).toEqual(['a', 'b', 'c', 'd'])
      })

      it('should render focusable tags outside the toggle without a clear button', () => {
        const { toggle, combobox } = setupSelect(sortable)
        combobox.setValue(['a', 'b'])

        expect(toggle.parentElement!.classList.contains('combobox-sortable')).toBe(true)
        expect(toggle.contains(tags()[0])).toBe(false)
        expect(tags()[0].tabIndex).toBe(0)
        expect(tags()[0].getAttribute('role')).toBe('listitem')
        expect(fixtureEl.querySelector('.combobox-clear')).toBeNull()
        expect(toggle.classList.contains('combobox-clearable')).toBe(false)
      })

      it('should use the order given to setValue()', () => {
        const { combobox } = setupSelect(sortable)
        combobox.setValue(['c', 'a'])

        expect(combobox.getValue()).toEqual(['c', 'a'])

        combobox.setValue(['a', 'c'])

        expect(labels()).toEqual(['Apple', 'Cherry'])
      })

      it('should move the focused tag with Alt and the arrow keys', () => {
        const { select, combobox } = setupSelect(sortable)
        const sort = vi.fn()
        const change = vi.fn()
        combobox.setValue(['a', 'b', 'c'])
        select.addEventListener('sort.bs.combobox', sort)
        select.addEventListener('change', change)

        tags()[0].focus()
        altKey(tags()[0], 'ArrowRight')

        expect(labels()).toEqual(['Banana', 'Apple', 'Cherry'])
        expect(document.activeElement).toBe(tags()[1])
        expect((sort.mock.calls[0][0] as Event & { value: string[] }).value).toEqual(['b', 'a', 'c'])
        expect(change).toHaveBeenCalledTimes(1)
        expect(fixtureEl.querySelector('[aria-live]')!.textContent).toBe('Apple, position 2 of 3')

        altKey(tags()[1], 'ArrowUp')

        expect(combobox.getValue()).toEqual(['a', 'b', 'c'])
      })

      it('should not move a tag past the ends or without Alt', () => {
        const { select, combobox } = setupSelect(sortable)
        const sort = vi.fn()
        combobox.setValue(['a', 'b'])
        select.addEventListener('sort.bs.combobox', sort)

        altKey(tags()[0], 'ArrowLeft')
        altKey(tags()[1], 'ArrowRight')
        key(tags()[0], 'ArrowRight')

        expect(combobox.getValue()).toEqual(['a', 'b'])
        expect(sort).not.toHaveBeenCalled()
      })

      it('should reorder the tags by dragging', () => {
        const { select, combobox } = setupSelect(sortable)
        const sort = vi.fn()
        combobox.setValue(['a', 'b', 'c'])
        select.addEventListener('sort.bs.combobox', sort)
        const [first, , last] = tags()

        pointer(first, 'pointerdown', first)
        pointer(document, 'pointermove', last)

        expect(first.classList.contains('combobox-tag-dragging')).toBe(true)

        pointer(document, 'pointerup', last)

        expect(combobox.getValue()).toEqual(['b', 'c', 'a'])
        expect(labels()).toEqual(['Banana', 'Cherry', 'Apple'])
        expect(sort).toHaveBeenCalledTimes(1)
        expect(fixtureEl.querySelector('.combobox-tag-dragging')).toBeNull()
      })

      it('should restore the tags when the drag is cancelled', () => {
        const { select, combobox } = setupSelect(sortable)
        const sort = vi.fn()
        combobox.setValue(['a', 'b', 'c'])
        select.addEventListener('sort.bs.combobox', sort)
        const [first, , last] = tags()

        pointer(first, 'pointerdown', first)
        pointer(document, 'pointermove', last)
        pointer(document, 'pointercancel', last)

        expect(labels()).toEqual(['Apple', 'Banana', 'Cherry'])
        expect(sort).not.toHaveBeenCalled()
      })

      it('should open the menu when a tag is clicked without dragging', () => {
        const { menu, combobox } = setupSelect(sortable)
        combobox.setValue(['a', 'b'])
        const [first] = tags()

        pointer(first, 'pointerdown', first)
        pointer(document, 'pointerup', first)

        expect(menu.classList.contains('show')).toBe(true)
        expect(combobox.getValue()).toEqual(['a', 'b'])
      })

      it('should not start a drag on the remove button', () => {
        const { menu, combobox } = setupSelect(`${sortable} data-bs-clearable="true"`)
        combobox.setValue(['a', 'b'])
        const remove = fixtureEl.querySelector<HTMLElement>('.combobox-tag-remove')!

        pointer(remove, 'pointerdown', remove)
        pointer(document, 'pointerup', remove)
        remove.click()

        expect(menu.classList.contains('show')).toBe(false)
        expect(combobox.getValue()).toEqual(['b'])
      })
    })

    describe('load', () => {
      type Loaded = { value: string; label?: string; hint?: string; disabled?: boolean }

      const fruits: Loaded[] = [
        { value: 'fig', label: 'Fig', hint: 'Sweet' },
        { value: 'kiwi', label: 'Kiwi' },
        { value: 'lime', label: 'Lime', disabled: true },
      ]

      const values = (menu: HTMLElement): string[] => Array.from(menu.querySelectorAll<HTMLElement>('.menu-item[data-bs-value]:not(.d-none)')).map((item) => item.dataset.bsValue!)

      const typeText = (menu: HTMLElement, text: string): void => {
        const input = menu.querySelector<HTMLInputElement>('.combobox-search-input')!
        input.value = text
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }

      it('should load the options when the menu opens', async () => {
        const load = vi.fn((_query: string, _context: { page: number; signal: AbortSignal }) => fruits)
        const { select, menu, combobox } = setupSelect('', '', { load })
        const loaded = vi.fn()
        select.addEventListener('loaded.bs.combobox', loaded)
        combobox.show()

        await vi.waitFor(() => expect(values(menu)).toEqual(['fig', 'kiwi', 'lime']))
        expect(load.mock.calls[0][0]).toBe('')
        expect(load.mock.calls[0][1].page).toBe(1)
        expect(Array.from(select.options).map((option) => option.value)).toEqual(['fig', 'kiwi', 'lime'])
        expect(menu.querySelector('[data-bs-value="fig"] .menu-item-hint')!.textContent).toBe('Sweet')
        expect(menu.querySelector<HTMLButtonElement>('[data-bs-value="lime"]')!.disabled).toBe(true)
        expect(select.value).toBe('')
        expect(loaded).toHaveBeenCalledTimes(1)
      })

      it('should pass the typed text and not filter the results itself', async () => {
        const load = vi.fn(() => fruits)
        const { menu, combobox } = setupSelect('', '', { load, loadDelay: 0 })
        combobox.show()
        typeText(menu, ' zzz ')

        await vi.waitFor(() => expect(load).toHaveBeenCalledWith('zzz', expect.anything()))
        await vi.waitFor(() => expect(values(menu)).toEqual(['fig', 'kiwi', 'lime']))
        expect(menu.querySelector<HTMLElement>('[data-bs-value="fig"]')!.style.display).toBe('')
      })

      it('should wait for loadDelay before it asks for the typed text', async () => {
        const load = vi.fn((_query: string) => fruits)
        const { menu, combobox } = setupSelect('', '', { load, loadDelay: 40 })
        combobox.show()
        await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1))

        typeText(menu, 'f')
        typeText(menu, 'fi')

        await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
        expect(load.mock.calls[1][0]).toBe('fi')
      })

      it('should drop a slow response when a newer one was asked for', async () => {
        const signals: AbortSignal[] = []
        const load = (query: string, { signal }: { signal: AbortSignal }): Promise<Loaded[]> => {
          signals.push(signal)
          return new Promise((resolve) => {
            setTimeout(() => resolve([{ value: query || 'empty' }]), query === 'slow' ? 60 : 0)
          })
        }
        const { menu, combobox } = setupSelect('', '', { load, loadDelay: 0 })
        combobox.show()
        await vi.waitFor(() => expect(values(menu)).toEqual(['empty']))

        typeText(menu, 'slow')
        await vi.waitFor(() => expect(signals.length).toBe(2))
        typeText(menu, 'fast')

        await vi.waitFor(() => expect(values(menu)).toEqual(['fast']))
        expect(signals[1].aborted).toBe(true)
        await new Promise((resolve) => {
          setTimeout(resolve, 80)
        })
        expect(values(menu)).toEqual(['fast'])
      })

      it('should keep a chosen option that is not in the new results', async () => {
        const load = (query: string): Loaded[] => (query ? [{ value: 'kiwi', label: 'Kiwi' }] : fruits)
        const { select, menu, combobox } = setupSelect('multiple', '', { load, loadDelay: 0 })
        combobox.show()
        await vi.waitFor(() => expect(values(menu)).toEqual(['fig', 'kiwi', 'lime']))

        menu.querySelector<HTMLElement>('[data-bs-value="fig"]')!.click()
        typeText(menu, 'ki')

        await vi.waitFor(() => expect(values(menu)).toEqual(['kiwi']))
        expect(Array.from(select.selectedOptions).map((option) => option.value)).toEqual(['fig'])
        expect(Array.from(select.options).map((option) => option.value)).toEqual(['fig', 'kiwi'])
        expect(fixtureEl.querySelector('.combobox-tag')!.textContent).toBe('Fig')

        typeText(menu, '')

        await vi.waitFor(() => expect(values(menu)).toEqual(['fig', 'kiwi', 'lime']))
        expect(menu.querySelector('[data-bs-value="fig"]')!.classList.contains('selected')).toBe(true)
      })

      it('should load the next page when the list is scrolled to the end', async () => {
        const load = vi.fn((_query: string, { page }: { page: number }) => ({
          items: Array.from({ length: 10 }, (_item, index) => ({ value: `${page}-${index}` })),
          hasMore: page < 3,
        }))
        const { menu, combobox } = setupSelect('', '', { load })
        const list = menu.querySelector<HTMLElement>('.combobox-list')!
        Object.assign(list.style, { maxHeight: '100px', overflowY: 'auto' })
        const rule = document.createElement('style')
        rule.textContent = '.combobox-list .menu-item { display: block; height: 30px; }'
        fixtureEl.append(rule)
        combobox.show()

        await vi.waitFor(() => expect(values(menu).length).toBe(10))
        expect(load).toHaveBeenCalledTimes(1)

        list.scrollTop = list.scrollHeight
        list.dispatchEvent(new Event('scroll'))

        await vi.waitFor(() => expect(values(menu).length).toBe(20))
        expect(load.mock.calls[1][1].page).toBe(2)
        expect(values(menu)[10]).toBe('2-0')
      })

      it('should show the loading, empty and error states', async () => {
        let finish: (items: Loaded[]) => void = () => {}
        let fail: (error: Error) => void = () => {}
        const load = (): Promise<Loaded[]> =>
          new Promise((resolve, reject) => {
            finish = resolve
            fail = reject
          })
        const { menu, combobox } = setupSelect('', '', { load, loadDelay: 0, loadingText: 'Wait', errorText: 'Oops' })
        const status = menu.querySelector<HTMLElement>('.combobox-status')!
        const empty = menu.querySelector<HTMLElement>('.combobox-no-results')!
        combobox.show()

        await vi.waitFor(() => expect(status.textContent).toBe('Wait'))
        expect(status.getAttribute('role')).toBe('status')
        expect(empty.classList.contains('d-none')).toBe(true)

        finish([])

        await vi.waitFor(() => expect(status.classList.contains('d-none')).toBe(true))
        expect(empty.classList.contains('d-none')).toBe(false)

        typeText(menu, 'x')
        await vi.waitFor(() => expect(status.textContent).toBe('Wait'))
        fail(new Error('down'))

        await vi.waitFor(() => expect(status.textContent).toBe('Oops'))
        expect(empty.classList.contains('d-none')).toBe(true)
      })

      it('should not load text shorter than minLength', async () => {
        const load = vi.fn(() => fruits)
        const { menu, combobox } = setupSelect('', '', { load, loadDelay: 0, minLength: 2 })
        combobox.show()
        typeText(menu, 'f')
        await new Promise((resolve) => {
          setTimeout(resolve, 20)
        })

        expect(load).not.toHaveBeenCalled()
        expect(menu.querySelector('.combobox-no-results')!.classList.contains('d-none')).toBe(true)

        typeText(menu, 'fi')

        await vi.waitFor(() => expect(values(menu)).toEqual(['fig', 'kiwi', 'lime']))
      })

      it('should not load when the load event is prevented', async () => {
        const load = vi.fn(() => fruits)
        const { select, combobox } = setupSelect('', '', { load })
        select.addEventListener('load.bs.combobox', (event) => event.preventDefault())
        combobox.show()
        await new Promise((resolve) => {
          setTimeout(resolve, 20)
        })

        expect(load).not.toHaveBeenCalled()
      })

      it('should abort the request on hide and on dispose', async () => {
        const signals: AbortSignal[] = []
        const load = (_query: string, { signal }: { signal: AbortSignal }): Promise<Loaded[]> => {
          signals.push(signal)
          return new Promise(() => {})
        }
        const { combobox } = setupSelect('', '', { load })
        combobox.show()
        await vi.waitFor(() => expect(signals.length).toBe(1))
        combobox.hide()

        expect(signals[0].aborted).toBe(true)

        combobox.show()
        await vi.waitFor(() => expect(signals.length).toBe(2))
        combobox.dispose()

        expect(signals[1].aborted).toBe(true)
      })

      it('should not read load from a data attribute', () => {
        const { menu } = setupSelect('data-bs-load="x"')

        expect(menu.querySelector('.combobox-status')).toBeNull()
      })
    })

    it('should restore the select on dispose', () => {
      const { select, combobox } = setupSelect()
      combobox.dispose()

      expect(select.classList.contains('combobox-native')).toBe(false)
      expect(fixtureEl.querySelector('.combobox-toggle')).toBeNull()
      expect(fixtureEl.querySelector('.menu')).toBeNull()
    })
  })

  describe('open menu', () => {
    const search = (menu: HTMLElement, value: string): HTMLInputElement => {
      const input = menu.querySelector<HTMLInputElement>('.combobox-search-input')!
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return input
    }

    const setupSelect = (config: Record<string, unknown> = {}): { select: HTMLSelectElement; menu: HTMLElement; combobox: Combobox } => {
      fixtureEl.innerHTML = '<select><option value="a">Alpha</option><option value="b">Bravo</option><option value="br">Brazil</option></select>'
      const select = fixtureEl.querySelector('select')!
      const combobox = new Combobox(select, config)
      return { select, menu: combobox._menu, combobox }
    }

    it('should close on Escape while the toggle has the focus', () => {
      const { toggle, menu, combobox } = setup()
      const outer = vi.fn()
      fixtureEl.addEventListener('keydown', outer)
      combobox.show()
      toggle.focus()

      key(toggle, 'Escape')
      expect(menu.classList.contains('show')).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(outer).not.toHaveBeenCalled()

      // A closed menu leaves the key to the page, for example to a dialog
      key(toggle, 'Escape')
      expect(outer).toHaveBeenCalledTimes(1)
      fixtureEl.removeEventListener('keydown', outer)
    })

    it('should keep the filter and drop a removed option on refresh()', () => {
      const { select, menu, combobox } = setupSelect()
      const spy = vi.fn()
      select.addEventListener('change', spy)
      combobox.show()
      const input = search(menu, 'br')
      expect(input.getAttribute('aria-activedescendant')).toBe(menu.querySelector('[data-bs-value="b"]')!.id)

      select.querySelector('[value="b"]')!.remove()
      combobox.refresh()

      expect(menu.querySelector<HTMLElement>('[data-bs-value="a"]')!.style.display).toBe('none')
      key(input, 'Enter')
      expect(select.value).toBe('br')
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should pick nothing with Enter when refresh() leaves no match', () => {
      const { select, menu, combobox } = setupSelect()
      const spy = vi.fn()
      combobox.show()
      const input = search(menu, 'bravo')
      select.addEventListener('change', spy)

      select.querySelector('[value="b"]')!.remove()
      combobox.refresh()
      key(input, 'Enter')

      expect(spy).not.toHaveBeenCalled()
      expect(menu.querySelector('.combobox-no-results')!.classList.contains('d-none')).toBe(false)
    })

    it('should close the menu and put it back on dispose() with a container', () => {
      fixtureEl.innerHTML = markup()
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      const combobox = new Combobox(toggle, { container: 'body' })
      const menu = combobox._menu
      combobox.show()

      combobox.dispose()

      expect(menu.classList.contains('show')).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(toggle.nextElementSibling).toBe(menu)

      const again = new Combobox(toggle, { container: 'body' })
      again.show()
      expect(menu.classList.contains('show')).toBe(true)
      again.dispose()
    })

    it('should leave no menu in the container when the toggle is gone', () => {
      fixtureEl.innerHTML = markup()
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      const combobox = new Combobox(toggle, { container: 'body' })
      const menu = combobox._menu
      toggle.remove()

      combobox.dispose()

      expect(menu.isConnected).toBe(false)
    })
  })

  describe('button in a form', () => {
    const reset = async (): Promise<void> => {
      fixtureEl.querySelector('form')!.reset()
      await new Promise((resolve) => setTimeout(resolve, 20))
    }

    it('should go back to the initial item on a form reset', async () => {
      fixtureEl.innerHTML = markup('data-bs-name="letter"').replace('class="menu-item" type="button" data-bs-value="a"', 'class="menu-item selected" type="button" data-bs-value="a"')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      new Combobox(toggle)
      item('b').click()
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('b')

      await reset()

      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="letter"]')!.value).toBe('a')
      expect(toggle.querySelector('.combobox-value')!.textContent).toBe('Alpha')
      expect(item('a').getAttribute('aria-selected')).toBe('true')
      expect(item('b').getAttribute('aria-selected')).toBe('false')
    })

    it('should go back to the placeholder on a form reset', async () => {
      const { toggle } = setup()
      item('b').click()

      await reset()

      expect(toggle.querySelector('.combobox-value')!.textContent).toBe('Pick one')
      expect(item('b').classList.contains('selected')).toBe(false)
    })
  })

  describe('container', () => {
    it.each(['dialog', 'drawer'])('should keep focus events of a menu outside a %s away from its focus trap', (className) => {
      fixtureEl.innerHTML = `<div class="${className}" style="display: block; visibility: visible">${markup()}</div><div id="outside"></div>`
      const combobox = new Combobox(fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!, { container: '#outside' })
      const onFocusIn = vi.fn()
      document.addEventListener('focusin', onFocusIn)

      item('a').dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      document.removeEventListener('focusin', onFocusIn)
      combobox.dispose()

      expect(onFocusIn).not.toHaveBeenCalled()
    })

    it('should let focus events through outside a dialog', () => {
      setup()
      const onFocusIn = vi.fn()
      document.addEventListener('focusin', onFocusIn)

      item('a').dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      document.removeEventListener('focusin', onFocusIn)

      expect(onFocusIn).toHaveBeenCalledTimes(1)
    })
  })

  describe('edge cases', () => {
    const setupSelect = (config: Record<string, unknown> = {}): { select: HTMLSelectElement; combobox: Combobox } => {
      fixtureEl.innerHTML = '<form><select><option value="a">Alpha</option><option value="b">Bravo</option></select></form>'
      const select = fixtureEl.querySelector('select')!
      return { select, combobox: new Combobox(select, config) }
    }

    it('should keep the selection when the form reset is prevented', async () => {
      const { select } = setupSelect({ placeholder: 'Pick one' })
      fixtureEl.querySelector<HTMLElement>('.menu-item')!.click()
      expect(select.value).toBe('a')

      select.form!.addEventListener('reset', (event) => event.preventDefault())
      select.form!.reset()
      await new Promise((resolve) => setTimeout(resolve, 20))

      expect(select.value).toBe('a')
    })

    it.each([
      ['Enter', { isComposing: true }],
      ['Escape', { isComposing: true }],
      ['Enter', { keyCode: 229 }],
    ])('should leave %s to the input method while text is composed (%o)', (name, init) => {
      const { select, combobox } = setupSelect({ search: true })
      combobox.show()
      combobox._highlight(fixtureEl.querySelectorAll<HTMLElement>('.menu-item')[1])
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init })
      combobox._searchInput!.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(false)
      expect(select.value).toBe('a')
      expect(combobox._isShown()).toBe(true)
    })

    it.each(['change', 'change.bs.combobox'])('should not throw when it is disposed in a %s listener', (name) => {
      const { select, combobox } = setupSelect()
      combobox.show()
      select.addEventListener(name, () => combobox.dispose())

      expect(() => combobox._selectItem(fixtureEl.querySelectorAll<HTMLElement>('.menu-item')[1])).not.toThrow()
      expect(Combobox.getInstance(select)).toBeNull()
      expect(select.value).toBe('b')
    })
  })

  describe('Bootstrap 6 API', () => {
    const SEARCH = '<div class="combobox-search"><input type="text" class="combobox-search-input"></div>'

    const setupWith = (config: ConstructorParameters<typeof Combobox>[1] = {}): { toggle: HTMLElement; combobox: Combobox; search: HTMLInputElement } => {
      fixtureEl.innerHTML = markup('', SEARCH)
      fixtureEl.querySelector('form')!.insertAdjacentHTML('beforeend', '<input type="hidden" id="value" name="letters">')
      const toggle = fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!
      return { toggle, combobox: new Combobox(toggle, config), search: fixtureEl.querySelector('.combobox-search-input')! }
    }

    const formValues = (): FormDataEntryValue[] => new FormData(fixtureEl.querySelector('form')!).getAll('letters')
    const typeText = (search: HTMLInputElement, value: string, init: InputEventInit = {}): void => {
      search.value = value
      search.dispatchEvent(new InputEvent('input', { bubbles: true, ...init }))
    }
    const pasteText = (search: HTMLInputElement, text: string): ClipboardEvent => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', text)
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'clipboardData', { value: clipboardData })
      search.dispatchEvent(event)
      return event
    }

    it('should have the defaults of Bootstrap', () => {
      expect(Combobox.Default).toMatchObject({ allowCustom: false, createOnBlur: false, input: null, separator: null })
    })

    describe('methods', () => {
      it('should add and remove values', () => {
        const { toggle, combobox } = setupWith({ multiple: true })
        const change = vi.fn()
        toggle.addEventListener('change.bs.combobox', change)

        expect(combobox.add('b')).toBe(item('b'))
        expect(combobox.add('a')).toBe(item('a'))
        expect(combobox.getValues()).toEqual(['a', 'b'])
        expect(change).toHaveBeenCalledTimes(2)

        expect(combobox.remove('a')).toBe(true)
        expect(combobox.remove(item('b'))).toBe(true)
        expect(combobox.getValues()).toEqual([])
        expect(change).toHaveBeenCalledTimes(4)
      })

      it('should refuse values that cannot be added', () => {
        const { toggle, combobox } = setupWith({ multiple: true, maxItems: 1 })

        expect(combobox.add('c')).toBeNull()
        expect(combobox.add('unknown')).toBeNull()
        combobox.add('a')
        expect(combobox.add('a')).toBeNull()
        expect(combobox.add('b')).toBeNull()
        expect(combobox.getValues()).toEqual(['a'])

        toggle.setAttribute('disabled', '')
        expect(combobox.remove('a')).toBe(false)
        expect(combobox.add('b')).toBeNull()
      })

      it('should return false from remove for a value that is not selected', () => {
        const { combobox } = setupWith({ multiple: true })

        expect(combobox.remove('a')).toBe(false)
        expect(combobox.remove('unknown')).toBe(false)
        expect(combobox.remove(document.body)).toBe(false)
      })

      it('should replace and clear the value in single mode', () => {
        const { toggle, combobox } = setupWith()
        const change = vi.fn()
        toggle.addEventListener('change.bs.combobox', change)

        combobox.add('a')
        combobox.add('b')
        expect(combobox.getValues()).toEqual(['b'])
        expect(combobox.getValue()).toBe('b')

        combobox.remove('b')
        expect(change.mock.calls.at(-1)![0]).toMatchObject({ value: null, item: null })
      })

      it('should remove a value by its tag', () => {
        fixtureEl.innerHTML = '<select multiple><option value="a" selected>Alpha</option><option value="b" selected>Bravo</option></select>'
        const select = fixtureEl.querySelector('select')!
        const combobox = new Combobox(select)

        expect(combobox.remove(fixtureEl.querySelector<HTMLElement>('.combobox-tag')!)).toBe(true)
        expect(combobox.getValues()).toEqual(['b'])
        expect([...select.selectedOptions].map((option) => option.value)).toEqual(['b'])
      })

      it('should focus the toggle', () => {
        const { toggle, combobox } = setupWith()
        combobox.focus()

        expect(document.activeElement).toBe(toggle)
      })

      it('should not move the focus or close the menu on add', () => {
        const { combobox, search } = setupWith()
        combobox.show()
        combobox.add('a')

        expect(combobox._isShown()).toBe(true)
        expect(document.activeElement).toBe(search)
      })

      it('should return null from add when a listener disposes the instance', () => {
        const { toggle, combobox } = setupWith({ input: fixtureEl.querySelector<HTMLInputElement>('#value') })
        toggle.addEventListener('change.bs.combobox', () => combobox.dispose())

        expect(combobox.add('a')).toBeNull()
      })
    })

    describe('allowCustom', () => {
      it('should let add create a value', () => {
        const { toggle, combobox } = setupWith({ allowCustom: true, multiple: true })
        const create = vi.fn()
        toggle.addEventListener('create.bs.combobox', create)

        expect(combobox.add('Zulu')!.textContent).toBe('Zulu')
        expect(combobox.add('  ')).toBeNull()
        expect(combobox.getValues()).toEqual(['Zulu'])
        expect(create.mock.calls[0][0]).toMatchObject({ value: 'Zulu', label: 'Zulu' })
      })

      it('should not add a value when the create event is prevented', () => {
        const { toggle, combobox } = setupWith({ allowCustom: true })
        toggle.addEventListener('create.bs.combobox', (event) => event.preventDefault())

        expect(combobox.add('Zulu')).toBeNull()
        expect(combobox.getValues()).toEqual([])
      })

      it('should add an option to a select', () => {
        fixtureEl.innerHTML = '<select multiple data-bs-allow-custom="true"><option value="a">Alpha</option></select>'
        const select = fixtureEl.querySelector('select')!
        new Combobox(select).add('Zulu')

        expect([...select.selectedOptions].map((option) => option.value)).toEqual(['Zulu'])
      })

      it('should offer the typed text in the menu', () => {
        const { combobox, search } = setupWith({ allowCustom: true })
        combobox.show()
        typeText(search, 'Zulu')
        key(search, 'Enter')

        expect(combobox.getValues()).toEqual(['Zulu'])
        expect(combobox._isShown()).toBe(false)
      })
    })

    describe('separator', () => {
      it('should add the typed parts and keep the rest as the query', () => {
        const { combobox, search } = setupWith({ allowCustom: true, multiple: true, separator: ',' })
        combobox.show()
        typeText(search, 'Zulu, alpha,Yan')

        expect(new Set(combobox.getValues())).toEqual(new Set(['a', 'Zulu']))
        expect(search.value).toBe('Yan')
        expect(combobox._isShown()).toBe(true)
        expect(document.activeElement).toBe(search)
      })

      it('should add every pasted part', () => {
        const { combobox, search } = setupWith({ allowCustom: true, multiple: true, separator: ',' })
        combobox.show()

        expect(pasteText(search, 'Xray').defaultPrevented).toBe(false)
        expect(pasteText(search, 'Zulu, , Yankee').defaultPrevented).toBe(true)
        expect(combobox.getValues()).toEqual(['Zulu', 'Yankee'])
      })

      it('should stop at maxItems', () => {
        const { combobox, search } = setupWith({ allowCustom: true, multiple: true, maxItems: 2, separator: ',' })
        combobox.show()
        pasteText(search, '1,2,3')

        expect(combobox.getValues()).toEqual(['1', '2'])
      })

      it('should wait for the end of the composition', () => {
        const { combobox, search } = setupWith({ allowCustom: true, multiple: true, separator: ',' })
        combobox.show()
        typeText(search, 'Zulu,', { isComposing: true })
        expect(combobox.getValues()).toEqual([])

        search.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
        expect(combobox.getValues()).toEqual(['Zulu'])
      })

      it('should do nothing without allowCustom or create', () => {
        const { combobox, search } = setupWith({ multiple: true, separator: ',' })
        combobox.show()
        typeText(search, 'alpha,')

        expect(combobox.getValues()).toEqual([])
        expect(search.value).toBe('alpha,')
      })

      it('should call a create function for each part', async () => {
        const create = vi.fn(async (text: string) => Promise.resolve({ value: text.toLowerCase(), label: text }))
        const { combobox, search } = setupWith({ create, multiple: true, separator: ',' })
        combobox.show()
        typeText(search, 'Zulu,Yankee,X')
        await new Promise((resolve) => setTimeout(resolve))

        expect(combobox.getValues()).toEqual(['zulu', 'yankee'])
        expect(search.value).toBe('X')
      })

      it('should not throw when a listener disposes the instance', () => {
        const { toggle, combobox, search } = setupWith({ allowCustom: true, multiple: true, separator: ',' })
        toggle.addEventListener('change.bs.combobox', () => combobox.dispose())
        combobox.show()

        expect(() => typeText(search, 'Zulu,Yankee,')).not.toThrow()
      })
    })

    describe('createOnBlur', () => {
      it('should add the text when the focus leaves the field', () => {
        const { combobox, search } = setupWith({ allowCustom: true, createOnBlur: true, multiple: true })
        combobox.show()
        typeText(search, ' Zulu ')
        search.blur()

        expect(combobox.getValues()).toEqual(['Zulu'])
        expect(search.value).toBe('')
      })

      it('should add the text once on Tab', () => {
        const { toggle, combobox, search } = setupWith({ allowCustom: true, createOnBlur: true, multiple: true })
        const change = vi.fn()
        toggle.addEventListener('change.bs.combobox', change)
        combobox.show()
        typeText(search, 'Zulu')
        key(search, 'Tab')

        expect(combobox.getValues()).toEqual(['Zulu'])
        expect(change).toHaveBeenCalledOnce()
        expect(combobox._isShown()).toBe(false)
      })

      it('should drop the text on Escape and when the focus stays in the menu', () => {
        const { combobox, search } = setupWith({ allowCustom: true, createOnBlur: true, multiple: true })
        combobox.show()
        typeText(search, 'a')
        item('a').focus()
        expect(combobox.getValues()).toEqual([])

        search.focus()
        typeText(search, 'Zulu')
        key(search, 'Escape')
        expect(combobox.getValues()).toEqual([])
      })

      it('should not throw when a change listener disposes the instance on Tab', () => {
        const { toggle, combobox, search } = setupWith({ allowCustom: true, createOnBlur: true })
        const onError = vi.fn((event: ErrorEvent) => event.preventDefault())
        window.addEventListener('error', onError)
        toggle.addEventListener('change.bs.combobox', () => combobox.dispose())
        combobox.show()
        typeText(search, 'Zulu')
        key(search, 'Tab')
        window.removeEventListener('error', onError)

        expect(onError).not.toHaveBeenCalled()
        expect(Combobox.getInstance(toggle)).toBeNull()
      })

      it('should do nothing by default', () => {
        const { combobox, search } = setupWith({ allowCustom: true, multiple: true })
        combobox.show()
        typeText(search, 'Zulu')
        search.blur()

        expect(combobox.getValues()).toEqual([])
      })
    })

    describe('input', () => {
      it.each(['data-bs-input', 'data-tblr-input'])('should write the value into the input of %s', (attribute) => {
        fixtureEl.innerHTML = markup(`${attribute}="#value"`)
        fixtureEl.querySelector('form')!.insertAdjacentHTML('beforeend', '<input type="hidden" id="value" name="letters">')
        const combobox = new Combobox(fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!)
        const input = fixtureEl.querySelector('#value')!
        const events: string[] = []
        for (const type of ['input', 'change']) {
          input.addEventListener(type, () => events.push(type))
        }
        combobox.add('b')

        expect(formValues()).toEqual(['b'])
        expect(events).toEqual(['input', 'change'])
      })

      it('should send one field for each value with multiple', () => {
        const { combobox } = setupWith({ input: '#value', multiple: true })
        expect(formValues()).toEqual([])

        combobox.setValue(['a', 'b'])
        expect(formValues()).toEqual(['a', 'b'])

        combobox.remove('a')
        expect(formValues()).toEqual(['b'])

        combobox.clear()
        expect(formValues()).toEqual([])
      })

      it('should follow the disabled state of the toggle', async () => {
        const { toggle, combobox } = setupWith({ input: '#value' })
        combobox.add('a')
        toggle.setAttribute('disabled', '')
        await Promise.resolve()
        expect(formValues()).toEqual([])

        toggle.removeAttribute('disabled')
        await Promise.resolve()
        expect(formValues()).toEqual(['a'])
      })

      it('should leave the input of the page on dispose', () => {
        const { combobox } = setupWith({ input: '#value', multiple: true })
        combobox.setValue(['a', 'b'])
        combobox.dispose()

        expect(fixtureEl.querySelectorAll<HTMLInputElement>('[name="letters"]')).toHaveLength(1)
        expect(fixtureEl.querySelector<HTMLInputElement>('#value')!.disabled).toBe(false)
      })

      it('should follow the page when it disables the input', async () => {
        const { combobox } = setupWith({ input: '#value' })
        const input = fixtureEl.querySelector<HTMLInputElement>('#value')!
        combobox.add('a')
        input.disabled = true
        combobox.add('b')
        expect(formValues()).toEqual([])

        input.disabled = false
        await Promise.resolve()
        expect(formValues()).toEqual(['b'])
      })

      it.each([[[]], [['a', 'b']]])('should start again from saved HTML with the value %j', (values) => {
        const { combobox } = setupWith({ input: '#value', multiple: true })
        combobox.setValue(values)
        const html = fixtureEl.innerHTML
        combobox.dispose()
        fixtureEl.innerHTML = html

        const next = new Combobox(fixtureEl.querySelector<HTMLElement>('.combobox-toggle')!, { input: '#value', multiple: true })
        expect(formValues()).toEqual(values)

        next.setValue('b')
        expect(formValues()).toEqual(['b'])
      })

      it.each(['#missing', '.combobox-search-input'])('should throw for %s', (input) => {
        expect(() => setupWith({ input })).toThrow('COMBOBOX: Option "input" must reference a hidden input.')
      })
    })
  })
})
