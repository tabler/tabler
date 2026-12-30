import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import Carousel from '../../src/bootstrap/carousel'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import { clearFixture, createEvent, getFixture } from '../helpers/fixture'

// The real IntersectionObserver needs actual CSS (scroll-snap, flex) to tell items
// apart, which these unit tests don't load. Mock it out — same approach as
// scrollspy.spec.ts — and drive arrival manually with `simulateArrival()`.
class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null
  readonly rootMargin: string = ''
  readonly thresholds: ReadonlyArray<number> = []

  constructor(_callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.root = (options?.root as Element | null) ?? null
    this.rootMargin = options?.rootMargin ?? ''
    this.thresholds = Array.isArray(options?.threshold) ? options!.threshold : [options?.threshold ?? 0]
  }

  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
  takeRecords = vi.fn().mockReturnValue([])
}

const simulateArrival = (carousel: Carousel, target: Element): void => {
  carousel._handleIntersection([{ target, intersectionRatio: 1, isIntersecting: true } as unknown as IntersectionObserverEntry])
}

describe('Carousel', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Carousel.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(typeof Carousel.Default).toBe('object')
    })
  })

  describe('DATA_KEY', () => {
    it('should return plugin data key', () => {
      expect(Carousel.DATA_KEY).toBe('bs.carousel')
    })
  })

  describe('constructor', () => {
    it('should accept element as CSS selector or DOM element', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carouselBySelector = new Carousel('#myCarousel')
      expect(carouselBySelector._element).toBe(carouselEl)
      const carouselByElement = new Carousel(carouselEl)
      expect(carouselByElement._element).toBe(carouselEl)
    })

    it('should start cycling if ride=carousel', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-bs-ride="carousel"></div>'

      const carousel = new Carousel('#myCarousel')
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should not start cycling if ride!=carousel', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-bs-ride="true"></div>'

      const carousel = new Carousel('#myCarousel')
      expect(carousel._interval).toBeNull()
    })

    it('should go to next item on right arrow key', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '    <div class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { keyboard: true })
      const item2 = fixtureEl.querySelector('#item2')!

      const keydown = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      carouselEl.dispatchEvent(keydown)
      simulateArrival(carousel, item2)

      expect(fixtureEl.querySelector('.active')).toBe(item2)
      carousel.dispose()
    })

    it('should go to previous item on left arrow key', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div id="item1" class="carousel-item">item 1</div>', '    <div class="carousel-item active">item 2</div>', '    <div class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { keyboard: true })
      const item1 = fixtureEl.querySelector('#item1')!

      const keydown = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })
      carouselEl.dispatchEvent(keydown)
      simulateArrival(carousel, item1)

      expect(fixtureEl.querySelector('.active')).toBe(item1)
      carousel.dispose()
    })

    it('should not prevent keydown for non-arrow keys', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      new Carousel(carouselEl, { keyboard: true })

      const spy = vi.spyOn(Event.prototype, 'preventDefault')
      const keydown = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      carouselEl.dispatchEvent(keydown)

      expect(spy).not.toHaveBeenCalled()
    })

    it('should ignore keyboard in input/textarea', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active"><input type="text"></div>', '    <div class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { keyboard: true })
      const slideSpy = vi.spyOn(carousel, '_slide')

      const input = fixtureEl.querySelector('input')!
      const keydown = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      Object.defineProperty(keydown, 'target', { value: input, configurable: true })
      carouselEl.dispatchEvent(keydown)

      expect(slideSpy).not.toHaveBeenCalled()
    })

    it('should not slide if already sliding', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const triggerSpy = vi.spyOn(EventHandler, 'trigger')

      carousel._isSliding = true

      const keydown = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      carouselEl.dispatchEvent(keydown)

      expect(triggerSpy).not.toHaveBeenCalled()
    })
  })

  describe('next', () => {
    it('should slide to next item', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const item2 = fixtureEl.querySelector('#item2')!

      carousel.next()
      simulateArrival(carousel, item2)

      expect(item2.classList.contains('active')).toBe(true)
      carousel.dispose()
    })
  })

  describe('prev', () => {
    it('should stay at start when wrap is false', () => {
      return new Promise<void>((resolve, reject) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"></div>', '    <div id="two" class="carousel-item"></div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl, { wrap: false })

        carouselEl.addEventListener('slid.bs.carousel', () => {
          reject(new Error('should not slide'))
        })

        carousel.prev()

        setTimeout(() => {
          expect(fixtureEl.querySelector('#one')!.classList.contains('active')).toBe(true)
          resolve()
        }, 50)
      })
    })
  })

  describe('pause', () => {
    it('should clear interval', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel.cycle()
      expect(carousel._interval).not.toBeNull()

      carousel.pause()
      expect(carousel._interval).toBeNull()
    })
  })

  describe('cycle', () => {
    it('should create an interval', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel.cycle()
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })
  })

  describe('to', () => {
    it('should go to specific index', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '    <div id="item3" class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const item3 = fixtureEl.querySelector('#item3')!

      carousel.to(2)
      simulateArrival(carousel, item3)

      expect(item3.classList.contains('active')).toBe(true)
      carousel.dispose()
    })

    it('should ignore invalid index', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const spy = vi.spyOn(EventHandler, 'trigger')

      carousel.to(-1)
      carousel.to(10)

      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('dispose', () => {
    it('should dispose carousel', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      expect(Carousel.getInstance(carouselEl)).not.toBeNull()

      carousel.dispose()

      expect(Carousel.getInstance(carouselEl)).toBeNull()
    })

    it('should stop cycling on dispose', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-bs-ride="carousel"></div>'

      const carousel = new Carousel(fixtureEl.querySelector('#myCarousel')!)
      const interval = carousel._interval
      const spy = vi.spyOn(window, 'clearInterval')

      carousel.dispose()

      expect(interval).not.toBeNull()
      expect(spy).toHaveBeenCalledWith(interval)
      spy.mockRestore()
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Carousel.getInstance(fixtureEl)).toBeNull()
    })

    it('should return carousel instance', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      expect(Carousel.getInstance(carouselEl)).toBe(carousel)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return carousel instance', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      expect(Carousel.getOrCreateInstance(carouselEl)).toBe(carousel)
    })

    it('should return new instance', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carouselEl = fixtureEl.querySelector('#myCarousel')!

      expect(Carousel.getInstance(carouselEl)).toBeNull()
      expect(Carousel.getOrCreateInstance(carouselEl)).toBeInstanceOf(Carousel)
    })
  })

  describe('_updateInterval', () => {
    it('should use data-bs-interval from active element', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active" data-bs-interval="2000">item 1</div>', '    <div class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel._updateInterval()
      expect(carousel._config.interval).toBe(2000)
    })

    it('should use data-tblr-interval from active element', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active" data-tblr-interval="3000">item 1</div>', '    <div class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel._updateInterval()
      expect(carousel._config.interval).toBe(3000)
    })

    it('should fall back to defaultInterval if no data-interval', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel._updateInterval()
      expect(carousel._config.interval).toBe(carousel._config.defaultInterval)
    })
  })

  describe('_setActiveIndicatorElement', () => {
    it('should update indicator with data-bs-slide-to', () => {
      fixtureEl.innerHTML = [
        '<div id="myCarousel" class="carousel slide">',
        '  <div class="carousel-indicators">',
        '    <button class="active" data-bs-slide-to="0" aria-current="true"></button>',
        '    <button data-bs-slide-to="1"></button>',
        '  </div>',
        '  <div class="carousel-inner">',
        '    <div class="carousel-item active">item 1</div>',
        '    <div class="carousel-item">item 2</div>',
        '  </div>',
        '</div>',
      ].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel._setActiveIndicatorElement(1)

      const indicators = fixtureEl.querySelectorAll('[data-bs-slide-to]')
      expect(indicators[0].classList.contains('active')).toBe(false)
      expect(indicators[1].classList.contains('active')).toBe(true)
      expect(indicators[1].getAttribute('aria-current')).toBe('true')
    })

    it('should update indicator with data-tblr-slide-to', () => {
      fixtureEl.innerHTML = [
        '<div id="myCarousel" class="carousel slide">',
        '  <div class="carousel-indicators">',
        '    <button class="active" data-tblr-slide-to="0" aria-current="true"></button>',
        '    <button data-tblr-slide-to="1"></button>',
        '  </div>',
        '  <div class="carousel-inner">',
        '    <div class="carousel-item active">item 1</div>',
        '    <div class="carousel-item">item 2</div>',
        '  </div>',
        '</div>',
      ].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      carousel._setActiveIndicatorElement(1)

      const indicators = fixtureEl.querySelectorAll('[data-tblr-slide-to]')
      expect(indicators[0].classList.contains('active')).toBe(false)
      expect(indicators[1].classList.contains('active')).toBe(true)
    })

    it('should skip if no indicators element', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      expect(() => carousel._setActiveIndicatorElement(0)).not.toThrow()
    })
  })

  describe('_maybeEnableCycle', () => {
    it('should not cycle if ride is false', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carousel = new Carousel('#myCarousel', { ride: false })
      carousel._maybeEnableCycle()

      expect(carousel._interval).toBeNull()
    })

    it('should defer cycle if sliding', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide"></div>'

      const carousel = new Carousel('#myCarousel', { ride: true })
      carousel._isSliding = true

      const spy = vi.spyOn(EventHandler, 'one')
      carousel._maybeEnableCycle()

      expect(spy).toHaveBeenCalled()
    })
  })

  describe('wrap', () => {
    it('should wrap from end to start', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { wrap: true })
      const items = [...fixtureEl.querySelectorAll('.carousel-item')]

      let index = 0
      for (let i = 0; i < 3; i++) {
        carousel.next()
        index = (index + 1) % items.length
        simulateArrival(carousel, items[index])
      }

      expect(carouselEl.querySelector('.carousel-item.active')!.id).toBe('one')
      carousel.dispose()
    })
  })

  describe('data-api', () => {
    it('should auto-init via data-bs-ride="carousel"', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-bs-ride="carousel"></div>'

      window.dispatchEvent(createEvent('load'))

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const instance = Carousel.getInstance(carouselEl)
      expect(instance).not.toBeNull()
      instance!.dispose()
    })
  })

  describe('data-tblr', () => {
    it('should auto-init via data-tblr-ride="carousel"', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-tblr-ride="carousel"></div>'

      window.dispatchEvent(createEvent('load'))

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const instance = Carousel.getInstance(carouselEl)
      expect(instance).not.toBeNull()
      instance!.dispose()
    })

    it('should start cycling via data-tblr-ride', () => {
      fixtureEl.innerHTML = '<div id="myCarousel" class="carousel slide" data-tblr-ride="carousel"></div>'

      const carousel = new Carousel('#myCarousel')
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should navigate via data-tblr-slide="next"', () => {
      fixtureEl.innerHTML = [
        '<div id="myCarousel" class="carousel slide">',
        '  <div class="carousel-inner">',
        '    <div class="carousel-item active">item 1</div>',
        '    <div id="item2" class="carousel-item">item 2</div>',
        '  </div>',
        '  <button data-tblr-slide="next" data-bs-target="#myCarousel">Next</button>',
        '</div>',
      ].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const nextBtn = fixtureEl.querySelector('[data-tblr-slide="next"]') as HTMLElement
      const item2 = fixtureEl.querySelector('#item2')!

      nextBtn.click()
      simulateArrival(Carousel.getInstance(carouselEl) as Carousel, item2)

      expect(item2.classList.contains('active')).toBe(true)
    })

    it('should navigate via data-tblr-slide="prev"', () => {
      fixtureEl.innerHTML = [
        '<div id="myCarousel" class="carousel slide">',
        '  <div class="carousel-inner">',
        '    <div id="item1" class="carousel-item">item 1</div>',
        '    <div class="carousel-item active">item 2</div>',
        '  </div>',
        '  <button data-tblr-slide="prev" data-bs-target="#myCarousel">Prev</button>',
        '</div>',
      ].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const prevBtn = fixtureEl.querySelector('[data-tblr-slide="prev"]') as HTMLElement
      const item1 = fixtureEl.querySelector('#item1')!

      prevBtn.click()
      simulateArrival(Carousel.getInstance(carouselEl) as Carousel, item1)

      expect(item1.classList.contains('active')).toBe(true)
    })

    it('should handle data-tblr-slide-to in indicators', () => {
      fixtureEl.innerHTML = [
        '<div id="myCarousel" class="carousel slide">',
        '  <div class="carousel-indicators">',
        '    <button class="active" data-tblr-slide-to="0" data-bs-target="#myCarousel" aria-current="true"></button>',
        '    <button data-tblr-slide-to="1" data-bs-target="#myCarousel"></button>',
        '  </div>',
        '  <div class="carousel-inner">',
        '    <div class="carousel-item active">item 1</div>',
        '    <div id="item2" class="carousel-item">item 2</div>',
        '  </div>',
        '</div>',
      ].join('')

      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const trigger = fixtureEl.querySelectorAll('[data-tblr-slide-to]')[1] as HTMLElement
      const item2 = fixtureEl.querySelector('#item2')!

      trigger.click()
      simulateArrival(Carousel.getInstance(carouselEl) as Carousel, item2)

      expect(item2.classList.contains('active')).toBe(true)
    })
  })

  describe('cycling', () => {
    const carouselHTML = (classes = 'carousel') =>
      [`<div id="myCarousel" class="${classes}">`, '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"><img alt=""></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should go to the next item on every interval', () => {
      vi.useFakeTimers()
      fixtureEl.innerHTML = carouselHTML()
      const carousel = new Carousel('#myCarousel', { interval: 100 })
      const spy = vi.spyOn(carousel, 'nextWhenVisible')

      carousel.cycle()
      vi.advanceTimersByTime(250)

      expect(spy).toHaveBeenCalledTimes(2)
      carousel.dispose()
    })

    it('should keep cycling after a slide', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carousel = new Carousel('#myCarousel')

      carousel.cycle()
      carousel.next()

      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should go to the next item only when the carousel is visible', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector<HTMLElement>('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const spy = vi.spyOn(carousel, 'next')

      carouselEl.style.display = 'none'
      carousel.nextWhenVisible()
      expect(spy).not.toHaveBeenCalled()

      carouselEl.style.display = ''
      carousel.nextWhenVisible()
      expect(spy).toHaveBeenCalledTimes(1)
    })

    it('should pause on mouseenter and cycle again on mouseleave', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { ride: true })

      carousel.cycle()
      carouselEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(carousel._interval).toBeNull()

      carouselEl.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should not pause on mouseenter when pause is false', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { pause: false })

      carousel.cycle()
      carouselEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should start cycling once the running slide ends', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { ride: true })

      carousel._isSliding = true
      carousel._maybeEnableCycle()
      expect(carousel._interval).toBeNull()

      EventHandler.trigger(carouselEl, 'slid.bs.carousel')
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })
  })

  describe('to while sliding', () => {
    it('should go to the index once the running slide ends', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel">', '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)

      const slide = vi.spyOn(carousel, '_slide')

      carousel._isSliding = true
      carousel.to(2)
      expect(slide).not.toHaveBeenCalled()

      carousel._isSliding = false
      EventHandler.trigger(carouselEl, 'slid.bs.carousel')
      expect(slide).toHaveBeenCalledWith('next', fixtureEl.querySelector('#three'))
      carousel.dispose()
    })

    it('should not slide to the item that is already active', () => {
      fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel">', '  <div class="carousel-inner">', '    <div class="carousel-item active"></div>', '    <div class="carousel-item"></div>', '  </div>', '</div>'].join('')
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const slide = vi.fn()
      carouselEl.addEventListener('slide.bs.carousel', slide)

      carousel.to(0)

      expect(slide).not.toHaveBeenCalled()
    })
  })

  describe('autoplay and ends', () => {
    const markup = (attributes = '', button = '') => ['<div id="myCarousel" class="carousel" ' + attributes + '>', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div class="carousel-item">item 2</div>', '  </div>', button, '</div>'].join('')
    const button = '<button type="button" class="carousel-control-play-pause" aria-label="Pause"></button>'

    it('should cycle with autoplay', () => {
      fixtureEl.innerHTML = markup('data-bs-autoplay="true"')

      const carousel = new Carousel('#myCarousel')

      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should map ends to wrap', () => {
      fixtureEl.innerHTML = markup('data-bs-ends="stop"')

      const carousel = new Carousel('#myCarousel')
      carousel.prev()

      expect(carousel._config.wrap).toBeFalsy()
      expect(fixtureEl.querySelector('.active')!.textContent).toBe('item 1')
    })

    it('should let ends override wrap', () => {
      fixtureEl.innerHTML = markup()

      const carousel = new Carousel('#myCarousel', { wrap: false, ends: 'wrap' })

      expect(carousel._config.wrap).toBeTruthy()
    })

    it('should reject an unknown ends value', () => {
      fixtureEl.innerHTML = markup()

      expect(() => new Carousel('#myCarousel', { ends: 'bounce' })).toThrow(TypeError)
    })

    it('should keep a carousel paused by the button after mouseleave and slide controls', () => {
      fixtureEl.innerHTML = markup('data-bs-ride="carousel"', button)

      const carousel = new Carousel('#myCarousel')
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!
      buttonEl.click()
      carousel._maybeEnableCycle()

      expect(carousel._interval).toBeNull()
      expect(buttonEl.classList.contains('paused')).toBeTruthy()
      expect(buttonEl.getAttribute('aria-label')).toBe('Play')

      buttonEl.click()

      expect(carousel._interval).not.toBeNull()
      expect(buttonEl.classList.contains('paused')).toBeFalsy()
      expect(buttonEl.getAttribute('aria-label')).toBe('Pause')
      carousel.dispose()
    })

    it('should keep playing after hover when started by the button', () => {
      fixtureEl.innerHTML = markup('', button)

      const carousel = new Carousel('#myCarousel')
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!

      expect(buttonEl.classList.contains('paused')).toBeTruthy()

      buttonEl.click()
      carousel.pause()
      carousel._maybeEnableCycle()

      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should use custom button labels and an external target', () => {
      fixtureEl.innerHTML = markup() + '<button type="button" class="carousel-control-play-pause" data-bs-target="#myCarousel" data-bs-play-label="Start" data-bs-pause-label="Stop"></button>'

      const carousel = new Carousel('#myCarousel')
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!

      expect(buttonEl.getAttribute('aria-label')).toBe('Start')
      buttonEl.click()
      expect(buttonEl.getAttribute('aria-label')).toBe('Stop')
      carousel.dispose()
    })

    it('should show Play after pause() and resume with one press', () => {
      fixtureEl.innerHTML = markup('data-bs-ride="carousel"', button)

      const carousel = new Carousel('#myCarousel')
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!
      carousel.pause()

      expect(carousel._interval).toBeNull()
      expect(buttonEl.classList.contains('paused')).toBeTruthy()
      expect(buttonEl.getAttribute('aria-label')).toBe('Play')

      buttonEl.click()

      expect(carousel._interval).not.toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Pause')
      carousel.dispose()
    })

    it('should keep the button on Pause while hovering and sliding', () => {
      fixtureEl.innerHTML = markup('data-bs-ride="carousel"', button)

      const carouselEl = fixtureEl.querySelector<HTMLElement>('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!

      carouselEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      carousel.next()

      expect(carousel._interval).toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Pause')

      simulateArrival(carousel, fixtureEl.querySelectorAll('.carousel-item')[1])
      carouselEl.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))

      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should stop autoplay on the last slide when ends is stop', () => {
      fixtureEl.innerHTML = markup('data-bs-autoplay="true" data-bs-ends="stop"', button)

      const carouselEl = fixtureEl.querySelector<HTMLElement>('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const buttonEl = fixtureEl.querySelector<HTMLButtonElement>('button')!
      carousel.nextWhenVisible()
      simulateArrival(carousel, fixtureEl.querySelectorAll('.carousel-item')[1])

      expect(fixtureEl.querySelector('.active')!.textContent).toBe('item 2')
      expect(carousel._interval).toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Play')

      carouselEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      carouselEl.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))

      expect(carousel._interval).toBeNull()

      carousel.prev()
      simulateArrival(carousel, fixtureEl.querySelectorAll('.carousel-item')[0])
      carousel._maybeEnableCycle()

      expect(carousel._interval).not.toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Pause')
      carousel.dispose()
    })

    it('should stop when a started cycle ticks on the last slide', () => {
      fixtureEl.innerHTML = markup('data-bs-ends="stop"', button)

      const carousel = new Carousel('#myCarousel')
      carousel.to(1)
      simulateArrival(carousel, fixtureEl.querySelectorAll('.carousel-item')[1])
      carousel.cycle()
      carousel.nextWhenVisible()

      expect(carousel._interval).toBeNull()
      expect(fixtureEl.querySelector('.active')!.textContent).toBe('item 2')
    })

    it('should leave the buttons of other carousels alone', () => {
      fixtureEl.innerHTML = markup('data-bs-ride="carousel"') + '<div id="other" class="carousel"><button type="button" class="carousel-control-play-pause" aria-label="Pause"></button></div>' + '<button id="outside" type="button" class="carousel-control-play-pause" data-bs-target="#other" aria-label="Pause"></button>'

      const carousel = new Carousel('#myCarousel')
      carousel.pause()

      for (const buttonEl of fixtureEl.querySelectorAll('button')) {
        expect(buttonEl.getAttribute('aria-label')).toBe('Pause')
      }

      carousel.dispose()
    })

    it('should look up the buttons only when the state changes', () => {
      fixtureEl.innerHTML = markup('data-bs-ride="carousel"', button)

      const carousel = new Carousel('#myCarousel')
      const spy = vi.spyOn(carousel, '_getPlayPauseButtons')
      carousel.cycle()
      carousel._maybeEnableCycle()

      expect(spy).not.toHaveBeenCalled()

      carousel.pause()

      expect(spy).toHaveBeenCalledTimes(1)
      carousel.dispose()
    })
  })

  describe('edge cases', () => {
    const slides = (attributes = '', indicators = ''): string => `
      <div class="carousel" ${attributes}>
        ${indicators}
        <div class="carousel-inner">
          <div class="carousel-item active">1</div>
          <div class="carousel-item">2</div>
          <div class="carousel-item">3</div>
        </div>
      </div>`
    const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))
    const carouselEl = (): HTMLElement => fixtureEl.querySelector('.carousel')!

    it('should not cycle with interval="false"', async () => {
      fixtureEl.innerHTML = slides('data-bs-ride="carousel" data-bs-interval="false"')
      const carousel = new Carousel(carouselEl())
      const spy = vi.spyOn(carousel, 'nextWhenVisible')

      await wait(60)
      expect(carousel._interval).toBeNull()
      expect(spy).not.toHaveBeenCalled()

      carousel.next()
      simulateArrival(carousel, carouselEl().querySelectorAll('.carousel-item')[1])
      expect(carouselEl().querySelector('.active')!.textContent).toBe('2')
      carousel.dispose()
    })

    it('should still use the interval of a single slide', () => {
      fixtureEl.innerHTML = slides('data-bs-interval="false"').replace('carousel-item active"', 'carousel-item active" data-bs-interval="4000"')
      const carousel = new Carousel(carouselEl())

      carousel.cycle()

      expect(carousel._interval).not.toBeNull()
      expect(carousel._config.interval).toBe(4000)
      carousel.dispose()
    })

    it('should slide when no indicator is active', () => {
      fixtureEl.innerHTML = slides('', '<div class="carousel-indicators"><button data-bs-slide-to="0"></button><button data-bs-slide-to="1"></button></div>')
      const carousel = new Carousel(carouselEl())

      carousel.next()
      simulateArrival(carousel, carouselEl().querySelectorAll('.carousel-item')[1])

      expect(carouselEl().querySelector('.carousel-item.active')!.textContent).toBe('2')
      expect(carouselEl().querySelector('[data-bs-slide-to="1"]')!.getAttribute('aria-current')).toBe('true')
      carousel.dispose()
    })
  })

  // The suites below run on a real layout and the real IntersectionObserver: the
  // rules are those of `scss/bootstrap/_carousel.scss` that the engine depends on.
  describe('with a layout', () => {
    const css = `
      .carousel { --tblr-carousel-items: 1; --tblr-carousel-items-gap: 0px; --tblr-carousel-items-peek: 0px; position: relative; width: 300px; }
      .carousel-inner { box-sizing: border-box; display: flex; gap: var(--tblr-carousel-items-gap); width: 100%; padding-inline: var(--tblr-carousel-items-peek); overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scroll-padding-inline: var(--tblr-carousel-items-peek); scrollbar-width: none; }
      .carousel-item { flex: 0 0 calc((100% - (var(--tblr-carousel-items) - 1) * var(--tblr-carousel-items-gap)) / var(--tblr-carousel-items)); min-width: 0; height: 50px; scroll-snap-align: start; scroll-snap-stop: always; }
      .carousel-center .carousel-item { scroll-snap-align: center; }
      .carousel-auto .carousel-item { flex-basis: auto; }
    `

    type SlideEvent = Event & { from: number; to: number; direction: string; relatedTarget: HTMLElement }

    const mount = ({ count = 3, attributes = '', classes = '', extra = '', itemAttributes = '' } = {}): HTMLElement => {
      const items = Array.from({ length: count }, (_, index) => `<div class="carousel-item${index === 0 ? ' active' : ''}" id="slide-${index}" ${itemAttributes}><a href="#">${index}</a></div>`).join('')

      fixtureEl.innerHTML = `<style>${css}</style><div id="myCarousel" class="carousel ${classes}" ${attributes}><div class="carousel-inner">${items}</div>${extra}</div>`

      return fixtureEl.querySelector<HTMLElement>('#myCarousel')!
    }

    const indicators = (count: number): string => `<div class="carousel-indicators">${Array.from({ length: count }, (_, index) => `<button type="button" data-bs-target="#myCarousel" data-bs-slide-to="${index}"${index === 0 ? ' class="active" aria-current="true"' : ''}></button>`).join('')}</div>`

    const nextSlid = (element: HTMLElement): Promise<SlideEvent> => new Promise((resolve) => element.addEventListener('slid.bs.carousel', (event) => resolve(event as SlideEvent), { once: true }))

    // the observer reports after the next rendering
    const settle = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 20))))

    const viewportOf = (element: HTMLElement): HTMLElement => element.querySelector<HTMLElement>('.carousel-inner')!
    const activeIndex = (element: HTMLElement): number => [...element.querySelectorAll('.carousel-item')].indexOf(element.querySelector('.carousel-item.active')!)
    const three = 'style="--tblr-carousel-items: 3"'

    beforeEach(() => {
      vi.unstubAllGlobals()
    })

    describe('several slides in view', () => {
      it('should size the slides by the items, gap and peek tokens', () => {
        const element = mount({ count: 7, attributes: 'style="--tblr-carousel-items: 3; --tblr-carousel-items-gap: 12px"' })

        expect(element.querySelector<HTMLElement>('.carousel-item')!.offsetWidth).toBe(92)

        element.style.setProperty('--tblr-carousel-items-peek', '18px')

        expect(element.querySelector<HTMLElement>('.carousel-item')!.offsetWidth).toBe(80)
      })

      it('should step by one slide', async () => {
        const element = mount({ count: 7, attributes: three })
        const carousel = new Carousel(element)
        await settle()

        const slid = nextSlid(element)
        carousel.next()
        const event = await slid

        expect(event.from).toBe(0)
        expect(event.to).toBe(1)
        expect(activeIndex(element)).toBe(1)
        expect(viewportOf(element).scrollLeft).toBe(100)
        carousel.dispose()
      })

      it('should take the first slide of the last view for a slide that cannot reach the start', async () => {
        const element = mount({ count: 7, attributes: three })
        const carousel = new Carousel(element)
        const slide = vi.fn()
        element.addEventListener('slide.bs.carousel', slide)
        await settle()

        const slid = nextSlid(element)
        carousel.to(6)
        const event = await slid

        expect(event.to).toBe(4)
        expect(activeIndex(element)).toBe(4)
        expect(viewportOf(element).scrollLeft).toBe(400)

        // the view is at its end: slides 5 and 6 are the same place
        carousel.to(5)
        expect(slide).toHaveBeenCalledTimes(1)
        carousel.dispose()
      })

      it('should wrap from the last view to the first slide and back', async () => {
        const element = mount({ count: 7, attributes: three })
        const carousel = new Carousel(element)
        await settle()

        let slid = nextSlid(element)
        carousel.prev()
        expect((await slid).to).toBe(4)
        await settle()

        slid = nextSlid(element)
        carousel.next()
        const event = await slid

        expect(event.from).toBe(4)
        expect(event.to).toBe(0)
        expect(viewportOf(element).scrollLeft).toBe(0)
        carousel.dispose()
      })

      it('should stop at the last view when ends is stop', async () => {
        const element = mount({ count: 7, attributes: `${three} data-bs-ends="stop"` })
        const carousel = new Carousel(element)
        await settle()

        const slid = nextSlid(element)
        carousel.to(4)
        await slid
        await settle()

        const slide = vi.fn()
        element.addEventListener('slide.bs.carousel', slide)
        carousel.next()

        expect(slide).not.toHaveBeenCalled()
        expect(carousel._isAtEnd()).toBe(true)
        carousel.dispose()
      })

      it('should disable the control that has nowhere to go when ends is stop', async () => {
        const controls = '<button type="button" id="prev" data-bs-target="#myCarousel" data-bs-slide="prev"></button><a id="next" href="#myCarousel" role="button" data-bs-slide="next"></a>'
        const element = mount({ count: 7, attributes: `${three} data-bs-ends="stop"`, extra: controls })
        const prev = fixtureEl.querySelector<HTMLButtonElement>('#prev')!
        const next = fixtureEl.querySelector<HTMLElement>('#next')!
        const carousel = new Carousel(element)
        await settle()

        expect(prev.disabled).toBe(true)
        expect(next.getAttribute('aria-disabled')).toBeNull()

        let slid = nextSlid(element)
        carousel.next()
        await slid
        await settle()

        expect(prev.disabled).toBe(false)
        expect(next.classList.contains('disabled')).toBe(false)

        prev.focus()
        slid = nextSlid(element)
        carousel.to(0)
        await slid
        await settle()

        expect(prev.disabled).toBe(true)
        expect(document.activeElement).toBe(next)

        slid = nextSlid(element)
        carousel.to(4)
        await slid
        await settle()

        expect(prev.disabled).toBe(false)
        expect(next.getAttribute('aria-disabled')).toBe('true')
        expect(next.classList.contains('disabled')).toBe(true)

        carousel.dispose()

        expect(prev.disabled).toBe(false)
        expect(next.getAttribute('aria-disabled')).toBeNull()
        expect(next.classList.contains('disabled')).toBe(false)
      })

      it('should leave the controls alone when ends is not stop', async () => {
        const controls = '<button type="button" id="prev" data-bs-target="#myCarousel" data-bs-slide="prev"></button>'
        const element = mount({ count: 7, attributes: three, extra: controls })
        const carousel = new Carousel(element)
        await settle()

        expect(fixtureEl.querySelector<HTMLButtonElement>('#prev')!.disabled).toBe(false)
        carousel.dispose()
      })

      it('should stop autoplay on the last view when ends is stop', async () => {
        const element = mount({ count: 4, attributes: `${three} data-bs-ends="stop"` })
        const carousel = new Carousel(element)
        await settle()

        carousel.cycle()
        const slid = nextSlid(element)
        carousel.nextWhenVisible()

        expect(carousel._interval).toBeNull()
        expect((await slid).to).toBe(1)
        carousel.dispose()
      })

      it('should mark the indicator of the first slide in view', async () => {
        const element = mount({ count: 7, attributes: three, extra: indicators(7) })
        const carousel = new Carousel(element)
        const buttons = element.querySelectorAll<HTMLElement>('[data-bs-slide-to]')
        await settle()

        let slid = nextSlid(element)
        carousel.next()
        await slid

        expect(buttons[1].classList.contains('active')).toBe(true)
        expect(buttons[1].getAttribute('aria-current')).toBe('true')
        expect(element.querySelectorAll('.carousel-indicators .active')).toHaveLength(1)
        await settle()

        slid = nextSlid(element)
        buttons[6].click()
        await slid

        expect(buttons[4].classList.contains('active')).toBe(true)
        expect(buttons[6].classList.contains('active')).toBe(false)
        carousel.dispose()
      })

      it('should step with the arrow keys', async () => {
        const element = mount({ count: 7, attributes: three })
        const carousel = new Carousel(element)
        await settle()

        let slid = nextSlid(element)
        element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
        expect((await slid).to).toBe(1)
        await settle()

        slid = nextSlid(element)
        element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
        expect((await slid).to).toBe(0)
        carousel.dispose()
      })

      it('should follow a scroll made by hand', async () => {
        const element = mount({ count: 7, attributes: three })
        const carousel = new Carousel(element)
        await settle()

        const slid = nextSlid(element)
        viewportOf(element).scrollTo({ left: 200, behavior: 'instant' })
        const event = await slid

        expect(event.from).toBe(0)
        expect(event.to).toBe(2)
        expect(activeIndex(element)).toBe(2)
        carousel.dispose()
      })

      it('should turn the drag off with touch set to false', () => {
        const carousel = new Carousel(mount({ attributes: 'data-bs-touch="false"' }))

        expect(viewportOf(carousel._element).style.touchAction).toBe('none')
        carousel.dispose()
      })

      it('should rest a slide after the peek', async () => {
        const element = mount({ count: 4, attributes: 'style="--tblr-carousel-items-peek: 30px"' })
        const carousel = new Carousel(element)
        await settle()

        const slid = nextSlid(element)
        carousel.next()
        await slid

        const slide = element.querySelectorAll('.carousel-item')[1].getBoundingClientRect()

        expect(slide.width).toBe(240)
        expect(Math.round(slide.left - viewportOf(element).getBoundingClientRect().left)).toBe(30)
        carousel.dispose()
      })

      it('should rest a slide in the middle with carousel-center', async () => {
        const element = mount({ count: 4, classes: 'carousel-center carousel-auto', itemAttributes: 'style="width: 100px"' })
        const carousel = new Carousel(element)
        await settle()

        const slid = nextSlid(element)
        carousel.to(2)
        await slid

        const slide = element.querySelectorAll('.carousel-item')[2].getBoundingClientRect()
        const viewport = viewportOf(element).getBoundingClientRect()

        expect(Math.round(slide.left + slide.width / 2)).toBe(Math.round(viewport.left + viewport.width / 2))
        carousel.dispose()
      })

      it('should step in RTL', async () => {
        document.documentElement.dir = 'rtl'

        try {
          const element = mount({ count: 7, attributes: three })
          const carousel = new Carousel(element)
          await settle()

          const slid = nextSlid(element)
          carousel.next()
          const event = await slid

          expect(event.to).toBe(1)
          expect(event.direction).toBe('right')
          expect(viewportOf(element).scrollLeft).toBe(-100)
          carousel.dispose()
        } finally {
          document.documentElement.removeAttribute('dir')
        }
      })
    })

    describe('slides out of view', () => {
      it('should take no focus until they come into view', async () => {
        const element = mount()
        const carousel = new Carousel(element)
        const items = element.querySelectorAll<HTMLElement>('.carousel-item')
        await settle()

        expect([...items].map((item) => item.inert)).toEqual([false, true, true])

        const slid = nextSlid(element)
        carousel.next()
        await slid
        await settle()

        expect([...items].map((item) => item.inert)).toEqual([true, false, true])

        carousel.dispose()

        expect([...items].map((item) => item.inert)).toEqual([false, false, false])
      })

      it('should keep a slide that holds the focus', async () => {
        const element = mount()
        const carousel = new Carousel(element)
        const items = element.querySelectorAll<HTMLElement>('.carousel-item')
        await settle()

        items[0].querySelector('a')!.focus({ preventScroll: true })
        const slid = nextSlid(element)
        carousel.next()
        await slid
        await settle()

        expect(items[0].inert).toBe(false)
        carousel.dispose()
      })

      it('should leave the peeking slides alone', async () => {
        const element = mount({ count: 4, attributes: 'style="--tblr-carousel-items-peek: 30px"' })
        const carousel = new Carousel(element)
        const items = element.querySelectorAll<HTMLElement>('.carousel-item')
        await settle()

        expect([...items].map((item) => item.inert)).toEqual([false, false, true, true])
        carousel.dispose()
      })
    })

    describe('loop', () => {
      it('should accept ends="loop" and go past the ends', () => {
        const carousel = new Carousel(mount({ attributes: 'data-bs-ends="loop"' }))

        expect(carousel._config.ends).toBe('loop')
        expect(carousel._config.wrap).toBe(true)
        carousel.dispose()
      })

      it('should go on from the last slide into the first', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const viewport = viewportOf(element)
        await settle()

        let slid = nextSlid(element)
        carousel.to(2)
        await slid
        await settle()

        slid = nextSlid(element)
        carousel.next()

        const clone = viewport.querySelector<HTMLElement>('.carousel-item-clone')!

        expect(clone).toBe(viewport.lastElementChild)
        expect(clone.id).toBe('')
        expect(clone.classList.contains('active')).toBe(false)
        expect(clone.getAttribute('aria-hidden')).toBe('true')
        expect(clone.inert).toBe(true)
        expect(carousel._getItems()).toHaveLength(3)

        const event = await slid

        expect(event.from).toBe(2)
        expect(event.to).toBe(0)
        expect(event.direction).toBe('left')
        expect(event.relatedTarget).toBe(element.querySelector('#slide-0'))
        expect(viewport.querySelector('.carousel-item-clone')).toBeNull()
        expect(viewport.scrollLeft).toBe(0)
        expect(viewport.style.scrollSnapType).toBe('')
        expect(activeIndex(element)).toBe(0)
        carousel.dispose()
      })

      it('should go on from the first slide into the last', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const viewport = viewportOf(element)
        await settle()

        const slid = nextSlid(element)
        carousel.prev()

        expect(viewport.firstElementChild!.classList.contains('carousel-item-clone')).toBe(true)
        // the first slide stays where it was
        expect(viewport.scrollLeft).toBe(300)

        const event = await slid

        expect(event.from).toBe(0)
        expect(event.to).toBe(2)
        expect(event.direction).toBe('right')
        expect(viewport.querySelector('.carousel-item-clone')).toBeNull()
        expect(viewport.scrollLeft).toBe(600)
        expect(activeIndex(element)).toBe(2)
        carousel.dispose()
      })

      it('should not slide again while a loop runs', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const slide = vi.fn()
        element.addEventListener('slide.bs.carousel', slide)
        await settle()

        const slid = nextSlid(element)
        carousel.prev()
        carousel.prev()
        carousel.next()

        expect(slide).toHaveBeenCalledTimes(1)
        expect(viewportOf(element).querySelectorAll('.carousel-item-clone')).toHaveLength(1)
        await slid
        carousel.dispose()
      })

      it('should scroll, not loop, between two slides that are not the ends', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const loop = vi.spyOn(carousel, '_loopTo')
        await settle()

        let slid = nextSlid(element)
        carousel.next()
        await slid
        await settle()

        slid = nextSlid(element)
        carousel.to(0)
        await slid

        expect(loop).not.toHaveBeenCalled()
        carousel.dispose()
      })

      it('should wrap with several slides in view', async () => {
        const element = mount({ count: 7, attributes: `${three} data-bs-ends="loop"` })
        const carousel = new Carousel(element)
        const loop = vi.spyOn(carousel, '_loopTo')
        await settle()

        const slid = nextSlid(element)
        carousel.prev()

        expect((await slid).to).toBe(4)
        expect(loop).not.toHaveBeenCalled()
        carousel.dispose()
      })

      it('should wrap at once for users who prefer reduced motion', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const loop = vi.spyOn(carousel, '_loopTo')
        const slid = vi.fn()
        element.addEventListener('slid.bs.carousel', slid)
        await settle()

        vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: query.includes('reduce'), media: query }) as MediaQueryList)
        carousel.prev()

        expect(loop).not.toHaveBeenCalled()
        expect(slid).toHaveBeenCalledTimes(1)
        expect(viewportOf(element).scrollLeft).toBe(600)
        expect(activeIndex(element)).toBe(2)
        carousel.dispose()
      })

      it('should drop the clone and snap again on dispose', async () => {
        const element = mount({ attributes: 'data-bs-ends="loop"' })
        const carousel = new Carousel(element)
        const viewport = viewportOf(element)
        await settle()

        carousel.prev()
        carousel.dispose()

        expect(viewport.querySelector('.carousel-item-clone')).toBeNull()
        expect(viewport.style.scrollSnapType).toBe('')
      })

      it('should loop on autoplay', async () => {
        const element = mount({ count: 2, attributes: 'data-bs-ends="loop" data-bs-autoplay="true" data-bs-interval="40"' })
        const carousel = new Carousel(element)
        const loop = vi.spyOn(carousel, '_loopTo')

        await nextSlid(element)
        const event = await nextSlid(element)

        expect(event.to).toBe(0)
        expect(loop).toHaveBeenCalledTimes(1)
        expect(carousel._interval).not.toBeNull()
        carousel.dispose()
      })
    })

    describe('overlay', () => {
      const overlay = `
        <div class="carousel-overlay-controls">
          <div>
            <button type="button" class="btn btn-icon" data-bs-target="#myCarousel" data-bs-slide="prev" aria-label="Previous"></button>
            <button type="button" class="btn btn-icon" data-bs-target="#myCarousel" data-bs-slide="next" aria-label="Next"></button>
          </div>
          ${indicators(3)}
          <button type="button" class="carousel-control-play-pause" aria-label="Pause"></button>
        </div>`

      it('should drive the slides from the controls in the overlay row', async () => {
        const element = mount({ classes: 'carousel-overlay', extra: overlay })
        const carousel = new Carousel(element)
        const buttons = element.querySelectorAll<HTMLElement>('[data-bs-slide-to]')
        await settle()

        let slid = nextSlid(element)
        element.querySelector<HTMLElement>('[data-bs-slide="next"]')!.click()
        expect((await slid).to).toBe(1)
        expect(buttons[1].getAttribute('aria-current')).toBe('true')
        await settle()

        slid = nextSlid(element)
        buttons[2].click()
        expect((await slid).to).toBe(2)
        await settle()

        slid = nextSlid(element)
        element.querySelector<HTMLElement>('[data-bs-slide="prev"]')!.click()
        expect((await slid).to).toBe(1)
        carousel.dispose()
      })

      it('should pause and play from the button in the overlay row', () => {
        const element = mount({ classes: 'carousel-overlay', attributes: 'data-bs-autoplay="true"', extra: overlay })
        const carousel = new Carousel(element)
        const button = element.querySelector<HTMLElement>('.carousel-control-play-pause')!

        button.click()

        expect(carousel._interval).toBeNull()
        expect(button.classList.contains('paused')).toBe(true)
        expect(button.getAttribute('aria-label')).toBe('Play')

        button.click()

        expect(carousel._interval).not.toBeNull()
        expect(button.getAttribute('aria-label')).toBe('Pause')
        carousel.dispose()
      })
    })
  })
})
