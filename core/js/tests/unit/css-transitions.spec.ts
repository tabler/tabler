import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import Collapse from '../../src/bootstrap/collapse'
import Toast from '../../src/bootstrap/toast'
import { clearFixture, getFixture } from '../helpers/fixture'
import css from '../helpers/transitions.scss?inline'

// Collapse and Toast animate from CSS. These specs load the real rules, so they
// check the transition itself: in a browser that can animate to `auto` the size
// moves, in the others the element opens and closes at once.
const animatesSize = CSS.supports('interpolate-size: allow-keywords')

// Firefox knows `allow-discrete` but does not animate `display`: there an element
// leaves the layout at once, with no way out to animate.
const animatesDisplay = (() => {
  const probe = document.createElement('div')
  probe.style.transition = 'display 1s allow-discrete'
  document.body.append(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  const animated = getComputedStyle(probe).display !== 'none'
  probe.remove()

  return animated
})()

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
// The plugin's timer can report the end of a transition a frame before the browser does.
const FRAME = 50
const once = (element: Element, type: string) => new Promise<void>((resolve) => element.addEventListener(type, () => resolve(), { once: true }))
const height = (element: Element) => element.getBoundingClientRect().height
const width = (element: Element) => element.getBoundingClientRect().width

const record = (element: Element, component: string) => {
  const events: string[] = []

  for (const type of ['show', 'shown', 'hide', 'hidden']) {
    element.addEventListener(`${type}.bs.${component}`, () => events.push(type))
  }

  return events
}

describe('CSS transitions', () => {
  let fixtureEl: HTMLElement
  let styleEl: HTMLStyleElement

  beforeAll(() => {
    fixtureEl = getFixture()
    styleEl = document.createElement('style')
    styleEl.textContent = css
    document.head.append(styleEl)
  })

  afterAll(() => {
    styleEl.remove()
  })

  afterEach(() => {
    clearFixture()
  })

  describe('Collapse', () => {
    const mount = (classes = 'collapse') => {
      fixtureEl.innerHTML = `<div style="width: 600px"><div class="${classes}"><div style="width: 300px; height: 200px"></div></div></div>`
      const element = fixtureEl.querySelector<HTMLElement>('.collapse')!

      return { element, collapse: new Collapse(element, { toggle: false }), events: record(element, 'collapse') }
    }

    it('should open and close in order, and never write a size', async () => {
      const { element, collapse, events } = mount()

      expect(getComputedStyle(element).display).toBe('none')

      const shown = collapse.show()
      expect(events).toEqual(['show'])
      expect(element.classList.contains('collapsing')).toBe(true)
      await shown

      expect(events).toEqual(['show', 'shown'])
      expect(element.className).toBe('collapse show')
      expect(getComputedStyle(element).overflow).toBe('visible')
      await wait(FRAME)
      expect(height(element)).toBe(200)

      const hidden = collapse.hide()
      expect(events).toEqual(['show', 'shown', 'hide'])
      expect(element.classList.contains('collapsing')).toBe(true)
      await hidden

      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      expect(element.className).toBe('collapse')
      expect(getComputedStyle(element).display).toBe('none')
      expect(element.hasAttribute('style')).toBe(false)
    })

    it('should animate the height where the browser can, and open at once where it cannot', async () => {
      const { element, collapse, events } = mount()

      void collapse.show()
      await wait(100)

      if (animatesSize) {
        expect(height(element)).toBeGreaterThan(0)
        expect(height(element)).toBeLessThan(200)
        expect(getComputedStyle(element).overflow).toBe('clip')
        expect(events).toEqual(['show'])
      } else {
        expect(height(element)).toBe(200)
        expect(events).toEqual(['show', 'shown'])
      }

      await (events.includes('shown') ? Promise.resolve() : once(element, 'shown.bs.collapse'))
      await wait(FRAME)
      expect(height(element)).toBe(200)

      void collapse.hide()
      await wait(100)

      if (animatesSize) {
        // still laid out while the size moves to 0
        expect(getComputedStyle(element).display).toBe('block')
        expect(height(element)).toBeGreaterThan(0)
        expect(height(element)).toBeLessThan(200)
      } else {
        expect(getComputedStyle(element).display).toBe('none')
        expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      }
    })

    it('should animate the width of a horizontal collapse to its content', async () => {
      const { element, collapse } = mount('collapse collapse-horizontal')

      void collapse.show()
      await wait(100)

      if (animatesSize) {
        expect(width(element)).toBeGreaterThan(0)
        expect(width(element)).toBeLessThan(300)
      }

      expect(height(element)).toBe(200)

      if (element.classList.contains('collapsing')) {
        await once(element, 'shown.bs.collapse')
      }

      // as wide as the content, not as wide as the 600px container
      await wait(FRAME)
      expect(width(element)).toBe(300)
      expect(element.hasAttribute('style')).toBe(false)

      await collapse.hide()
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should ignore a toggle in the middle of a transition and end in the first state', async () => {
      const { element, collapse, events } = mount()

      const shown = collapse.show()
      void collapse.hide()
      void collapse.toggle()
      await shown

      expect(events).toEqual(['show', 'shown'])
      expect(element.className).toBe('collapse show')
      await wait(FRAME)
      expect(height(element)).toBe(200)

      const hidden = collapse.hide()
      void collapse.show()
      await hidden

      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      expect(element.className).toBe('collapse')
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should not keep a closed element on screen when the transition is ended early', async () => {
      const { element, collapse } = mount('collapse collapse-horizontal')

      await collapse.show()
      await wait(FRAME)
      void collapse.hide()
      await wait(50)

      // what the plugin does when its timer fires before the browser's `transitionend`
      element.dispatchEvent(new Event('transitionend'))

      expect(element.className).toBe('collapse collapse-horizontal')
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should open and close without a transition', async () => {
      const { element, collapse, events } = mount()

      // the same as reduced motion, `$enable-transitions: false` or a browser without `interpolate-size`
      element.style.transition = 'none'

      const start = performance.now()
      const shown = collapse.show()

      expect(height(element)).toBe(200)
      // `shown` is still asynchronous, so a listener added after `show()` is called
      expect(events).toEqual(['show'])
      await shown

      expect(performance.now() - start).toBeLessThan(200)
      expect(events).toEqual(['show', 'shown'])
      expect(element.className).toBe('collapse show')
      expect(height(element)).toBe(200)

      const hidden = collapse.hide()
      expect(getComputedStyle(element).display).toBe('none')
      await hidden

      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      expect(element.className).toBe('collapse')
    })
  })

  describe('Toast', () => {
    const mount = (config: Record<string, unknown> = {}) => {
      fixtureEl.innerHTML = '<div class="toast"><div class="toast-body">a simple toast</div></div>'
      const element = fixtureEl.querySelector<HTMLElement>('.toast')!

      return { element, toast: new Toast(element, { autohide: false, ...config }), events: record(element, 'toast') }
    }

    const opacity = (element: Element) => Number(getComputedStyle(element).opacity)

    it('should fade in from the start value and fade out before it leaves the layout', async () => {
      const { element, toast, events } = mount()

      expect(getComputedStyle(element).display).toBe('none')

      const shown = toast.show()
      expect(element.className).toBe('toast fade show')
      expect(getComputedStyle(element).display).toBe('block')
      expect(opacity(element)).toBeLessThan(1)
      expect(events).toEqual(['show'])
      await shown

      expect(events).toEqual(['show', 'shown'])
      await wait(FRAME)
      expect(opacity(element)).toBe(1)
      expect(getComputedStyle(element).translate).toBe('none')

      const hidden = toast.hide()
      expect(toast.isShown()).toBe(false)
      expect(element.className).toBe('toast fade showing')
      // `display` is transitioned too, so the toast is still there to fade
      expect(getComputedStyle(element).display).toBe(animatesDisplay ? 'block' : 'none')
      expect(events).toEqual(['show', 'shown', 'hide'])
      await hidden

      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      expect(element.className).toBe('toast fade hide')
      await wait(50)
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should end shown when show() interrupts the way out', async () => {
      const { element, toast, events } = mount()

      await toast.show()
      await wait(FRAME)
      void toast.hide()
      await wait(60)

      if (animatesDisplay) {
        expect(opacity(element)).toBeGreaterThan(0)
        expect(opacity(element)).toBeLessThan(1)
      }

      await toast.show()
      await wait(250)

      // the interrupted hide never reports `hidden`
      expect(events).toEqual(['show', 'shown', 'hide', 'show', 'shown'])
      expect(element.className).toBe('toast fade show')
      expect(getComputedStyle(element).display).toBe('block')
      expect(opacity(element)).toBe(1)
    })

    it('should end hidden when hide() interrupts the way in', async () => {
      const { element, toast, events } = mount()

      void toast.show()
      await wait(60)
      await toast.hide()
      await wait(250)

      // the interrupted show never reports `shown`
      expect(events).toEqual(['show', 'hide', 'hidden'])
      expect(element.className).toBe('toast fade hide')
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should end in the last state after several quick calls', async () => {
      const { element, toast, events } = mount()

      void toast.show()
      await wait(30)
      void toast.hide()
      await wait(30)
      void toast.show()
      await wait(30)
      await toast.hide()
      await wait(250)

      expect(events).toEqual(['show', 'hide', 'show', 'hide', 'hidden'])
      expect(element.className).toBe('toast fade hide')
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should show and hide at once when animation is false', () => {
      const { element, toast, events } = mount({ animation: false })

      void toast.show()
      expect(events).toEqual(['show', 'shown'])
      expect(element.className).toBe('toast show')
      expect(getComputedStyle(element).display).toBe('block')
      expect(opacity(element)).toBe(1)

      void toast.hide()
      expect(events).toEqual(['show', 'shown', 'hide', 'hidden'])
      expect(element.className).toBe('toast hide')
      expect(getComputedStyle(element).display).toBe('none')
    })

    it('should stack toasts that are shown one after another and hide them on their own', async () => {
      fixtureEl.innerHTML = '<div class="toast-container">' + '<div class="toast"><div class="toast-body">one</div></div>'.repeat(3) + '</div>'
      const elements = [...fixtureEl.querySelectorAll<HTMLElement>('.toast')]
      const toasts = elements.map((element, index) => new Toast(element, { delay: 100 + index * 100 }))

      await Promise.all(toasts.map((toast) => toast.show()))

      const tops = elements.map((element) => element.getBoundingClientRect().top)
      expect(tops[1]).toBeGreaterThan(tops[0])
      expect(tops[2]).toBeGreaterThan(tops[1])

      await Promise.all(elements.map((element) => once(element, 'hidden.bs.toast')))
      await wait(50)

      for (const element of elements) {
        expect(element.className).toBe('toast fade hide')
        expect(getComputedStyle(element).display).toBe('none')
      }
    })
  })
})
