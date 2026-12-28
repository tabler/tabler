import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import Carousel from '../../src/bootstrap/carousel'
import Collapse from '../../src/bootstrap/collapse'
import Dropdown from '../../src/bootstrap/dropdown'
import Modal from '../../src/bootstrap/modal'
import Offcanvas from '../../src/bootstrap/offcanvas'
import ScrollSpy from '../../src/bootstrap/scrollspy'
import Tab from '../../src/bootstrap/tab'
import Toast from '../../src/bootstrap/toast'
import Toggler from '../../src/bootstrap/toggler'
import Tooltip from '../../src/bootstrap/tooltip'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import { defineJQueryPlugin } from '../../src/bootstrap/util/index'
import type { JQueryPluginFunction } from '../../src/bootstrap/types'

type Handler = (event: FakeEvent) => void

// A stand-in for the parts of jQuery the framework talks to
class FakeEvent {
  [key: string]: unknown
  type: string
  _prevented = false
  _stopped = false
  _stoppedNow = false

  constructor(type: string, args?: Record<string, unknown>) {
    this.type = type
    Object.assign(this, args)
  }

  preventDefault(): void {
    this._prevented = true
  }

  stopPropagation(): void {
    this._stopped = true
  }

  stopImmediatePropagation(): void {
    this._stopped = true
    this._stoppedNow = true
  }

  isDefaultPrevented = (): boolean => this._prevented
  isPropagationStopped = (): boolean => this._stopped
  isImmediatePropagationStopped = (): boolean => this._stoppedNow
}

const createJQuery = () => {
  const handlers: { element: EventTarget; type: string; handler: Handler }[] = []
  const events: FakeEvent[] = []

  const $ = (element: EventTarget) => ({
    on(type: string, handler: Handler): void {
      handlers.push({ element, type, handler })
    },
    trigger(event: FakeEvent): void {
      events.push(event)
      for (const entry of handlers) {
        if (entry.element === element && entry.type === event.type) {
          entry.handler(event)
        }
      }
    },
    each(callback: (this: HTMLElement, index: number) => void): void {
      callback.call(element as HTMLElement, 0)
    },
  })

  return Object.assign($, {
    fn: {} as Record<string, JQueryPluginFunction>,
    Event: (type: string, args?: Record<string, unknown>) => new FakeEvent(type, args),
    events,
  })
}

const collectionOf = (...elements: Element[]) => ({
  each(callback: (this: HTMLElement, index: number) => void) {
    elements.forEach((element, index) => callback.call(element as HTMLElement, index))
    return this
  },
})

const modalMarkup = '<div class="modal" tabindex="-1"><div class="modal-dialog"></div></div>'

describe('jQuery', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearFixture()
    delete window.jQuery
    document.body.removeAttribute('data-bs-no-jquery')
    document.body.removeAttribute('data-tblr-no-jquery')
  })

  // `guarded`: the plugin also refuses its private methods
  describe.each([
    { Plugin: Carousel, markup: '<div class="carousel"><div class="carousel-inner"></div></div>', method: 'pause', guarded: true },
    { Plugin: Collapse, markup: '<div class="collapse"></div>', method: 'show', guarded: false },
    { Plugin: Dropdown, markup: '<div><button data-bs-toggle="dropdown"></button><div class="dropdown-menu"></div></div>', method: 'show', guarded: false },
    { Plugin: Modal, markup: modalMarkup, method: 'show', guarded: false },
    { Plugin: Offcanvas, markup: '<div class="offcanvas"></div>', method: 'show', guarded: true },
    { Plugin: ScrollSpy, markup: '<div style="overflow: auto"></div>', method: 'refresh', guarded: true },
    { Plugin: Tab, markup: '<div class="nav" role="tablist"><button data-bs-toggle="tab"></button></div>', method: 'show', guarded: true },
    { Plugin: Toast, markup: '<div class="toast"></div>', method: 'show', guarded: false },
    { Plugin: Tooltip, markup: '<a href="#" title="Tip"></a>', method: 'show', guarded: false },
  ])('$Plugin.NAME plugin', ({ Plugin, markup, method, guarded }) => {
    const setup = (): HTMLElement[] => {
      fixtureEl.innerHTML = markup + markup
      return [...fixtureEl.children].map((child) => child.querySelector<HTMLElement>('[data-bs-toggle]') ?? (child as HTMLElement))
    }
    const call = (elements: HTMLElement[], ...args: unknown[]): unknown => Plugin.jQueryInterface.call(collectionOf(...elements) as never, ...(args as [unknown]))

    it('should create an instance for every element and return the collection', () => {
      const elements = setup()
      vi.spyOn(Plugin.prototype as never, method).mockReturnValue(undefined as never)
      const collection = collectionOf(...elements)

      expect(Plugin.jQueryInterface.call(collection as never)).toBe(collection)
      for (const element of elements) {
        expect(Plugin.getInstance(element)).toBeInstanceOf(Plugin)
      }
    })

    it(`should call "${method}" on every element`, () => {
      const elements = setup()
      call(elements)
      const spy = vi.spyOn(Plugin.prototype as never, method).mockReturnValue(undefined as never)
      call(elements, method)

      expect(spy.mock.contexts).toEqual(elements.map((element) => Plugin.getInstance(element)))
    })

    it('should throw on an unknown method', () => {
      expect(() => call(setup(), 'noMethod')).toThrow(new TypeError('No method named "noMethod"'))
    })

    if (guarded) {
      it('should throw on a private method', () => {
        for (const name of ['_getConfig', 'constructor']) {
          expect(() => call(setup(), name)).toThrow(new TypeError(`No method named "${name}"`))
        }
      })
    }
  })

  describe('plugin arguments', () => {
    it('should pass the config object to a new instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tip"></a>'
      const element = fixtureEl.querySelector('a')!
      Tooltip.jQueryInterface.call(collectionOf(element) as never, { placement: 'bottom' })

      expect((Tooltip.getInstance(element) as Tooltip)._config.placement).toBe('bottom')
    })

    it('should go to a slide given by number', () => {
      fixtureEl.innerHTML = '<div class="carousel"></div>'
      const element = fixtureEl.querySelector('.carousel')!
      const spy = vi.spyOn(Carousel.prototype, 'to').mockReturnValue(undefined)
      Carousel.jQueryInterface.call(collectionOf(element) as never, 2)

      expect(spy).toHaveBeenCalledExactlyOnceWith(2)
    })

    it('should pass the related target to the modal', () => {
      fixtureEl.innerHTML = `${modalMarkup}<button></button>`
      const button = fixtureEl.querySelector('button')!
      const spy = vi.spyOn(Modal.prototype, 'show').mockReturnValue(undefined)
      Modal.jQueryInterface.call(collectionOf(fixtureEl.querySelector('.modal')!) as never, 'show', button)

      expect(spy).toHaveBeenCalledExactlyOnceWith(button)
    })

    it.each([
      { name: 'show', open: false },
      { name: 'hide', open: true },
    ])('should not toggle a collapse before "$name"', async ({ name, open }) => {
      fixtureEl.innerHTML = `<div class="collapse ${open ? 'show' : ''}"></div>`
      const element = fixtureEl.querySelector('.collapse')!
      const toggle = vi.spyOn(Collapse.prototype, 'toggle')
      const done = new Promise((resolve) => element.addEventListener(open ? 'hidden.bs.collapse' : 'shown.bs.collapse', resolve))
      Collapse.jQueryInterface.call(collectionOf(element) as never, name)
      await done

      expect(toggle).not.toHaveBeenCalled()
      expect(element.classList.contains('show')).toBe(!open)
    })

    it('should toggle a toggler only on "toggle"', () => {
      fixtureEl.innerHTML = '<div data-bs-value="on"></div>'
      const element = fixtureEl.querySelector('div')!
      const spy = vi.spyOn(Toggler.prototype, 'toggle').mockReturnValue(undefined)
      Toggler.jQueryInterface.call(collectionOf(element) as never)

      expect(Toggler.getInstance(element)).toBeInstanceOf(Toggler)
      expect(spy).not.toHaveBeenCalled()

      Toggler.jQueryInterface.call(collectionOf(element) as never, 'toggle')
      expect(spy).toHaveBeenCalledOnce()
    })
  })

  describe('defineJQueryPlugin', () => {
    it('should register the plugin and give the name back on noConflict()', () => {
      const $ = createJQuery()
      const previous = vi.fn() as unknown as JQueryPluginFunction
      $.fn.modal = previous
      window.jQuery = $ as never
      defineJQueryPlugin(Modal)

      expect($.fn.modal).toBe(Modal.jQueryInterface)
      expect($.fn.modal.Constructor).toBe(Modal)

      expect($.fn.modal.noConflict!()).toBe(Modal.jQueryInterface)
      expect($.fn.modal).toBe(previous)
    })

    it.each(['data-bs-no-jquery', 'data-tblr-no-jquery'])('should not register the plugin with %s on the body', (attribute) => {
      const $ = createJQuery()
      window.jQuery = $ as never
      document.body.setAttribute(attribute, '')
      defineJQueryPlugin(Modal)

      expect($.fn.modal).toBeUndefined()
    })
  })

  describe('events', () => {
    let $: ReturnType<typeof createJQuery>
    let element: HTMLElement

    beforeEach(() => {
      $ = createJQuery()
      window.jQuery = $ as never
      fixtureEl.innerHTML = '<div></div>'
      element = fixtureEl.querySelector('div')!
    })

    it('should reach jQuery and native listeners with the same data', () => {
      const relatedTarget = document.createElement('button')
      const onJQuery = vi.fn()
      const onNative = vi.fn()
      $(element).on('show.bs.modal', onJQuery)
      element.addEventListener('show.bs.modal', onNative)
      EventHandler.trigger(element, 'show.bs.modal', { relatedTarget })

      expect(onJQuery).toHaveBeenCalledOnce()
      expect(onJQuery.mock.calls[0][0].relatedTarget).toBe(relatedTarget)
      expect(onNative).toHaveBeenCalledOnce()
      expect(onNative.mock.calls[0][0].relatedTarget).toBe(relatedTarget)
    })

    it('should let a jQuery listener cancel a component', async () => {
      fixtureEl.innerHTML = modalMarkup
      const modalEl = fixtureEl.querySelector<HTMLElement>('.modal')!
      $(modalEl).on('show.bs.modal', (event) => event.preventDefault())
      await new Modal(modalEl).show()

      expect($.events.map((event) => event.type)).toEqual(['show.bs.modal'])
      expect(modalEl.classList.contains('show')).toBe(false)
      expect(document.querySelector('.modal-backdrop')).toBeNull()
    })

    it('should tell jQuery when a native listener prevents the event', () => {
      element.addEventListener('hide.bs.modal', (event) => event.preventDefault())
      const event = EventHandler.trigger(element, 'hide.bs.modal')

      expect(event!.defaultPrevented).toBe(true)
      expect($.events[0].isDefaultPrevented()).toBe(true)
    })

    it('should not bubble natively after stopPropagation()', () => {
      const onElement = vi.fn()
      const onParent = vi.fn()
      element.addEventListener('show.bs.modal', onElement)
      fixtureEl.addEventListener('show.bs.modal', onParent, { once: true })
      $(element).on('show.bs.modal', (event) => event.stopPropagation())
      EventHandler.trigger(element, 'show.bs.modal')
      fixtureEl.removeEventListener('show.bs.modal', onParent)

      expect(onElement).toHaveBeenCalledOnce()
      expect(onParent).not.toHaveBeenCalled()
    })

    it('should not dispatch natively after stopImmediatePropagation()', () => {
      const onNative = vi.fn()
      element.addEventListener('show.bs.modal', onNative)
      $(element).on('show.bs.modal', (event) => event.stopImmediatePropagation())
      EventHandler.trigger(element, 'show.bs.modal')

      expect(onNative).not.toHaveBeenCalled()
    })

    it.each(['data-bs-no-jquery', 'data-tblr-no-jquery'])('should skip jQuery with %s on the body', (attribute) => {
      document.body.setAttribute(attribute, '')
      const onNative = vi.fn()
      element.addEventListener('show.bs.modal', onNative)
      EventHandler.trigger(element, 'show.bs.modal')

      expect($.events).toEqual([])
      expect(onNative).toHaveBeenCalledOnce()
    })

    it('should not send a plain native event through jQuery', () => {
      EventHandler.trigger(element, 'click')

      expect($.events).toEqual([])
    })
  })
})
