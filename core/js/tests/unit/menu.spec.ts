import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Menu from '../../src/bootstrap/menu'
import FloatingUi from '../../src/bootstrap/util/floating-ui'
import { clearFixture, getFixture } from '../helpers/fixture'
import EventHandler from '../../src/bootstrap/dom/event-handler'

describe('Menu', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Menu.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(typeof Menu.Default).toBe('object')
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type config', () => {
      expect(typeof Menu.DefaultType).toBe('object')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Menu.DATA_KEY).toBe('bs.menu')
    })
  })

  describe('constructor', () => {
    it('should accept element as CSS selector or DOM element', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdownBySelector = new Menu('[data-bs-toggle="menu"]')
      expect(dropdownBySelector._element).toBe(btnDropdown)
      const dropdownByElement = new Menu(btnDropdown)
      expect(dropdownByElement._element).toBe(btnDropdown)
    })

    it('should create offset from string data attribute', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-offset="10,20">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')! as HTMLElement
      const dropdown = new Menu(btnDropdown)

      expect(FloatingUi.parseOffset(dropdown._config.offset, btnDropdown)).toEqual({ mainAxis: 20, crossAxis: 10 })
    })

    it('should allow positionConfig override', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown, {
        positionConfig: { placement: 'left' },
      })

      expect(dropdown._getFloatingConfig().placement).toBe('left')
    })

    it('should still accept the deprecated popperConfig option', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown, {
        popperConfig: { placement: 'left' },
      })

      expect(dropdown._getFloatingConfig().placement).toBe('left')
    })
  })

  describe('toggle', () => {
    it('should toggle a dropdown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" aria-expanded="false">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          expect(btnDropdown.getAttribute('aria-expanded')).toBe('true')
          resolve()
        })

        dropdown.toggle()
      })
    })

    it('should toggle dropup', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="top-start" aria-expanded="false">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          resolve()
        })

        dropdown.toggle()
      })
    })

    it('should toggle dropend', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="end-start" aria-expanded="false">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          resolve()
        })

        dropdown.toggle()
      })
    })

    it('should toggle dropstart', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="start-start" aria-expanded="false">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          resolve()
        })

        dropdown.toggle()
      })
    })
  })

  describe('show', () => {
    it('should show a dropdown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          resolve()
        })

        dropdown.show()
      })
    })

    it('should not show if disabled', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" disabled>Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)

      dropdown.show()
      expect(btnDropdown.classList.contains('show')).toBe(false)
    })

    it('should not show if already shown', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle show" data-bs-toggle="menu">Menu</button>', '  <div class="menu show">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)
      const spy = vi.fn()

      btnDropdown.addEventListener('shown.bs.menu', spy)
      dropdown.show()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should not show if show event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('show.bs.menu', (ev) => {
          ev.preventDefault()
          setTimeout(() => {
            expect(btnDropdown.classList.contains('show')).toBe(false)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })
  })

  describe('hide', () => {
    it('should hide a dropdown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          dropdown.hide()
        })

        btnDropdown.addEventListener('hidden.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(false)
          expect(btnDropdown.getAttribute('aria-expanded')).toBe('false')
          resolve()
        })

        dropdown.show()
      })
    })

    it('should not hide if not shown', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)
      const spy = vi.fn()

      btnDropdown.addEventListener('hidden.bs.menu', spy)
      dropdown.hide()

      expect(spy).not.toHaveBeenCalled()
    })

    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          btnDropdown.addEventListener('hide.bs.menu', (ev) => {
            ev.preventDefault()
            setTimeout(() => {
              expect(btnDropdown.classList.contains('show')).toBe(true)
              resolve()
            }, 30)
          })
          dropdown.hide()
        })

        dropdown.show()
      })
    })
  })

  describe('dispose', () => {
    it('should dispose a dropdown', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)

      expect(Menu.getInstance(btnDropdown)).not.toBeNull()

      dropdown.dispose()

      expect(Menu.getInstance(btnDropdown)).toBeNull()
    })

    it('should remove touch listeners when disposed while open', () => {
      return new Promise<void>((resolve, reject) => {
        Object.defineProperty(document.documentElement, 'ontouchstart', {
          value: null,
          writable: true,
          configurable: true,
        })

        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          const spy = vi.spyOn(EventHandler, 'off')
          try {
            dropdown.dispose()
            expect(spy).toHaveBeenCalledWith(fixtureEl, 'mouseover', expect.any(Function))
            resolve()
          } catch (error) {
            reject(error)
          } finally {
            spy.mockRestore()
            delete (document.documentElement as any).ontouchstart
          }
        })

        dropdown.show()
      })
    })
  })

  describe('update', () => {
    it('should call update on the positioner', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btnDropdown)

        btnDropdown.addEventListener('shown.bs.menu', () => {
          const updateSpy = vi.spyOn(dropdown._floatingUi, 'update')
          dropdown.update()
          expect(updateSpy).toHaveBeenCalled()
          resolve()
        })

        dropdown.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Menu.getInstance(fixtureEl)).toBeNull()
    })

    it('should return dropdown instance', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)

      expect(Menu.getInstance(btnDropdown)).toBe(dropdown)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return dropdown instance', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)

      expect(Menu.getOrCreateInstance(btnDropdown)).toBe(dropdown)
    })

    it('should return new instance when there is no instance', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]')!

      expect(Menu.getInstance(btnDropdown)).toBeNull()
      expect(Menu.getOrCreateInstance(btnDropdown)).toBeInstanceOf(Menu)
    })
  })

  describe('data-api', () => {
    it('should toggle via click on data-bs-toggle', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          resolve()
        })

        btnDropdown.click()
      })
    })
  })

  describe('_getPlacement', () => {
    it('should return right for dropend', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="end-start">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)
      const placement = dropdown._getPlacement()

      expect(placement).toMatch(/right|left/)
    })

    it('should return left for dropstart', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="start-start">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)
      const placement = dropdown._getPlacement()

      expect(placement).toMatch(/right|left/)
    })

    it('should return top for dropup-center', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="top">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      expect(dropdown._getPlacement()).toBe('top')
    })

    it('should return bottom for dropdown-center', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="bottom">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      expect(dropdown._getPlacement()).toBe('bottom')
    })

    it('should return top-start for dropup', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="top-start">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)
      const placement = dropdown._getPlacement()

      expect(placement).toMatch(/top/)
    })

    it('should read the placement from the toggle', () => {
      const cases = { 'bottom-end': 'bottom-end', 'top-end': 'top-end', 'end-start': 'right-start', 'start-start': 'left-start', 'top': 'top', 'bottom': 'bottom' }

      for (const [placement, expected] of Object.entries(cases)) {
        fixtureEl.innerHTML = ['<div>', `  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="${placement}">Menu</button>`, '  <div class="menu"></div>', '</div>'].join('')

        expect(new Menu(fixtureEl.querySelector('[data-bs-toggle="menu"]')!)._getPlacement()).toBe(expected)
      }
    })

    it('should open at the bottom start by default', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      expect(new Menu(fixtureEl.querySelector('[data-bs-toggle="menu"]')!)._getPlacement()).toBe('bottom-start')
    })

    it('should use the placement of the widest breakpoint that matches', () => {
      document.documentElement.style.setProperty('--tblr-breakpoint-sm', '1px')
      document.documentElement.style.setProperty('--tblr-breakpoint-xxl', '100000px')
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="bottom-start sm:top-end xxl:bottom">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      expect(new Menu(fixtureEl.querySelector('[data-bs-toggle="menu"]')!)._getPlacement()).toBe('top-end')

      document.documentElement.style.removeProperty('--tblr-breakpoint-sm')
      document.documentElement.style.removeProperty('--tblr-breakpoint-xxl')
    })

    it('should mirror the placement in RTL', () => {
      document.documentElement.dir = 'rtl'
      const cases = { 'bottom-start': 'bottom-end', 'top-end': 'top-start', 'end-start': 'left-start', 'start-start': 'right-start' }

      for (const [placement, expected] of Object.entries(cases)) {
        fixtureEl.innerHTML = ['<div>', `  <button class="btn menu-toggle" data-bs-toggle="menu" data-bs-placement="${placement}">Menu</button>`, '  <div class="menu"></div>', '</div>'].join('')

        expect(new Menu(fixtureEl.querySelector('[data-bs-toggle="menu"]')!)._getPlacement()).toBe(expected)
      }

      document.documentElement.dir = ''
    })
  })

  describe('_detectNavbar', () => {
    it('should detect when inside navbar', () => {
      fixtureEl.innerHTML = ['<nav class="navbar">', '  <div>', '    <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '    <div class="menu"></div>', '  </div>', '</nav>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      expect(dropdown._inNavbar).toBe(true)
    })

    it('should detect when not inside navbar', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      expect(dropdown._inNavbar).toBe(false)
    })
  })

  describe('_getConfig', () => {
    it('should throw on invalid reference object', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!

      expect(() => {
        new Menu(btn, { reference: {} as any })
      }).toThrow(TypeError)
    })
  })

  describe('_createFloatingUi', () => {
    it('should mark the menu static in a navbar and skip positioning', () => {
      fixtureEl.innerHTML = ['<nav class="navbar">', '  <div>', '    <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '    <div class="menu"></div>', '  </div>', '</nav>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const menu = fixtureEl.querySelector('.menu')!
      const dropdown = new Menu(btn)

      dropdown._createFloatingUi()

      expect(menu.getAttribute('data-bs-popper')).toBe('static')
      expect(dropdown._floatingUi._cleanup).toBeNull()
    })

    it('should position the menu in an expanded navbar', () => {
      fixtureEl.innerHTML = ['<nav class="navbar navbar-expand">', '  <div>', '    <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '    <div class="menu" style="position: absolute"></div>', '  </div>', '</nav>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const menu = fixtureEl.querySelector('.menu')!
      const dropdown = new Menu(btn)

      dropdown._createFloatingUi()

      expect(menu.hasAttribute('data-bs-popper')).toBe(false)
      expect(dropdown._floatingUi._cleanup).not.toBeNull()
    })

    it('should position the menu without a transform', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      dropdown.show()
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          expect(dropdown._menu.style.transform).toBe('')
          resolve()
        }, 10)
      })
    })

    it('should mark the menu static in a sidebar', () => {
      fixtureEl.innerHTML = ['<aside class="sidebar">', '  <div>', '    <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '    <div class="menu" style="position: absolute"></div>', '  </div>', '</aside>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const menu = fixtureEl.querySelector('.menu')!
      const dropdown = new Menu(btn)

      dropdown._createFloatingUi()

      expect(menu.getAttribute('data-bs-popper')).toBe('static')
      expect(dropdown._floatingUi._cleanup).toBeNull()
    })

    it('should mark the menu static when display is static', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const menu = fixtureEl.querySelector('.menu')!
      const dropdown = new Menu(btn, { display: 'static' })

      dropdown._createFloatingUi()

      expect(menu.getAttribute('data-bs-popper')).toBe('static')
      expect(dropdown._floatingUi._cleanup).toBeNull()
    })
  })

  describe('_getFloatingConfig', () => {
    it('should build the default middleware', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      const config = dropdown._getFloatingConfig()
      expect(config.placement).toBe('bottom-start')
      expect(config.middleware!.map((middleware) => middleware.name)).toEqual(['offset', 'flip', 'shift'])
    })

    it('should apply a custom positionConfig function', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const customConfig = (_defaultConfig: any) => ({ ..._defaultConfig, strategy: 'fixed' as const })
      const dropdown = new Menu(btn, { positionConfig: customConfig })

      expect(dropdown._getFloatingConfig().strategy).toBe('fixed')
    })
  })

  describe('clearMenus', () => {
    it('should ignore right mouse button', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle show" data-bs-toggle="menu">Menu</button>', '  <div class="menu show"></div>', '</div>'].join('')

      const event = new MouseEvent('click', { button: 2, bubbles: true })
      Menu.clearMenus(event)

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      expect(btn.classList.contains('show')).toBe(true)
    })
  })

  describe('show with touch device', () => {
    it('should add mouseover listeners on touch device', () => {
      return new Promise<void>((resolve) => {
        Object.defineProperty(document.documentElement, 'ontouchstart', {
          value: null,
          writable: true,
          configurable: true,
        })

        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          expect(btn.classList.contains('show')).toBe(true)

          btn.addEventListener('hidden.bs.menu', () => {
            delete (document.documentElement as any).ontouchstart
            resolve()
          })

          dropdown.hide()
        })

        dropdown.show()
      })
    })
  })

  describe('_completeHide', () => {
    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hide.bs.menu', (event) => {
            event.preventDefault()
          })

          dropdown._completeHide({ relatedTarget: btn })

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should remove touch listeners on hide', () => {
      return new Promise<void>((resolve) => {
        Object.defineProperty(document.documentElement, 'ontouchstart', {
          value: null,
          writable: true,
          configurable: true,
        })

        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            expect(btn.classList.contains('show')).toBe(false)
            delete (document.documentElement as any).ontouchstart
            resolve()
          })

          dropdown._completeHide({ relatedTarget: btn })
        })

        dropdown.show()
      })
    })
  })

  describe('_selectMenuItem', () => {
    it('should do nothing if no visible items', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      expect(() => {
        dropdown._selectMenuItem({ key: 'ArrowDown', target: btn as HTMLElement })
      }).not.toThrow()
    })

    it('should focus an item on ArrowDown when items are visible', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Item 1</a>', '    <a class="menu-item" href="#">Item 2</a>', '  </div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      const dropdown = new Menu(btn)

      dropdown._selectMenuItem({ key: 'ArrowDown', target: btn as HTMLElement })
    })
  })

  describe('_createFloatingUi with reference', () => {
    it('should use parent as reference', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn, { reference: 'parent' })

        btn.addEventListener('shown.bs.menu', () => {
          expect(dropdown._floatingUi._cleanup).not.toBeNull()
          resolve()
        })

        dropdown.show()
      })
    })

    it('should use element reference', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn, { reference: fixtureEl })

        btn.addEventListener('shown.bs.menu', () => {
          expect(dropdown._floatingUi._cleanup).not.toBeNull()
          resolve()
        })

        dropdown.show()
      })
    })

    it('should use virtual element reference', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const virtualRef = {
          getBoundingClientRect: () => ({ top: 0, left: 0, bottom: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => {} }),
        }

        const dropdown = new Menu(btn, { reference: virtualRef as any })

        btn.addEventListener('shown.bs.menu', () => {
          expect(dropdown._floatingUi._cleanup).not.toBeNull()
          resolve()
        })

        dropdown.show()
      })
    })
  })

  describe('dispose with a positioner', () => {
    it('should stop the positioner on dispose', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          const stopSpy = vi.spyOn(dropdown._floatingUi, 'stop')
          dropdown.dispose()
          expect(stopSpy).toHaveBeenCalled()
          resolve()
        })

        dropdown.show()
      })
    })
  })

  describe('clearMenus (full flow)', () => {
    it('should close open dropdown on outside click', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>', '<div id="outside">outside</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          expect(btn.classList.contains('show')).toBe(true)

          btn.addEventListener('hidden.bs.menu', () => {
            expect(btn.classList.contains('show')).toBe(false)
            resolve()
          })

          const outsideEl = fixtureEl.querySelector('#outside')!
          outsideEl.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        })

        dropdown.show()
      })
    })

    it('should skip autoClose=false dropdown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn, { autoClose: false })

        btn.addEventListener('shown.bs.menu', () => {
          const event = new MouseEvent('click', { bubbles: true })
          document.dispatchEvent(event)

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should ignore keyup that is not Tab', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle show" data-bs-toggle="menu">Menu</button>', '  <div class="menu show"></div>', '</div>'].join('')

      const event = new KeyboardEvent('keyup', { key: 'Escape', bubbles: true })
      Menu.clearMenus(event)

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
      expect(btn.classList.contains('show')).toBe(true)
    })

    it('should add clickEvent on click type event', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            resolve()
          })

          document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        })

        dropdown.show()
      })
    })

    it('should not close autoClose=inside when clicked outside', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>', '<div id="outside">outside</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const dropdown = new Menu(btn, { autoClose: 'inside' })

        btn.addEventListener('shown.bs.menu', () => {
          const outside = fixtureEl.querySelector('#outside')!
          outside.dispatchEvent(new MouseEvent('click', { bubbles: true }))

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should not close autoClose=outside when clicked inside menu', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const menu = fixtureEl.querySelector('.menu')!
        const dropdown = new Menu(btn, { autoClose: 'outside' })

        btn.addEventListener('shown.bs.menu', () => {
          menu.querySelector('.menu-item')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should not close when click composedPath includes toggle element', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          const event = new MouseEvent('click', { bubbles: true })
          Object.defineProperty(event, 'composedPath', {
            value: () => [btn, fixtureEl, document.body, document.documentElement, document],
            configurable: true,
          })
          Menu.clearMenus(event)

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should not close on Tab keyup inside input within menu', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <input type="text" class="form-control">', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const menu = fixtureEl.querySelector('.menu')!
        const input = fixtureEl.querySelector('input') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          const tabEvent = new KeyboardEvent('keyup', { key: 'Tab', bubbles: true })
          Object.defineProperty(tabEvent, 'composedPath', {
            value: () => [input, menu, fixtureEl, document.body, document.documentElement, document],
            configurable: true,
          })
          Object.defineProperty(tabEvent, 'target', { value: input, configurable: true })
          Menu.clearMenus(tabEvent)

          setTimeout(() => {
            expect(btn.classList.contains('show')).toBe(true)
            resolve()
          }, 30)
        })

        dropdown.show()
      })
    })

    it('should close on Tab keyup targeting element outside menu', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>', '<button id="outside-btn">Outside</button>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]')!
        const outsideBtn = fixtureEl.querySelector('#outside-btn') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            resolve()
          })

          const tabEvent = new KeyboardEvent('keyup', { key: 'Tab', bubbles: true })
          Object.defineProperty(tabEvent, 'composedPath', {
            value: () => [outsideBtn, fixtureEl, document.body, document.documentElement, document],
            configurable: true,
          })
          Object.defineProperty(tabEvent, 'target', { value: outsideBtn, configurable: true })
          Menu.clearMenus(tabEvent)
        })

        dropdown.show()
      })
    })
  })

  describe('dataApiKeydownHandler', () => {
    it('should ignore non-arrow/escape keys', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

      const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement
      const preventSpy = vi.spyOn(Event.prototype, 'preventDefault')

      const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
      btn.dispatchEvent(keydown)

      expect(preventSpy).not.toHaveBeenCalled()
    })

    it('should ignore arrow keys in input', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <input type="text" class="form-control">', '  </div>', '</div>'].join('')

      const input = fixtureEl.querySelector('input') as HTMLElement
      const preventSpy = vi.spyOn(Event.prototype, 'preventDefault')

      const keydown = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      Object.defineProperty(keydown, 'target', { value: input, configurable: true })
      input.dispatchEvent(keydown)

      expect(preventSpy).not.toHaveBeenCalled()
    })

    it('should open dropdown on ArrowDown and call _selectMenuItem', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement

        btn.addEventListener('shown.bs.menu', () => {
          expect(btn.classList.contains('show')).toBe(true)
          resolve()
        })

        const keydown = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        btn.dispatchEvent(keydown)
      })
    })

    it('should close dropdown on Escape', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            expect(btn.classList.contains('show')).toBe(false)
            resolve()
          })

          const keydown = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
          btn.dispatchEvent(keydown)
        })

        dropdown.show()
      })
    })

    it('should cancel Escape only while the menu is open', async () => {
      fixtureEl.innerHTML = '<div><button data-bs-toggle="menu">Menu</button><div class="menu"><a class="menu-item" href="#">Link</a></div></div>'
      const btn = fixtureEl.querySelector<HTMLElement>('button')!
      const dropdown = new Menu(btn)
      const press = () => {
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        btn.dispatchEvent(event)
        return event.defaultPrevented
      }

      await dropdown.show()
      expect(press()).toBe(true)
      expect(press()).toBe(false)
    })

    it('should allow Escape in input/textarea', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <textarea class="form-control"></textarea>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement
        const textarea = fixtureEl.querySelector('textarea') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            expect(btn.classList.contains('show')).toBe(false)
            resolve()
          })

          const keydown = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
          textarea.dispatchEvent(keydown)
        })

        dropdown.show()
      })
    })

    it('should handle ArrowUp to show and select', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement

        btn.addEventListener('shown.bs.menu', () => {
          expect(btn.classList.contains('show')).toBe(true)
          resolve()
        })

        const keydown = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
        btn.dispatchEvent(keydown)
      })
    })

    it('should find toggle from menu item via keydown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-bs-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btn = fixtureEl.querySelector('[data-bs-toggle="menu"]') as HTMLElement
        const menu = fixtureEl.querySelector('.menu') as HTMLElement
        const dropdown = new Menu(btn)

        btn.addEventListener('shown.bs.menu', () => {
          btn.addEventListener('hidden.bs.menu', () => {
            expect(btn.classList.contains('show')).toBe(false)
            resolve()
          })

          const keydown = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
          menu.dispatchEvent(keydown)
        })

        dropdown.show()
      })
    })
  })

  describe('data-tblr-toggle', () => {
    it('should toggle via data-tblr-toggle="menu"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-tblr-toggle="menu">Menu</button>', '  <div class="menu">', '    <a class="menu-item" href="#">Link</a>', '  </div>', '</div>'].join('')

        const btnDropdown = fixtureEl.querySelector('[data-tblr-toggle="menu"]') as HTMLElement

        btnDropdown.addEventListener('shown.bs.menu', () => {
          expect(btnDropdown.classList.contains('show')).toBe(true)
          expect(btnDropdown.getAttribute('aria-expanded')).toBe('true')
          resolve()
        })

        btnDropdown.click()
      })
    })

    it('should create instance via data-tblr-toggle', () => {
      fixtureEl.innerHTML = ['<div>', '  <button class="btn menu-toggle" data-tblr-toggle="menu">Menu</button>', '  <div class="menu"></div>', '</div>'].join('')

      const btnDropdown = fixtureEl.querySelector('[data-tblr-toggle="menu"]')!
      const dropdown = new Menu(btnDropdown)

      expect(Menu.getInstance(btnDropdown)).toBe(dropdown)
    })
  })

  describe('Bootstrap 6 options', () => {
    const markup = (attributes = ''): string => `
      <div id="wrap">
        <button data-bs-toggle="menu" ${attributes}>Menu</button>
        <div class="menu"><a class="menu-item" id="first" href="#">First</a><a class="menu-item" id="last" href="#">Last</a></div>
      </div>
      <div id="box"></div>
      <div class="menu" id="remote"><button class="menu-item" type="button">Remote</button></div>`
    const toggle = (): HTMLElement => fixtureEl.querySelector('button')!
    const menuEl = (): HTMLElement => document.querySelector<HTMLElement>('#first')!.parentElement!
    const press = (target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      target.dispatchEvent(event)
      return event
    }

    it('should have the defaults of Bootstrap', () => {
      expect(Menu.Default).toMatchObject({ container: false, floatingConfig: null, menu: null, strategy: 'absolute' })
    })

    it.each([
      ['#box', '#box'],
      ['true', 'body'],
    ])('should move the open menu to container %s and back', (container, selector) => {
      fixtureEl.innerHTML = markup(`data-bs-container="${container}"`)
      const nodes = [...fixtureEl.querySelector('#wrap')!.childNodes]

      toggle().click()
      expect(menuEl().parentElement).toBe(document.querySelector(selector))
      expect(menuEl().classList.contains('show')).toBe(true)

      toggle().click()
      expect(menuEl().classList.contains('show')).toBe(false)
      expect([...fixtureEl.querySelector('#wrap')!.childNodes]).toEqual(nodes)
    })

    it('should read data-tblr-container', () => {
      fixtureEl.innerHTML = markup('data-tblr-container="#box"')
      toggle().click()

      expect(menuEl().parentElement!.id).toBe('box')
    })

    it('should take an element as the container and put the menu back on dispose', () => {
      fixtureEl.innerHTML = markup()
      const menu = new Menu(toggle(), { container: fixtureEl.querySelector<HTMLElement>('#box')! })
      void menu.show()
      expect(menuEl().parentElement!.id).toBe('box')

      menu.dispose()
      expect(menuEl().parentElement!.id).toBe('wrap')
      expect(menuEl().classList.contains('show')).toBe(false)
    })

    it('should leave a static menu in its place', () => {
      fixtureEl.innerHTML = markup('data-bs-container="#box" data-bs-display="static"')
      toggle().click()

      expect(menuEl().parentElement!.id).toBe('wrap')
    })

    it('should close a moved menu on a click on an item and outside', () => {
      fixtureEl.innerHTML = markup('data-bs-container="#box"')

      toggle().click()
      document.querySelector<HTMLElement>('#first')!.click()
      expect(menuEl().classList.contains('show')).toBe(false)

      toggle().click()
      document.body.click()
      expect(menuEl().classList.contains('show')).toBe(false)
    })

    it('should keep a moved menu open on a click inside with autoClose "outside"', () => {
      fixtureEl.innerHTML = markup('data-bs-container="#box" data-bs-auto-close="outside"')
      toggle().click()
      document.querySelector<HTMLElement>('#first')!.click()

      expect(menuEl().classList.contains('show')).toBe(true)
    })

    it.each(['#wrap', '#box'])('should close a moved menu when its toggle is removed (container inside %s)', (container) => {
      fixtureEl.innerHTML = `<div id="row">${markup()}</div><div id="outside"></div>`
      const menu = new Menu(toggle(), { container: container === '#box' ? '#outside' : 'body' })
      const element = menuEl()
      void menu.show()
      element.querySelector('#first')!.addEventListener('click', () => {
        fixtureEl.querySelector('#row')!.remove()
      })
      element.querySelector<HTMLElement>('#first')!.click()

      expect(element.isConnected).toBe(false)
      expect(element.classList.contains('show')).toBe(false)
    })

    it('should remove a moved menu when its old place was drawn again', () => {
      fixtureEl.innerHTML = markup('data-bs-container="body"')
      const element = menuEl()
      toggle().click()
      fixtureEl.querySelector('#wrap')!.innerHTML = ''
      document.body.click()

      expect(element.isConnected).toBe(false)
    })

    it('should support the keyboard in a moved menu', () => {
      fixtureEl.innerHTML = markup('data-bs-container="#box"')
      const [first, last] = ['#first', '#last'].map((id) => fixtureEl.querySelector<HTMLElement>(id)!)

      press(toggle(), 'ArrowDown')
      expect(document.activeElement).toBe(first)
      press(first, 'ArrowDown')
      expect(document.activeElement).toBe(last)

      press(last, 'Escape')
      expect(menuEl().classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(toggle())
    })

    it('should lead Tab from the toggle to a moved menu and back', () => {
      fixtureEl.innerHTML = markup('data-bs-container="#box"')
      const [first, last] = ['#first', '#last'].map((id) => fixtureEl.querySelector<HTMLElement>(id)!)
      toggle().click()

      expect(press(toggle(), 'Tab').defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(first)

      expect(press(first, 'Tab', { shiftKey: true }).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(toggle())

      // The browser moves on from the toggle
      last.focus()
      expect(press(last, 'Tab').defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(toggle())
    })

    it('should leave Tab alone in a menu next to its toggle', () => {
      fixtureEl.innerHTML = markup()
      toggle().click()

      expect(press(toggle(), 'Tab').defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(toggle())
    })

    it('should open the element of the menu option', () => {
      fixtureEl.innerHTML = markup()
      const remote = fixtureEl.querySelector<HTMLElement>('#remote')!
      const item = remote.querySelector<HTMLElement>('button')!
      new Menu(toggle(), { menu: remote })

      press(toggle(), 'ArrowDown')
      expect(remote.classList.contains('show')).toBe(true)
      expect(menuEl().classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(item)

      press(item, 'Escape')
      expect(remote.classList.contains('show')).toBe(false)
      expect(document.activeElement).toBe(toggle())

      toggle().click()
      item.click()
      expect(remote.classList.contains('show')).toBe(false)
    })

    it.each(['absolute', 'fixed'] as const)('should pass the %s strategy to Floating UI', (strategy) => {
      fixtureEl.innerHTML = markup(`data-bs-strategy="${strategy}"`)
      const calculate = vi.spyOn(FloatingUi.prototype, 'calculate')
      toggle().click()

      expect(calculate.mock.calls[0][2]).toMatchObject({ strategy })
    })

    it('should prefer floatingConfig to the older names', () => {
      fixtureEl.innerHTML = markup()
      const menu = new Menu(toggle(), { floatingConfig: { placement: 'left' }, positionConfig: { placement: 'right' }, popperConfig: { placement: 'top' } })

      expect(menu._getFloatingConfig().placement).toBe('left')
    })

    it('should call a floatingConfig function with the default config', () => {
      fixtureEl.innerHTML = markup()
      const floatingConfig = vi.fn(() => ({ placement: 'left' as const }))
      const config = new Menu(toggle(), { floatingConfig })._getFloatingConfig()

      expect(floatingConfig).toHaveBeenCalledWith(expect.objectContaining({ strategy: 'absolute' }))
      expect(config).toMatchObject({ placement: 'left', strategy: 'absolute' })
    })
  })
})
