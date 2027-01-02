import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import Carousel from '../../src/bootstrap/carousel'
import EventHandler from '../../src/bootstrap/dom/event-handler'
import { clearFixture, createEvent, getFixture } from '../helpers/fixture'

describe('Carousel', () => {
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
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '    <div class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl, { keyboard: true })

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('.active')).toBe(fixtureEl.querySelector('#item2'))
          carousel.dispose()
          resolve()
        })

        const keydown = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
        carouselEl.dispatchEvent(keydown)
      })
    })

    it('should go to previous item on left arrow key', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div id="item1" class="carousel-item">item 1</div>', '    <div class="carousel-item active">item 2</div>', '    <div class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl, { keyboard: true })

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('.active')).toBe(fixtureEl.querySelector('#item1'))
          carousel.dispose()
          resolve()
        })

        const keydown = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })
        carouselEl.dispatchEvent(keydown)
      })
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
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl)

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('#item2')!.classList.contains('active')).toBe(true)
          carousel.dispose()
          resolve()
        })

        carousel.next()
      })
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
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div class="carousel-item active">item 1</div>', '    <div id="item2" class="carousel-item">item 2</div>', '    <div id="item3" class="carousel-item">item 3</div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl)

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('#item3')!.classList.contains('active')).toBe(true)
          carousel.dispose()
          resolve()
        })

        carousel.to(2)
      })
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
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = ['<div id="myCarousel" class="carousel slide">', '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')

        const carouselEl = fixtureEl.querySelector('#myCarousel')!
        const carousel = new Carousel(carouselEl, { wrap: true })
        let slidCount = 0

        carouselEl.addEventListener('slid.bs.carousel', () => {
          slidCount++
          const activeId = carouselEl.querySelector('.carousel-item.active')!.id

          if (slidCount < 3) {
            carousel.next()
            return
          }

          // wrapped back to first
          expect(activeId).toBe('one')
          carousel.dispose()
          resolve()
        })

        carousel.next()
      })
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
      return new Promise<void>((resolve) => {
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

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('#item2')!.classList.contains('active')).toBe(true)
          resolve()
        })

        nextBtn.click()
      })
    })

    it('should navigate via data-tblr-slide="prev"', () => {
      return new Promise<void>((resolve) => {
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

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('#item1')!.classList.contains('active')).toBe(true)
          resolve()
        })

        prevBtn.click()
      })
    })

    it('should handle data-tblr-slide-to in indicators', () => {
      return new Promise<void>((resolve) => {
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

        carouselEl.addEventListener('slid.bs.carousel', () => {
          expect(fixtureEl.querySelector('#item2')!.classList.contains('active')).toBe(true)
          resolve()
        })

        trigger.click()
      })
    })
  })

  describe('cycling', () => {
    const carouselHTML = (classes = 'carousel') =>
      [`<div id="myCarousel" class="${classes}">`, '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"><img alt=""></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')
    const activeId = () => fixtureEl.querySelector('.carousel-item.active')!.id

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

      expect(activeId()).toBe('two')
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

    it('should finish the running transition on pause', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl)
      const transitionEnd = vi.fn()
      carouselEl.addEventListener('transitionend', transitionEnd)

      carousel._isSliding = true
      carousel.pause()

      expect(transitionEnd).toHaveBeenCalledTimes(1)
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

      carousel._isSliding = true
      carousel.to(2)
      expect(fixtureEl.querySelector('.carousel-item.active')!.id).toBe('one')

      carousel._isSliding = false
      EventHandler.trigger(carouselEl, 'slid.bs.carousel')
      expect(fixtureEl.querySelector('.carousel-item.active')!.id).toBe('three')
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

  describe('touch', () => {
    const carouselHTML = () => ['<div id="myCarousel" class="carousel">', '  <div class="carousel-inner">', '    <div id="one" class="carousel-item active"><img alt=""></div>', '    <div id="two" class="carousel-item"></div>', '    <div id="three" class="carousel-item"></div>', '  </div>', '</div>'].join('')
    const activeId = () => fixtureEl.querySelector('.carousel-item.active')!.id
    const swipe = (el: Element, from: number, to: number) => {
      const init = { bubbles: true, pointerType: 'touch' }
      el.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: from }))
      el.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: to }))
    }

    beforeEach(() => {
      Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
    })

    afterEach(() => {
      vi.useRealTimers()
      document.documentElement.dir = ''
      delete (document.documentElement as unknown as Record<string, unknown>).ontouchstart
    })

    it('should go to the next item on a swipe to the left and back on a swipe to the right', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { pause: false })

      swipe(carouselEl, 200, 50)
      expect(activeId()).toBe('two')

      swipe(carouselEl, 50, 200)
      expect(activeId()).toBe('one')
      carousel.dispose()
    })

    it('should mirror the swipe direction and the event direction in RTL', () => {
      document.documentElement.dir = 'rtl'
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { pause: false })
      const directions: string[] = []
      carouselEl.addEventListener('slide.bs.carousel', (event) => directions.push((event as Event & { direction: string }).direction))

      swipe(carouselEl, 50, 200)
      expect(activeId()).toBe('two')

      swipe(carouselEl, 200, 50)
      expect(activeId()).toBe('one')
      expect(directions).toEqual(['right', 'left'])
      carousel.dispose()
    })

    it('should not slide on a swipe when touch is false', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { touch: false })

      swipe(carouselEl, 200, 50)

      expect(carousel._swipeHelper).toBeNull()
      expect(activeId()).toBe('one')
    })

    it('should pause after a swipe and cycle again after the touch delay', () => {
      vi.useFakeTimers()
      fixtureEl.innerHTML = carouselHTML()
      const carouselEl = fixtureEl.querySelector('#myCarousel')!
      const carousel = new Carousel(carouselEl, { ride: true, interval: 100 })

      carousel.cycle()
      swipe(carouselEl, 200, 50)
      expect(carousel._interval).toBeNull()

      vi.advanceTimersByTime(600)
      expect(carousel._interval).not.toBeNull()
      carousel.dispose()
    })

    it('should prevent dragging an image inside an item', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carousel = new Carousel('#myCarousel')
      const event = new Event('dragstart', { bubbles: true, cancelable: true })

      fixtureEl.querySelector('img')!.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
      carousel.dispose()
    })

    it('should let an image be dragged again after dispose', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carousel = new Carousel('#myCarousel')
      const event = new Event('dragstart', { bubbles: true, cancelable: true })

      carousel.dispose()
      fixtureEl.querySelector('img')!.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(false)
    })

    it('should dispose the swipe helper', () => {
      fixtureEl.innerHTML = carouselHTML()
      const carousel = new Carousel('#myCarousel')
      const spy = vi.spyOn(carousel._swipeHelper!, 'dispose')

      carousel.dispose()

      expect(spy).toHaveBeenCalledTimes(1)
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

      expect(() => new Carousel('#myCarousel', { ends: 'loop' })).toThrow(TypeError)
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

      expect(fixtureEl.querySelector('.active')!.textContent).toBe('item 2')
      expect(carousel._interval).toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Play')

      carouselEl.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      carouselEl.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))

      expect(carousel._interval).toBeNull()

      carousel.prev()
      carousel._maybeEnableCycle()

      expect(carousel._interval).not.toBeNull()
      expect(buttonEl.getAttribute('aria-label')).toBe('Pause')
      carousel.dispose()
    })

    it('should stop when a started cycle ticks on the last slide', () => {
      fixtureEl.innerHTML = markup('data-bs-ends="stop"', button)

      const carousel = new Carousel('#myCarousel')
      carousel.to(1)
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

    it('should clear the touch timer on dispose', () => {
      const clear = vi.spyOn(window, 'clearTimeout')
      fixtureEl.innerHTML = slides()
      const carousel = new Carousel(carouselEl())
      const timer = setTimeout(() => {}, 10000)
      carousel.touchTimeout = timer

      carousel.dispose()

      expect(clear).toHaveBeenCalledWith(timer)
    })

    it('should slide when no indicator is active', () => {
      fixtureEl.innerHTML = slides('', '<div class="carousel-indicators"><button data-bs-slide-to="0"></button><button data-bs-slide-to="1"></button></div>')
      const carousel = new Carousel(carouselEl())

      carousel.next()

      expect(carouselEl().querySelector('.carousel-item.active')!.textContent).toBe('2')
      expect(carouselEl().querySelector('[data-bs-slide-to="1"]')!.getAttribute('aria-current')).toBe('true')
      carousel.dispose()
    })
  })
})
