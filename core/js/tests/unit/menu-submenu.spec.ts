import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Menu from '../../src/bootstrap/menu'
import { clearFixture, getFixture } from '../helpers/fixture'

// The specs run without the stylesheet, so the fixture brings the two rules the plugin reads.
const STYLE = '<style>.menu { position: absolute; display: none; padding: 4px; } .menu.show { display: block; }</style>'

const MARKUP = [
  STYLE,
  '<div>',
  '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>',
  '  <div class="menu" id="root">',
  '    <a class="menu-item" id="first" href="#">First</a>',
  '    <div class="submenu" id="file">',
  '      <button class="menu-item" type="button">File</button>',
  '      <div class="menu">',
  '        <a class="menu-item" id="new" href="#">New</a>',
  '        <div class="submenu" id="recent">',
  '          <button class="menu-item" type="button">Recent</button>',
  '          <div class="menu">',
  '            <a class="menu-item" id="report" href="#">Report</a>',
  '          </div>',
  '        </div>',
  '        <a class="menu-item" id="save" href="#">Save</a>',
  '      </div>',
  '    </div>',
  '    <div class="submenu" id="edit">',
  '      <button class="menu-item" type="button">Edit</button>',
  '      <div class="menu">',
  '        <a class="menu-item" id="cut" href="#">Cut</a>',
  '      </div>',
  '    </div>',
  '    <a class="menu-item" id="last" href="#">Last</a>',
  '  </div>',
  '</div>',
].join('')

describe('Menu submenu', () => {
  let fixtureEl: HTMLElement

  const get = (selector: string): HTMLElement => fixtureEl.querySelector<HTMLElement>(selector)!
  const toggle = (): HTMLElement => get('[data-bs-toggle="menu"], [data-tblr-toggle="menu"]')
  const trigger = (id: string): HTMLElement => get(`#${id} > .menu-item`)
  const panel = (id: string): HTMLElement => get(`#${id} > .menu`)
  const isOpen = (id: string): boolean => panel(id).classList.contains('show') && get(`#${id}`).classList.contains('show')

  // The positioner writes the result a few microtasks after the submenu has opened
  const placed = (id: string): Promise<void> => vi.waitFor(() => expect(panel(id).getAttribute('data-popper-placement')).not.toBeNull())

  const key = (element: HTMLElement, name: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })
    element.dispatchEvent(event)
    return event
  }

  const mouse = (element: Element, type: string, init: MouseEventInit = {}): void => {
    element.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }))
  }

  const open = (markup: string = MARKUP, config?: Record<string, unknown>): Menu => {
    fixtureEl.innerHTML = markup
    const dropdown = new Menu(toggle(), config)
    void dropdown.show()
    return dropdown
  }

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.documentElement.dir = ''
    clearFixture()
    vi.restoreAllMocks()
  })

  describe('menu written open in the markup', () => {
    const OPEN_MARKUP = MARKUP.replace('class="menu" id="root"', 'class="menu show" id="root"')

    it('should open and close a submenu by click before the toggle was used', () => {
      fixtureEl.innerHTML = OPEN_MARKUP
      expect(Menu.getInstance(toggle())).toBeNull()

      trigger('file').click()
      expect(isOpen('file')).toBe(true)
      expect(trigger('file').getAttribute('aria-expanded')).toBe('true')
      expect(get('#root').classList.contains('show')).toBe(true)

      trigger('edit').click()
      expect(isOpen('file')).toBe(false)
      expect(isOpen('edit')).toBe(true)

      trigger('edit').click()
      expect(isOpen('edit')).toBe(false)
    })

    it('should ignore a submenu whose menu has no toggle', () => {
      fixtureEl.innerHTML = OPEN_MARKUP.replace(' data-bs-toggle="menu"', '')

      trigger('file').click()

      expect(isOpen('file')).toBe(false)
    })
  })

  describe('config', () => {
    it('should open on click and on hover by default, and wait 100 ms', () => {
      expect(Menu.Default.submenuTrigger).toBe('both')
      expect(Menu.Default.submenuDelay).toBe(100)
    })

    it('should read the options from data attributes', () => {
      fixtureEl.innerHTML = MARKUP.replace('data-bs-toggle="menu"', 'data-bs-toggle="menu" data-bs-submenu-trigger="click" data-bs-submenu-delay="250"')

      const dropdown = new Menu(toggle())

      expect(dropdown._config.submenuTrigger).toBe('click')
      expect(dropdown._config.submenuDelay).toBe(250)
    })
  })

  describe('trigger markup', () => {
    it('should mark every submenu trigger as a popup, at any depth', () => {
      open()

      for (const id of ['file', 'recent', 'edit']) {
        expect(trigger(id).getAttribute('aria-haspopup')).toBe('true')
        expect(trigger(id).getAttribute('aria-expanded')).toBe('false')
      }

      expect(get('#first').hasAttribute('aria-haspopup')).toBe(false)
    })

    it('should not mark a submenu wrapper that holds no menu', () => {
      open([STYLE, '<div>', '  <button data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <div class="submenu" id="file"><button class="menu-item" type="button">File</button></div>', '  </div>', '</div>'].join(''))

      expect(trigger('file').hasAttribute('aria-haspopup')).toBe(false)
      expect(trigger('file').hasAttribute('aria-expanded')).toBe(false)
    })

    it('should keep aria-expanded in sync with the submenu', () => {
      open()

      trigger('file').click()
      expect(trigger('file').getAttribute('aria-expanded')).toBe('true')

      trigger('file').click()
      expect(trigger('file').getAttribute('aria-expanded')).toBe('false')
    })
  })

  describe('click', () => {
    it('should open and close the submenu, and keep the dropdown open', () => {
      const dropdown = open()

      trigger('file').click()
      expect(isOpen('file')).toBe(true)
      expect(dropdown._isShown()).toBe(true)

      trigger('file').click()
      expect(isOpen('file')).toBe(false)
      expect(dropdown._isShown()).toBe(true)
    })

    it('should close the submenu next to the one that opens', () => {
      open()

      trigger('file').click()
      trigger('edit').click()

      expect(isOpen('file')).toBe(false)
      expect(isOpen('edit')).toBe(true)
    })

    it('should open a submenu inside a submenu and keep its parent open', () => {
      open()

      trigger('file').click()
      trigger('recent').click()

      expect(isOpen('file')).toBe(true)
      expect(isOpen('recent')).toBe(true)
    })

    it('should close the nested submenus with their parent', () => {
      open()

      trigger('file').click()
      trigger('recent').click()
      trigger('file').click()

      expect(isOpen('file')).toBe(false)
      expect(isOpen('recent')).toBe(false)
      expect(trigger('recent').getAttribute('aria-expanded')).toBe('false')
    })

    it('should close every submenu when the dropdown hides', () => {
      const dropdown = open()

      trigger('file').click()
      trigger('recent').click()
      void dropdown.hide()

      expect(isOpen('file')).toBe(false)
      expect(isOpen('recent')).toBe(false)
      expect(dropdown._submenus.size).toBe(0)
    })

    it('should close the dropdown and its submenus on a click on an item of a submenu', () => {
      const dropdown = open()

      trigger('file').click()
      get('#new').click()

      expect(dropdown._isShown()).toBe(false)
      expect(isOpen('file')).toBe(false)
    })

    it('should not open on click with submenuTrigger: hover, and keep the dropdown open', () => {
      const dropdown = open(MARKUP, { submenuTrigger: 'hover' })

      trigger('file').click()

      expect(isOpen('file')).toBe(false)
      expect(dropdown._isShown()).toBe(true)
    })

    it('should keep a submenu that the same touch has opened by hover', () => {
      open()

      // A touch screen sends the mouse events of a tap right before its click
      mouse(trigger('file'), 'mouseover')
      trigger('file').click()
      expect(isOpen('file')).toBe(true)

      trigger('file').click()
      expect(isOpen('file')).toBe(false)
    })
  })

  describe('hover', () => {
    it('should open the submenu when the pointer is over its trigger', () => {
      open()

      mouse(trigger('file'), 'mouseover')

      expect(isOpen('file')).toBe(true)
    })

    it('should not open on hover with submenuTrigger: click', () => {
      open(MARKUP, { submenuTrigger: 'click' })

      mouse(trigger('file'), 'mouseover')
      expect(isOpen('file')).toBe(false)

      trigger('file').click()
      expect(isOpen('file')).toBe(true)
    })

    it('should close the submenu after the delay when the pointer leaves it', () => {
      vi.useFakeTimers()
      open()

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('file'), 'mouseout', { relatedTarget: document.body })

      vi.advanceTimersByTime(99)
      expect(isOpen('file')).toBe(true)

      vi.advanceTimersByTime(1)
      expect(isOpen('file')).toBe(false)
    })

    it('should use the submenuDelay option', () => {
      vi.useFakeTimers()
      open(MARKUP, { submenuDelay: 400 })

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('file'), 'mouseout', { relatedTarget: document.body })

      vi.advanceTimersByTime(399)
      expect(isOpen('file')).toBe(true)

      vi.advanceTimersByTime(1)
      expect(isOpen('file')).toBe(false)
    })

    it('should keep the submenu when the pointer comes back before the delay ends', () => {
      vi.useFakeTimers()
      open()

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('file'), 'mouseout', { relatedTarget: document.body })
      vi.advanceTimersByTime(50)
      mouse(get('#new'), 'mouseover')
      vi.advanceTimersByTime(500)

      expect(isOpen('file')).toBe(true)
    })

    it('should keep the submenu when the pointer moves from the trigger into it', () => {
      vi.useFakeTimers()
      open()

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('file'), 'mouseout', { relatedTarget: get('#new') })
      vi.advanceTimersByTime(500)

      expect(isOpen('file')).toBe(true)
    })

    it('should close every level the pointer has left', () => {
      vi.useFakeTimers()
      open()

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('recent'), 'mouseover')
      mouse(get('#report'), 'mouseout', { relatedTarget: document.body })
      vi.advanceTimersByTime(100)

      expect(isOpen('recent')).toBe(false)
      expect(isOpen('file')).toBe(false)
    })

    it('should keep the submenu while the pointer travels towards it', async () => {
      const dropdown = open()

      mouse(trigger('file'), 'mouseover')
      await placed('file')

      const rect = panel('file').getBoundingClientRect()
      const anchor = { clientX: rect.left - 60, clientY: rect.top + 10 }
      const towards = { clientX: rect.left - 20, clientY: rect.top + 20 }
      const away = { clientX: rect.left - 60, clientY: rect.bottom + 200 }

      vi.useFakeTimers()

      mouse(trigger('file'), 'mousemove', anchor)
      mouse(trigger('file'), 'mouseout', { ...towards, relatedTarget: trigger('edit') })
      expect(dropdown._safe?.submenu).toBe(panel('file'))

      // The trigger of another submenu is on the way: it does not take over
      mouse(trigger('edit'), 'mouseover', towards)
      mouse(trigger('edit'), 'mousemove', towards)
      vi.advanceTimersByTime(150)
      expect(isOpen('file')).toBe(true)
      expect(isOpen('edit')).toBe(false)

      // The pointer turns away: the item under it opens, the other submenu closes
      mouse(trigger('edit'), 'mousemove', away)
      expect(dropdown._safe).toBeNull()
      expect(isOpen('edit')).toBe(true)
      expect(isOpen('file')).toBe(false)
    })

    it('should close a submenu the pointer travelled to but never reached', async () => {
      open()

      mouse(trigger('file'), 'mouseover')
      await placed('file')

      const rect = panel('file').getBoundingClientRect()

      vi.useFakeTimers()

      mouse(trigger('file'), 'mousemove', { clientX: rect.left - 60, clientY: rect.top + 10 })
      mouse(trigger('file'), 'mouseout', { clientX: rect.left - 20, clientY: rect.top + 20, relatedTarget: get('#last') })

      vi.advanceTimersByTime(399)
      expect(isOpen('file')).toBe(true)

      vi.advanceTimersByTime(1)
      expect(isOpen('file')).toBe(false)
    })
  })

  describe('keyboard', () => {
    it('should open the submenu with ArrowRight and focus its first item', () => {
      open()
      trigger('file').focus()

      const event = key(trigger('file'), 'ArrowRight')

      expect(isOpen('file')).toBe(true)
      expect(document.activeElement).toBe(get('#new'))
      expect(event.defaultPrevented).toBe(true)
    })

    it('should open the submenu with Enter and with Space', () => {
      for (const name of ['Enter', ' ']) {
        open()
        trigger('file').focus()

        const event = key(trigger('file'), name)

        expect(isOpen('file')).toBe(true)
        expect(document.activeElement).toBe(get('#new'))
        expect(event.defaultPrevented).toBe(true)
      }
    })

    it('should open the submenu from the keyboard with submenuTrigger: hover', () => {
      open(MARKUP, { submenuTrigger: 'hover' })
      trigger('file').focus()

      key(trigger('file'), 'ArrowRight')

      expect(isOpen('file')).toBe(true)
    })

    it('should close the submenu with ArrowLeft and return the focus to its trigger', () => {
      open()
      trigger('file').focus()
      key(trigger('file'), 'ArrowRight')

      const event = key(get('#new'), 'ArrowLeft')

      expect(isOpen('file')).toBe(false)
      expect(document.activeElement).toBe(trigger('file'))
      expect(event.defaultPrevented).toBe(true)
    })

    it('should leave ArrowLeft and Enter alone outside of a submenu', () => {
      const dropdown = open()
      get('#first').focus()

      expect(key(get('#first'), 'ArrowLeft').defaultPrevented).toBe(false)
      expect(key(get('#first'), 'ArrowRight').defaultPrevented).toBe(false)
      expect(key(get('#first'), 'Enter').defaultPrevented).toBe(false)
      expect(dropdown._isShown()).toBe(true)
    })

    it('should leave Enter alone on an item of a submenu', () => {
      open()
      trigger('file').click()

      expect(key(get('#new'), 'Enter').defaultPrevented).toBe(false)
      expect(isOpen('file')).toBe(true)
    })

    it('should mirror the arrow keys in RTL', () => {
      document.documentElement.dir = 'rtl'
      open()
      trigger('file').focus()

      key(trigger('file'), 'ArrowRight')
      expect(isOpen('file')).toBe(false)

      key(trigger('file'), 'ArrowLeft')
      expect(isOpen('file')).toBe(true)

      key(get('#new'), 'ArrowRight')
      expect(isOpen('file')).toBe(false)
      expect(document.activeElement).toBe(trigger('file'))
    })

    it('should close one level with Escape and return the focus to its trigger', () => {
      const dropdown = open()
      trigger('file').focus()
      key(trigger('file'), 'ArrowRight')
      key(get('#new'), 'ArrowDown')
      key(trigger('recent'), 'ArrowRight')
      expect(document.activeElement).toBe(get('#report'))

      key(get('#report'), 'Escape')
      expect(isOpen('recent')).toBe(false)
      expect(isOpen('file')).toBe(true)
      expect(document.activeElement).toBe(trigger('recent'))

      key(trigger('recent'), 'Escape')
      expect(isOpen('file')).toBe(false)
      expect(dropdown._isShown()).toBe(true)
      expect(document.activeElement).toBe(trigger('file'))

      key(trigger('file'), 'Escape')
      expect(dropdown._isShown()).toBe(false)
      expect(document.activeElement).toBe(toggle())
    })

    it('should move through the items of one level only', () => {
      open()
      trigger('file').click()

      // The first level skips the items of the open submenu
      get('#first').focus()
      key(get('#first'), 'ArrowDown')
      expect(document.activeElement).toBe(trigger('file'))

      key(trigger('file'), 'ArrowDown')
      expect(document.activeElement).toBe(trigger('edit'))
    })

    it('should move through the items of an open submenu', () => {
      open()
      trigger('file').focus()
      key(trigger('file'), 'ArrowRight')

      key(get('#new'), 'ArrowDown')
      expect(document.activeElement).toBe(trigger('recent'))

      key(trigger('recent'), 'ArrowDown')
      expect(document.activeElement).toBe(get('#save'))

      key(get('#save'), 'ArrowUp')
      expect(document.activeElement).toBe(trigger('recent'))
    })

    it('should close the submenu the focus has left', () => {
      open()
      trigger('file').focus()
      trigger('file').click()

      key(trigger('file'), 'ArrowDown')

      expect(document.activeElement).toBe(trigger('edit'))
      expect(isOpen('file')).toBe(false)
    })
  })

  describe('position', () => {
    // The fixture sits far outside of the viewport, where the positioner would flip and shift the submenu
    const IN_VIEWPORT = MARKUP.replace('<div>', '<div style="position: fixed; top: 100px; left: 150px">')

    it('should place the submenu next to its trigger', async () => {
      open(IN_VIEWPORT)

      trigger('file').click()
      await placed('file')

      expect(panel('file').getAttribute('data-popper-placement')).toBe('right-start')
      expect(panel('file').getBoundingClientRect().left).toBeGreaterThanOrEqual(Math.floor(get('#file').getBoundingClientRect().right))
      // Less its padding, so the first item is level with the trigger
      expect(Math.round(panel('file').getBoundingClientRect().top)).toBe(Math.round(get('#file').getBoundingClientRect().top - 4))
    })

    it('should open towards the left in RTL', async () => {
      document.documentElement.dir = 'rtl'
      open(IN_VIEWPORT)

      trigger('file').click()
      await placed('file')

      expect(panel('file').getAttribute('data-popper-placement')).toBe('left-start')
    })

    it('should flip to the other side when there is no room', async () => {
      open(IN_VIEWPORT.replace('left: 150px', 'right: 0'))

      trigger('file').click()
      await placed('file')

      expect(panel('file').getAttribute('data-popper-placement')).toBe('left-start')
    })

    it('should keep the side of a flipped submenu for the submenus inside it', async () => {
      open(IN_VIEWPORT.replace('left: 150px', 'right: 0'))

      trigger('file').click()
      await placed('file')
      trigger('recent').click()
      await placed('recent')

      expect(panel('recent').getAttribute('data-popper-placement')).toBe('left-start')
    })

    it('should stop the positioner and remove its styles when the submenu closes', () => {
      const dropdown = open()

      trigger('file').click()
      const positioner = dropdown._submenus.get(panel('file'))!
      const stopSpy = vi.spyOn(positioner, 'stop')
      expect(panel('file').style.position).toBe('absolute')

      trigger('file').click()

      expect(stopSpy).toHaveBeenCalled()
      expect(panel('file').style.position).toBe('')
      expect(panel('file').style.margin).toBe('')
    })

    it('should leave a submenu that is part of the flow to the stylesheet', () => {
      vi.useFakeTimers()
      const dropdown = open(MARKUP.replace('position: absolute', 'position: static'))

      // Hover does nothing there
      mouse(trigger('file'), 'mouseover')
      expect(isOpen('file')).toBe(false)

      trigger('file').click()
      expect(isOpen('file')).toBe(true)
      expect(dropdown._submenus.get(panel('file'))).toBeNull()
      expect(panel('file').style.position).toBe('')

      // And the pointer leaving does not close it
      mouse(trigger('file'), 'mouseout', { relatedTarget: document.body })
      vi.advanceTimersByTime(500)
      expect(isOpen('file')).toBe(true)
    })

    it('should open a submenu in the flow on click with submenuTrigger: hover', () => {
      open(MARKUP.replace('position: absolute', 'position: static'), { submenuTrigger: 'hover' })

      trigger('file').click()

      expect(isOpen('file')).toBe(true)
    })
  })

  describe('dispose', () => {
    it('should close the submenus, clear the timers and remove the listeners', () => {
      vi.useFakeTimers()
      const dropdown = open()
      const menu = get('#root')

      mouse(trigger('file'), 'mouseover')
      mouse(trigger('file'), 'mouseout', { relatedTarget: document.body })
      const clearSpy = vi.spyOn(window, 'clearTimeout')

      dropdown.dispose()

      expect(clearSpy).toHaveBeenCalled()
      expect(isOpen('file')).toBe(false)

      mouse(trigger('edit'), 'mouseover')
      trigger('edit').click()
      expect(menu.querySelector('.submenu.show')).toBeNull()
    })
  })

  describe('data-api', () => {
    it('should work for a dropdown opened by a click on its toggle', () => {
      fixtureEl.innerHTML = MARKUP

      toggle().click()
      expect(trigger('file').getAttribute('aria-haspopup')).toBe('true')

      trigger('file').click()
      expect(isOpen('file')).toBe(true)

      // A click outside closes everything
      document.body.click()
      expect(isOpen('file')).toBe(false)
      expect(toggle().classList.contains('show')).toBe(false)
    })

    it('should work with data-tblr-* attributes', () => {
      fixtureEl.innerHTML = MARKUP.replace('data-bs-toggle="menu"', 'data-tblr-toggle="menu" data-tblr-submenu-trigger="click"')

      toggle().click()
      mouse(trigger('file'), 'mouseover')
      expect(isOpen('file')).toBe(false)

      trigger('file').click()
      expect(isOpen('file')).toBe(true)
      expect(Menu.getInstance(toggle())!._config.submenuTrigger).toBe('click')
    })

    it('should leave a nested dropdown with its own toggle alone', () => {
      fixtureEl.innerHTML = [
        STYLE,
        '<div>',
        '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-auto-close="outside">Menu</button>',
        '  <div class="menu">',
        '    <div>',
        '      <a class="menu-item menu-toggle" id="nested" href="#" data-bs-toggle="menu" data-bs-placement="end-start">Nested</a>',
        '      <div class="menu">',
        '        <a class="menu-item" id="inner" href="#">Inner</a>',
        '      </div>',
        '    </div>',
        '    <a class="menu-item" id="after" href="#">After</a>',
        '  </div>',
        '</div>',
      ].join('')

      const outer = get('.btn')
      const nested = get('#nested')

      outer.click()
      expect(nested.hasAttribute('aria-haspopup')).toBe(false)

      nested.click()
      expect(nested.classList.contains('show')).toBe(true)
      expect(outer.classList.contains('show')).toBe(true)

      // The arrow keys of the outer menu still walk through the open nested menu
      nested.focus()
      key(nested, 'ArrowDown')
      expect(document.activeElement).toBe(get('#inner'))

      expect(key(nested, 'ArrowRight').defaultPrevented).toBe(false)
    })
  })
})
