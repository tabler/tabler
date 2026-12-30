import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import Drawer from '../../src/bootstrap/drawer'
import { clearFixture, getFixture } from '../helpers/fixture'

describe('Drawer', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    // A panel left open would keep the page inert and its scroll locked
    for (const el of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) {
      Drawer.getInstance(el)?.dispose()
      el.close()
    }
    // A test may end with its drawer open, so the page is still locked
    document.body.removeAttribute('style')
    document.body.removeAttribute('data-bs-overflow')
    document.body.removeAttribute('data-bs-padding-right')

    clearFixture()
  })

  const createDrawerHTML = () => ['<dialog class="drawer drawer-start">', '  <div class="drawer-header">', '    <h5 class="drawer-title">Drawer</h5>', '    <button type="button" class="btn-close" data-bs-dismiss="drawer"></button>', '  </div>', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Drawer.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Drawer.Default).toBeDefined()
      expect(Drawer.Default.backdrop).toBe(true)
      expect(Drawer.Default.keyboard).toBe(true)
      expect(Drawer.Default.scroll).toBe(false)
      expect(Drawer.Default.swipe).toBe(true)
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type config', () => {
      expect(Drawer.DefaultType).toBeDefined()
      expect(Drawer.DefaultType.backdrop).toBe('(boolean|string)')
    })
  })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Drawer.NAME).toBe('drawer')
    })
  })

  describe('constructor', () => {
    it('should create drawer instance', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el)

      expect(instance).toBeInstanceOf(Drawer)
      expect(Drawer.getInstance(el)).toBe(instance)
    })
  })

  describe('toggle', () => {
    it('should show when hidden', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          expect(instance._isShown).toBe(true)
          resolve()
        })

        instance.toggle()
      })
    })

    it('should hide when shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          el.addEventListener('hidden.bs.drawer', () => {
            expect(instance._isShown).toBe(false)
            resolve()
          })

          instance.toggle()
        })

        instance.show()
      })
    })
  })

  describe('show', () => {
    it('should show drawer', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          expect(instance._isShown).toBe(true)
          expect(el.open).toBe(true)
          expect(el.matches(':modal')).toBe(true)
          resolve()
        })

        instance.show()
      })
    })

    it('should not show if already shown', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)
        let showCount = 0

        el.addEventListener('show.bs.drawer', () => {
          showCount++
        })

        el.addEventListener('shown.bs.drawer', () => {
          instance.show()
          setTimeout(() => {
            expect(showCount).toBe(1)
            resolve()
          }, 30)
        })

        instance.show()
      })
    })

    it('should not show if show event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('show.bs.drawer', (event) => {
          event.preventDefault()
          setTimeout(() => {
            expect(instance._isShown).toBe(false)
            resolve()
          }, 30)
        })

        instance.show()
      })
    })

    it('should pass relatedTarget in show event', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML() + '<button id="trigger">Open</button>'
        const el = fixtureEl.querySelector('.drawer')!
        const trigger = fixtureEl.querySelector('#trigger') as HTMLElement
        const instance = new Drawer(el)

        el.addEventListener('show.bs.drawer', (event: any) => {
          expect(event.relatedTarget).toBe(trigger)
          resolve()
        })

        instance.show(trigger)
      })
    })
  })

  describe('return focus', () => {
    const open = (trigger: HTMLElement, el: Element, instance: Drawer, via: 'active' | 'related') =>
      new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
        trigger.focus()
        instance.show(via === 'related' ? trigger : undefined)
      })

    const close = (el: Element, instance: Drawer) =>
      new Promise<void>((resolve) => {
        el.addEventListener('hidden.bs.drawer', () => resolve(), { once: true })
        instance.hide()
      })

    const setup = () => {
      fixtureEl.innerHTML = `<button id="trigger">Open</button><button id="other">Other</button>${createDrawerHTML()}`
      const el = fixtureEl.querySelector('.drawer')!
      return {
        el,
        instance: new Drawer(el),
        trigger: fixtureEl.querySelector<HTMLElement>('#trigger')!,
        other: fixtureEl.querySelector<HTMLElement>('#other')!,
      }
    }

    it('should focus the previously focused element on hide', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'active')
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should focus the relatedTarget on hide', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'related')
      trigger.blur()
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should not steal focus when the app moved it elsewhere', async () => {
      const { el, instance, trigger, other } = setup()

      await open(trigger, el, instance, 'active')
      el.addEventListener('hidden.bs.drawer', () => other.focus(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should focus a previously focused SVG element on hide', async () => {
      const { el, instance } = setup()
      fixtureEl.insertAdjacentHTML('afterbegin', '<svg id="svg-trigger" tabindex="0" width="16" height="16"><rect width="16" height="16" /></svg>')
      const svg = fixtureEl.querySelector<SVGSVGElement>('#svg-trigger')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
        svg.focus()
        instance.show()
      })
      await close(el, instance)

      expect(document.activeElement).toBe(svg)
    })

    it('should restore focus when a hidden listener disposes the instance', async () => {
      const { el, instance, trigger } = setup()

      await open(trigger, el, instance, 'active')
      el.addEventListener('hidden.bs.drawer', () => instance.dispose(), { once: true })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should not restore focus when a hidden listener opens a new instance', async () => {
      const { el, instance, trigger, other } = setup()
      const focusTrigger = vi.spyOn(trigger, 'focus')
      let replacement: Drawer | undefined

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
      })
      el.addEventListener(
        'hidden.bs.drawer',
        () => {
          instance.dispose()
          replacement = new Drawer(el)
          replacement.show(other)
        },
        { once: true },
      )
      focusTrigger.mockClear()
      await close(el, instance)

      expect(focusTrigger).not.toHaveBeenCalled()

      await reopened
      await close(el, replacement!)

      expect(document.activeElement).toBe(other)
    })

    it('should keep the new target when a hidden listener reopens it', async () => {
      const { el, instance, trigger, other } = setup()

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
      })
      el.addEventListener('hidden.bs.drawer', () => instance.show(other), { once: true })
      await close(el, instance)
      await reopened
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should unwrap a jQuery trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
        instance.show({ jquery: '3.7.1', 0: trigger, length: 1 } as never)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should ignore the drawer itself as the trigger', async () => {
      const { el, instance, trigger } = setup()

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
        trigger.focus()
        instance.show(el as HTMLElement)
      })
      await close(el, instance)

      expect(document.activeElement).toBe(trigger)
    })

    it('should keep the new target when reopened during the hide transition', async () => {
      const { el, instance, trigger, other } = setup()

      await open(trigger, el, instance, 'active')
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
      })
      instance.hide()
      instance.show(other)
      await reopened
      await close(el, instance)

      expect(document.activeElement).toBe(other)
    })

    it('should focus the Data API trigger on hide', async () => {
      fixtureEl.innerHTML = '<button data-tblr-toggle="drawer" data-tblr-target="#testDrawer">Open</button><dialog class="drawer drawer-start" id="testDrawer"><div class="drawer-body">Content</div></dialog>'
      const el = fixtureEl.querySelector<HTMLElement>('#testDrawer')!
      const btn = fixtureEl.querySelector<HTMLElement>('[data-tblr-toggle="drawer"]')!

      await new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
        btn.click()
      })
      await close(el, Drawer.getInstance(el) as Drawer)

      expect(document.activeElement).toBe(btn)
    })
  })

  describe('hide', () => {
    it('should hide drawer', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          instance.hide()
        })

        el.addEventListener('hidden.bs.drawer', () => {
          expect(instance._isShown).toBe(false)
          expect(el.open).toBe(false)
          resolve()
        })

        instance.show()
      })
    })

    it('should not hide if not shown', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el)
      let hideCount = 0

      el.addEventListener('hide.bs.drawer', () => {
        hideCount++
      })

      instance.hide()
      expect(hideCount).toBe(0)
    })

    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          el.addEventListener('hide.bs.drawer', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(instance._isShown).toBe(true)
              resolve()
            }, 30)
          })

          instance.hide()
        })

        instance.show()
      })
    })
  })

  describe('dispose', () => {
    it('should dispose drawer', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el)

      instance.dispose()
      expect(Drawer.getInstance(el)).toBeNull()
    })
  })

  describe('keyboard', () => {
    it('should close on Escape when keyboard is true', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el, { keyboard: true })

        el.addEventListener('shown.bs.drawer', () => {
          el.addEventListener('hidden.bs.drawer', () => {
            expect(instance._isShown).toBe(false)
            resolve()
          })

          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        })

        instance.show()
      })
    })

    it('should fire hidePrevented when keyboard is false and Escape pressed', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        new Drawer(el, { keyboard: false })

        el.addEventListener('shown.bs.drawer', () => {
          el.addEventListener('hidePrevented.bs.drawer', () => {
            resolve()
          })

          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        })

        Drawer.getOrCreateInstance(el)?.show()
      })
    })

    it('should ignore non-Escape keys', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))

          setTimeout(() => {
            expect(instance._isShown).toBe(true)
            resolve()
          }, 30)
        })

        instance.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Drawer.getInstance(fixtureEl)).toBeNull()
    })

    it('should return drawer instance', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el)

      expect(Drawer.getInstance(el)).toBe(instance)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return existing instance', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el)

      expect(Drawer.getOrCreateInstance(el)).toBe(instance)
    })

    it('should create new instance', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!

      expect(Drawer.getInstance(el)).toBeNull()
      expect(Drawer.getOrCreateInstance(el)).toBeInstanceOf(Drawer)
    })
  })

  describe('scroll option', () => {
    it('should not hide scrollbar when scroll is true', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el, { scroll: true })

        el.addEventListener('shown.bs.drawer', () => {
          expect(instance._isShown).toBe(true)
          resolve()
        })

        instance.show()
      })
    })
  })

  describe('backdrop option', () => {
    it('should work with backdrop set to false', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = createDrawerHTML()
        const el = fixtureEl.querySelector('.drawer')!
        const instance = new Drawer(el, { backdrop: false })

        el.addEventListener('shown.bs.drawer', () => {
          expect(instance._isShown).toBe(true)
          resolve()
        })

        instance.show()
      })
    })

    it('should create drawer with static backdrop option', () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = new Drawer(el, { backdrop: 'static' })

      expect(instance).toBeInstanceOf(Drawer)
    })
  })

  describe('data-tblr-toggle', () => {
    it('should open drawer via data-tblr-toggle="drawer"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="drawer" data-bs-target="#testDrawer">Open</button>', '<dialog class="drawer drawer-start" id="testDrawer">', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

        const drawerEl = fixtureEl.querySelector('#testDrawer')!
        const btn = fixtureEl.querySelector('[data-tblr-toggle="drawer"]') as HTMLElement

        drawerEl.addEventListener('shown.bs.drawer', () => {
          const instance = Drawer.getInstance(drawerEl) as Drawer
          expect(instance._isShown).toBe(true)
          resolve()
        })

        btn.click()
      })
    })

    it('should open drawer via data-tblr-toggle with data-tblr-target', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<button data-tblr-toggle="drawer" data-tblr-target="#testDrawer">Open</button>', '<dialog class="drawer drawer-start" id="testDrawer">', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

        const drawerEl = fixtureEl.querySelector('#testDrawer')!
        const btn = fixtureEl.querySelector('[data-tblr-toggle="drawer"]') as HTMLElement

        drawerEl.addEventListener('shown.bs.drawer', () => {
          const instance = Drawer.getInstance(drawerEl) as Drawer
          expect(instance._isShown).toBe(true)
          resolve()
        })

        btn.click()
      })
    })
  })

  describe('data-tblr-dismiss', () => {
    it('should close drawer via data-tblr-dismiss="drawer"', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="drawer drawer-start">', '  <div class="drawer-header">', '    <button type="button" class="btn-close" data-tblr-dismiss="drawer"></button>', '  </div>', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

        const el = fixtureEl.querySelector('.drawer')!
        const dismissBtn = fixtureEl.querySelector('[data-tblr-dismiss="drawer"]') as HTMLElement
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          dismissBtn.click()
        })

        el.addEventListener('hidden.bs.drawer', () => {
          expect(instance._isShown).toBe(false)
          resolve()
        })

        instance.show()
      })
    })
  })

  describe('swipe to dismiss', () => {
    const swipeDismisses = (placement: string, from: [number, number], to: [number, number], dir = 'ltr') => {
      Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
      document.documentElement.dir = dir
      fixtureEl.innerHTML = createDrawerHTML().replace('drawer-start', placement)
      const el = fixtureEl.querySelector<HTMLElement>('.drawer')!
      const drawer = new Drawer(el)
      const hide = vi.spyOn(drawer, 'hide')
      drawer._isShown = true
      const init = { bubbles: true, pointerType: 'touch' }
      el.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: from[0], clientY: from[1] }))
      el.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: to[0], clientY: to[1] }))
      document.documentElement.dir = ''
      delete (document.documentElement as Record<string, unknown>).ontouchstart
      return hide.mock.calls.length === 1
    }

    it('should follow the placement', () => {
      expect(swipeDismisses('drawer-start', [200, 0], [50, 0])).toBe(true)
      expect(swipeDismisses('drawer-start', [50, 0], [200, 0])).toBe(false)
      expect(swipeDismisses('drawer-end', [50, 0], [200, 0])).toBe(true)
      expect(swipeDismisses('drawer-bottom', [0, 50], [0, 200])).toBe(true)
      expect(swipeDismisses('drawer-top', [0, 200], [0, 50])).toBe(true)
    })

    it('should stay open on a mouse click that follows a cancelled touch scroll', () => {
      Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
      fixtureEl.innerHTML = createDrawerHTML().replace('drawer-start', 'drawer-end')
      const el = fixtureEl.querySelector<HTMLElement>('.drawer')!
      const drawer = new Drawer(el)
      const hide = vi.spyOn(drawer, 'hide')
      drawer._isShown = true

      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: 300, clientY: 200 }))
      el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', clientX: 300, clientY: 60 }))
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', clientX: 300, clientY: 100 }))
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', clientX: 300, clientY: 100 }))

      delete (document.documentElement as Record<string, unknown>).ontouchstart
      expect(hide).not.toHaveBeenCalled()
    })

    it('should mirror horizontal placements in RTL', () => {
      expect(swipeDismisses('drawer-start', [50, 0], [200, 0], 'rtl')).toBe(true)
      expect(swipeDismisses('drawer-end', [200, 0], [50, 0], 'rtl')).toBe(true)
    })
  })

  describe('open without show()', () => {
    // The stylesheet makes an open drawer `fixed`; an example in the page is `static`
    const open = '<dialog class="drawer drawer-start" open style="position: fixed"><button data-bs-dismiss="drawer">Close</button></dialog>'
    const example = open.replace('fixed', 'static')
    const load = () => window.dispatchEvent(new Event('load'))

    it('should take over a panel that is open in the markup', async () => {
      fixtureEl.innerHTML = open
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const { overflow } = document.body.style

      load()

      const instance = Drawer.getInstance(el) as Drawer
      expect(instance._isShown).toBe(true)
      expect(el.matches(':modal')).toBe(false)
      expect(document.body.style.overflow).toBe(overflow)

      await instance.hide()
      expect(el.open).toBe(false)
    })

    it('should leave an example that is open in the page alone', () => {
      fixtureEl.innerHTML = example
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!

      load()
      expect(Drawer.getInstance(el)).toBeNull()

      el.querySelector('button')!.click()
      expect(el.open).toBe(true)
    })

    it('should not open a panel that only has the `.show` class', () => {
      fixtureEl.innerHTML = createDrawerHTML().replace('drawer-start', 'drawer-start show')
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!

      load()

      expect(Drawer.getInstance(el)).toBeNull()
      expect(el.open).toBe(false)
    })

    it('should close a panel that the browser opened, with the events', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const events: string[] = []
      for (const name of ['hide', 'hidden']) {
        el.addEventListener(`${name}.bs.drawer`, () => events.push(name))
      }
      // What `command="show-modal"` does
      el.showModal()

      const hidden = new Promise((resolve) => el.addEventListener('hidden.bs.drawer', resolve, { once: true }))
      el.querySelector<HTMLElement>('[data-bs-dismiss]')!.click()
      await hidden

      expect(events).toEqual(['hide', 'hidden'])
      expect(el.open).toBe(false)
    })

    it('should not show a panel that the browser opened again, and toggle it closed', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const show = vi.fn()
      el.addEventListener('show.bs.drawer', show)
      el.showModal()
      const instance = new Drawer(el)

      await instance.show()
      expect(show).not.toHaveBeenCalled()

      await instance.toggle()
      expect(el.open).toBe(false)
    })

    it('should make room for another drawer', () => {
      fixtureEl.innerHTML = '<dialog class="drawer" id="native"><button data-bs-toggle="drawer" data-bs-target="#other">Other</button></dialog><dialog class="drawer" id="other"></dialog>'
      const native = fixtureEl.querySelector<HTMLDialogElement>('#native')!
      native.showModal()

      native.querySelector('button')!.click()

      expect((Drawer.getInstance(native) as Drawer)._isShown).toBe(false)
      expect((Drawer.getInstance(fixtureEl.querySelector('#other')!) as Drawer)._isShown).toBe(true)
    })
  })

  describe('.drawer-instant', () => {
    it('should open and close without waiting for a transition', () => {
      fixtureEl.innerHTML = createDrawerHTML().replace('drawer-start', 'drawer-start drawer-instant')
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      el.style.transition = 'transform 5s'
      const instance = new Drawer(el)
      const events: string[] = []
      for (const name of ['shown', 'hidden']) {
        el.addEventListener(`${name}.bs.drawer`, () => events.push(name))
      }

      void instance.show()
      void instance.hide()

      expect(events).toEqual(['shown', 'hidden'])
      expect(el.open).toBe(false)
    })
  })

  describe('data-bs-dismiss in a responsive drawer', () => {
    it('should close .lg:drawer without data-bs-target', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="lg:drawer drawer-start">', '  <div class="drawer-header">', '    <button type="button" class="btn-close" data-bs-dismiss="drawer"></button>', '  </div>', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

        const el = fixtureEl.querySelector('.lg\\:drawer')!
        const dismissBtn = fixtureEl.querySelector('[data-bs-dismiss="drawer"]') as HTMLElement
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          dismissBtn.click()
        })

        el.addEventListener('hidden.bs.drawer', () => {
          expect(instance._isShown).toBe(false)
          resolve()
        })

        instance.show()
      })
    })

    it('should close .md:drawer via data-tblr-dismiss without data-bs-target', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<dialog class="md:drawer drawer-end">', '  <div class="drawer-header">', '    <button type="button" class="btn-close" data-tblr-dismiss="drawer"></button>', '  </div>', '  <div class="drawer-body">Content</div>', '</dialog>'].join('')

        const el = fixtureEl.querySelector('.md\\:drawer')!
        const dismissBtn = fixtureEl.querySelector('[data-tblr-dismiss="drawer"]') as HTMLElement
        const instance = new Drawer(el)

        el.addEventListener('shown.bs.drawer', () => {
          dismissBtn.click()
        })

        el.addEventListener('hidden.bs.drawer', () => {
          expect(instance._isShown).toBe(false)
          resolve()
        })

        instance.show()
      })
    })
  })

  describe('backdrop click', () => {
    const shown = (el: Element, config: Record<string, unknown>) =>
      new Promise<Drawer>((resolve) => {
        const instance = new Drawer(el, config)
        el.addEventListener('shown.bs.drawer', () => resolve(instance), { once: true })
        instance.show()
      })

    // A click on `::backdrop` has the dialog as its target, at a point outside its box
    const mousedown = (el: Element, where: 'outside' | 'inside') => {
      const rect = el.getBoundingClientRect()
      const point = where === 'outside' ? { clientX: rect.right + 10, clientY: rect.bottom + 10 } : { clientX: rect.left + 1, clientY: rect.top + 1 }

      el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, ...point }))
    }

    it('should hide the drawer', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = await shown(el, {})
      const hide = vi.spyOn(instance, 'hide')

      mousedown(el, 'outside')

      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('should not hide on a click on the edge of the panel', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = await shown(el, {})
      const hide = vi.spyOn(instance, 'hide')

      mousedown(el, 'inside')

      expect(hide).not.toHaveBeenCalled()
    })

    it('should not hide on a click inside the panel', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = await shown(el, {})
      const hide = vi.spyOn(instance, 'hide')

      mousedown(el.querySelector('.drawer-body')!, 'outside')

      expect(hide).not.toHaveBeenCalled()
    })

    it('should not hide without a backdrop', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = await shown(el, { backdrop: false })
      const hide = vi.spyOn(instance, 'hide')

      mousedown(el, 'outside')

      expect(hide).not.toHaveBeenCalled()
    })

    it('should fire hidePrevented and stay open with a static backdrop', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector('.drawer')!
      const instance = await shown(el, { backdrop: 'static' })
      const hide = vi.spyOn(instance, 'hide')
      const hidePrevented = vi.fn()
      el.addEventListener('hidePrevented.bs.drawer', hidePrevented)

      mousedown(el, 'outside')

      expect(hidePrevented).toHaveBeenCalledTimes(1)
      expect(hide).not.toHaveBeenCalled()
      expect(instance._isShown).toBe(true)
    })
  })

  describe('native dialog', () => {
    const shown = (el: Element, config: Record<string, unknown> = {}) =>
      new Promise<Drawer>((resolve) => {
        const instance = new Drawer(el, config)
        el.addEventListener('shown.bs.drawer', () => resolve(instance), { once: true })
        instance.show()
      })

    const hidden = (el: Element) =>
      new Promise<void>((resolve) => {
        el.addEventListener('hidden.bs.drawer', () => resolve(), { once: true })
      })

    it('should throw when the element is not a dialog', () => {
      fixtureEl.innerHTML = '<div class="drawer drawer-start"></div>'
      const instance = new Drawer(fixtureEl.querySelector('.drawer')!)

      expect(() => instance.show()).toThrow(TypeError)
      expect(instance._isShown).toBe(false)
    })

    it('should open as a modal dialog by default', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      await shown(el)

      expect(el.matches(':modal')).toBe(true)
      expect(el.classList.contains('drawer-no-backdrop')).toBe(false)
    })

    it('should stay modal with the page scroll on', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      await shown(el, { scroll: true })

      expect(el.matches(':modal')).toBe(true)
    })

    it('should stay modal and mark the missing backdrop when only the backdrop is off', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = await shown(el, { backdrop: false })

      expect(el.matches(':modal')).toBe(true)
      expect(el.classList.contains('drawer-no-backdrop')).toBe(true)

      const done = hidden(el)
      instance.hide()
      await done

      expect(el.classList.contains('drawer-no-backdrop')).toBe(false)
    })

    it('should open as a non-modal dialog without a backdrop and with the page scroll on', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      await shown(el, { backdrop: false, scroll: true })

      expect(el.open).toBe(true)
      expect(el.matches(':modal')).toBe(false)
    })

    it('should close the dialog and drop the state classes on hide', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = await shown(el)

      const done = hidden(el)
      instance.hide()
      expect(el.open).toBe(true)
      expect(el.classList.contains('hiding')).toBe(true)
      await done

      expect(el.open).toBe(false)
      expect(el.className).toBe('drawer drawer-start')
    })

    it('should move a detached panel to the body', async () => {
      const el = document.createElement('dialog')
      el.className = 'drawer drawer-start'
      const instance = await shown(el)

      expect(el.parentNode).toBe(document.body)

      instance.dispose()
      el.remove()
    })

    it('should hide on the cancel event of the browser', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = await shown(el)
      const hide = vi.spyOn(instance, 'hide')
      const cancel = new Event('cancel', { cancelable: true })

      el.dispatchEvent(cancel)

      expect(cancel.defaultPrevented).toBe(true)
      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('should fire hidePrevented on cancel when keyboard is false', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = await shown(el, { keyboard: false })
      const hidePrevented = vi.fn()
      el.addEventListener('hidePrevented.bs.drawer', hidePrevented)
      const cancel = new Event('cancel', { cancelable: true })

      el.dispatchEvent(cancel)

      expect(cancel.defaultPrevented).toBe(true)
      expect(hidePrevented).toHaveBeenCalledTimes(1)
      expect(instance._isShown).toBe(true)
    })

    it('should ignore a cancel event that bubbles up from a file input', async () => {
      fixtureEl.innerHTML = createDrawerHTML().replace('Content', '<input type="file">')
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = await shown(el)
      const hide = vi.spyOn(instance, 'hide')

      el.querySelector('input')!.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }))

      expect(hide).not.toHaveBeenCalled()
    })

    it('should cancel the Escape key itself', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      await shown(el)
      const keydown = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })

      el.dispatchEvent(keydown)

      expect(keydown.defaultPrevented).toBe(true)
    })

    it('should clean up after a close that did not go through hide()', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const overflow = document.body.style.overflow
      const instance = await shown(el)

      const done = hidden(el)
      el.close()
      await done

      expect(instance._isShown).toBe(false)
      expect(el.open).toBe(false)
      expect(document.body.style.overflow).toBe(overflow)
    })

    it('should lock the page scroll once and release it on hide', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const overflow = document.body.style.overflow
      const instance = await shown(el)

      expect(document.body.style.overflow).toBe('hidden')

      // Shown again while it slides out: still one lock
      instance.hide()
      const reopened = new Promise<void>((resolve) => {
        el.addEventListener('shown.bs.drawer', () => resolve(), { once: true })
      })
      instance.show()
      await reopened

      expect(el.open).toBe(true)
      expect(el.classList.contains('hiding')).toBe(false)

      const done = hidden(el)
      instance.hide()
      await done

      expect(document.body.style.overflow).toBe(overflow)
    })

    it('should close an open panel on dispose', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const el = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const overflow = document.body.style.overflow
      const instance = await shown(el)
      const hiddenSpy = vi.fn()
      el.addEventListener('hidden.bs.drawer', hiddenSpy)

      instance.dispose()

      expect(el.open).toBe(false)
      expect(el.open).toBe(false)
      expect(document.body.style.overflow).toBe(overflow)
      expect(hiddenSpy).not.toHaveBeenCalled()
    })
  })

  describe('data-api trigger', () => {
    it('should take the options from the trigger', () => {
      fixtureEl.innerHTML = '<button data-bs-toggle="drawer" data-bs-target="#panel" data-bs-backdrop="false" data-bs-scroll="true">Open</button><dialog class="drawer" id="panel"></dialog>'

      fixtureEl.querySelector('button')!.click()

      const panel = fixtureEl.querySelector<HTMLDialogElement>('#panel')!
      expect(panel.open).toBe(true)
      expect(panel.matches(':modal')).toBe(false)
    })

    const click = (selector: string): MouseEvent => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      fixtureEl.querySelector(selector)!.dispatchEvent(event)
      return event
    }

    it('should hide an open drawer before showing another one', () => {
      fixtureEl.innerHTML = ['<button data-bs-toggle="drawer" data-bs-target="#second">Open</button>', '<dialog class="drawer drawer-start" id="first"></dialog>', '<dialog class="drawer drawer-end" id="second"></dialog>'].join('')
      const first = new Drawer('#first')
      first.show()
      const hide = vi.spyOn(first, 'hide')

      click('button')

      expect(hide).toHaveBeenCalledTimes(1)
      expect((Drawer.getInstance(fixtureEl.querySelector('#second')!) as Drawer)._isShown).toBe(true)
    })

    it('should not follow a link trigger', () => {
      fixtureEl.innerHTML = '<a href="#linked" data-bs-toggle="drawer">Open</a><dialog class="drawer drawer-start" id="linked"></dialog>'

      expect(click('a').defaultPrevented).toBe(true)
      expect(Drawer.getInstance(fixtureEl.querySelector('#linked')!)).not.toBeNull()
    })

    it('should ignore a disabled trigger and a trigger without a target', () => {
      fixtureEl.innerHTML = ['<button class="disabled" data-bs-toggle="drawer" data-bs-target="#target">Open</button>', '<button id="lost" data-bs-toggle="drawer" data-bs-target="#missing">Open</button>', '<dialog class="drawer drawer-start" id="target"></dialog>'].join('')

      click('button.disabled')
      expect(() => click('#lost')).not.toThrow()

      expect(Drawer.getInstance(fixtureEl.querySelector('#target')!)).toBeNull()
    })
  })

  describe('resize', () => {
    it('should hide a responsive drawer that stops being an overlay on resize', () => {
      // Above its breakpoint the stylesheet makes the panel `position: static`,
      // which the top layer turns into `absolute`
      fixtureEl.innerHTML = ['<dialog class="lg:drawer drawer-start" id="inline" style="position: static"></dialog>', '<dialog class="lg:drawer drawer-start" id="overlay"></dialog>', '<dialog class="lg:drawer drawer-start" id="closed" style="position: static"></dialog>'].join('')
      const inline = new Drawer('#inline', { scroll: true })
      const overlay = new Drawer('#overlay', { scroll: true })
      new Drawer('#closed')
      inline.show()
      overlay.show()
      const hide = vi.spyOn(Drawer.prototype, 'hide')

      window.dispatchEvent(new Event('resize'))

      expect(hide).toHaveBeenCalledTimes(1)
      expect(inline._isShown).toBe(false)
      expect(overlay._isShown).toBe(true)
    })
  })

  describe('sidebar', () => {
    // The stylesheet sets the custom property on a sidebar below its breakpoint
    const drawer = 'style="--tblr-sidebar-drawer: 1"'

    const click = (selector: string): void => {
      fixtureEl.querySelector(selector)!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    }

    it('should open a sidebar that is a drawer', () => {
      fixtureEl.innerHTML = `<button data-bs-toggle="drawer" data-bs-target="#sidebar">Open</button><dialog class="sidebar" id="sidebar" ${drawer}></dialog>`

      click('button')

      expect((Drawer.getInstance(fixtureEl.querySelector('#sidebar')!) as Drawer)._isShown).toBe(true)
    })

    it('should not open a sidebar that is expanded', () => {
      fixtureEl.innerHTML = '<button data-bs-toggle="drawer" data-bs-target="#sidebar">Open</button><dialog class="sidebar" id="sidebar"></dialog>'

      click('button')

      expect(Drawer.getInstance(fixtureEl.querySelector('#sidebar')!)).toBeNull()
      expect(fixtureEl.querySelector<HTMLDialogElement>('#sidebar')!.open).toBe(false)
    })

    it('should hide an open sidebar before showing a drawer', () => {
      fixtureEl.innerHTML = [`<dialog class="sidebar" id="sidebar" ${drawer}>`, '  <button data-bs-toggle="drawer" data-bs-target="#settings">Customize</button>', '</dialog>', '<dialog class="drawer drawer-end" id="settings"></dialog>'].join('')
      const sidebar = new Drawer('#sidebar')
      sidebar.show()
      const hide = vi.spyOn(sidebar, 'hide')

      click('button')

      expect(hide).toHaveBeenCalledTimes(1)
      expect((Drawer.getInstance(fixtureEl.querySelector('#settings')!) as Drawer)._isShown).toBe(true)
    })

    it('should return focus to the sidebar toggler when the panel was opened from the sidebar', async () => {
      fixtureEl.innerHTML = [
        '<button id="toggler" data-bs-toggle="drawer" data-bs-target="#sidebar">Open</button>',
        `<dialog class="sidebar" id="sidebar" ${drawer}>`,
        '  <button id="customize" data-bs-toggle="drawer" data-bs-target="#settings">Customize</button>',
        '</dialog>',
        '<dialog class="drawer drawer-end" id="settings"><button>Save</button></dialog>',
      ].join('')
      const opened = (selector: string) => new Promise((resolve) => fixtureEl.querySelector(selector)!.addEventListener('shown.bs.drawer', resolve, { once: true }))
      const closed = (selector: string) => new Promise((resolve) => fixtureEl.querySelector(selector)!.addEventListener('hidden.bs.drawer', resolve, { once: true }))

      const sidebarOpened = opened('#sidebar')
      click('#toggler')
      await sidebarOpened

      const switched = Promise.all([opened('#settings'), closed('#sidebar')])
      click('#customize')
      await switched

      await (Drawer.getInstance(fixtureEl.querySelector('#settings')!) as Drawer).hide()

      expect(document.activeElement).toBe(fixtureEl.querySelector('#toggler'))
    })

    it('should hide an open sidebar that stops being a drawer on resize', () => {
      fixtureEl.innerHTML = `<dialog class="sidebar" id="sidebar" ${drawer}></dialog>`
      const el = fixtureEl.querySelector<HTMLElement>('#sidebar')!
      const sidebar = new Drawer(el)
      sidebar.show()

      window.dispatchEvent(new Event('resize'))
      expect(sidebar._isShown).toBe(true)

      // The window grew past the breakpoint: the sidebar is still `fixed`
      el.removeAttribute('style')
      window.dispatchEvent(new Event('resize'))
      expect(sidebar._isShown).toBe(false)
    })

    it('should close a sidebar via data-bs-dismiss without a target', () => {
      fixtureEl.innerHTML = `<dialog class="sidebar" ${drawer}><button data-bs-dismiss="drawer">Close</button></dialog>`
      const sidebar = new Drawer(fixtureEl.querySelector<HTMLElement>('.sidebar')!)
      sidebar.show()
      const hide = vi.spyOn(sidebar, 'hide')

      click('button')

      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('should swipe a sidebar away towards its own side', () => {
      const swipeDismisses = (classes: string, from: number, to: number) => {
        Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
        fixtureEl.innerHTML = `<dialog class="${classes}"></dialog>`
        const el = fixtureEl.querySelector<HTMLElement>('dialog')!
        const sidebar = new Drawer(el)
        const hide = vi.spyOn(sidebar, 'hide')
        sidebar._isShown = true
        const init = { bubbles: true, pointerType: 'touch' }
        el.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: from, clientY: 0 }))
        el.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: to, clientY: 0 }))
        delete (document.documentElement as Record<string, unknown>).ontouchstart
        return hide.mock.calls.length === 1
      }

      expect(swipeDismisses('sidebar', 200, 50)).toBe(true)
      expect(swipeDismisses('sidebar', 50, 200)).toBe(false)
      expect(swipeDismisses('sidebar sidebar-end', 50, 200)).toBe(true)
      expect(swipeDismisses('sidebar sidebar-end', 200, 50)).toBe(false)
    })
  })

  describe('edge cases', () => {
    it('should unlock the page when an open drawer is disposed', async () => {
      fixtureEl.innerHTML = createDrawerHTML()
      const instance = new Drawer(fixtureEl.querySelector('.drawer')!)
      await instance.show()
      expect(document.body.style.overflow).toBe('hidden')

      instance.dispose()

      expect(document.body.style.overflow).toBe('')
    })

    it('should leave the page alone when a closed drawer is disposed', async () => {
      fixtureEl.innerHTML = createDrawerHTML() + createDrawerHTML()
      const [first, second] = fixtureEl.querySelectorAll('.drawer')
      const closed = new Drawer(first)
      const open = new Drawer(second)
      await open.show()

      closed.dispose()
      expect(document.body.style.overflow).toBe('hidden')

      open.dispose()
    })

    it('should open next to a shown drawer without an instance', () => {
      fixtureEl.innerHTML = `
        <dialog class="drawer" id="static" open style="position: static"></dialog>
        <button data-bs-toggle="drawer" data-bs-target="#target"></button>
        <dialog class="drawer" id="target"></dialog>`

      fixtureEl.querySelector('button')!.click()

      const instance = Drawer.getInstance(fixtureEl.querySelector('#target')!) as Drawer
      expect(instance._isShown).toBe(true)
      instance.dispose()
    })
  })

  describe('show() before hide() has finished', () => {
    it('should stay open as a modal dialog, and release the page once hidden', async () => {
      fixtureEl.innerHTML = '<dialog class="drawer" style="transition: transform 50ms"></dialog>'
      const element = fixtureEl.querySelector<HTMLDialogElement>('.drawer')!
      const instance = new Drawer(element)
      const { overflow } = document.body.style
      await instance.show()
      void instance.hide()
      await instance.show()
      await new Promise((resolve) => setTimeout(resolve, 200))

      expect(element.open).toBe(true)
      expect(element.classList.contains('hiding')).toBe(false)
      expect(element.matches(':modal')).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      await instance.hide()
      expect(element.open).toBe(false)
      expect(document.body.style.overflow).toBe(overflow)
      instance.dispose()
    })
  })
})
