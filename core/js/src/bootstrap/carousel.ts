/**
 * --------------------------------------------------------------------------
 * Bootstrap carousel.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import Manipulator from './dom/manipulator'
import SelectorEngine from './dom/selector-engine'
import { registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, getNextActiveElement, isRTL, isVisible } from './util/index'
import { prefersReducedMotion } from '../util/prefers-reduced-motion'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'

type ComponentConfig = {
  autoplay: boolean
  ends: 'wrap' | 'stop' | 'loop' | null
  interval: number | boolean
  keyboard: boolean
  pause: 'hover' | boolean
  ride: boolean | 'carousel'
  touch: boolean
  wrap: boolean
  defaultInterval?: number | boolean
}

type ComponentConfigInput = Partial<Omit<ComponentConfig, 'defaultInterval'>> & Record<string, unknown>

const NAME = 'carousel'
const DATA_KEY = 'bs.carousel'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const ARROW_LEFT_KEY = 'ArrowLeft'
const ARROW_RIGHT_KEY = 'ArrowRight'

const ORDER_NEXT = 'next'
const ORDER_PREV = 'prev'
const DIRECTION_LEFT = 'left'
const DIRECTION_RIGHT = 'right'

const EVENT_SLIDE = `slide${EVENT_KEY}`
const EVENT_SLID = `slid${EVENT_KEY}`
const EVENT_KEYDOWN = `keydown${EVENT_KEY}`
const EVENT_MOUSEENTER = `mouseenter${EVENT_KEY}`
const EVENT_MOUSELEAVE = `mouseleave${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

const CLASS_NAME_CAROUSEL = 'carousel'
const CLASS_NAME_ACTIVE = 'active'
const CLASS_NAME_FADE = 'carousel-fade'
const CLASS_NAME_CENTER = 'carousel-center'
const CLASS_NAME_CLONE = 'carousel-item-clone'
const CLASS_NAME_PAUSED = 'paused'

const ENDS_WRAP = 'wrap'
const ENDS_STOP = 'stop'
const ENDS_LOOP = 'loop'

// Duration (ms) of a slide started from code: a control, an indicator, the
// keyboard, autoplay. The position is stepped by hand, because with
// `scroll-snap-stop: always` a smooth scroll cannot pass a slide, and the loop
// needs to know when the slide has arrived.
const SCROLL_DURATION = 300

// With several slides in view the active one is the first of those fully in
// view. A slide may rest a fraction of a pixel short of that.
const ACTIVE_RATIO_TOLERANCE = 0.05

// Below this share a slide counts as out of view: a slide can rest with a
// fraction of a pixel still showing.
const VISIBLE_RATIO = 0.01

const SELECTOR_ACTIVE = '.active'
// The clone of a loop is not a slide: it has no index and no indicator.
const SELECTOR_ITEM = `.carousel-item:not(.${CLASS_NAME_CLONE})`
const SELECTOR_ACTIVE_ITEM = SELECTOR_ACTIVE + SELECTOR_ITEM
const SELECTOR_INNER = '.carousel-inner'
const SELECTOR_INDICATORS = '.carousel-indicators'
const SELECTOR_DATA_SLIDE = `${Manipulator.dataSelector('slide')}, ${Manipulator.dataSelector('slide-to')}`
// `ends: stop` is here for its end controls: they are disabled from the start.
const SELECTOR_DATA_RIDE = `${Manipulator.dataSelector('ride', 'carousel')}, .carousel${Manipulator.dataSelector('autoplay', 'true')}, .carousel${Manipulator.dataSelector('ends', 'stop')}`
const SELECTOR_DATA_SLIDE_CONTROL = Manipulator.dataSelector('slide')
const SELECTOR_PLAY_PAUSE = '.carousel-control-play-pause'
const SELECTOR_PLAY_PAUSE_WITH_TARGET = `${SELECTOR_PLAY_PAUSE}:is(${Manipulator.dataSelector('target')}, [href])`

const KEY_TO_DIRECTION: Record<string, string> = {
  [ARROW_LEFT_KEY]: DIRECTION_RIGHT,
  [ARROW_RIGHT_KEY]: DIRECTION_LEFT,
}

const Default: ComponentConfig = {
  autoplay: false,
  ends: null,
  interval: 5000,
  keyboard: true,
  pause: 'hover',
  ride: false,
  touch: true,
  wrap: true,
}

const easeInOutCubic = (progress: number): number => (progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2)

const DefaultType: Record<Exclude<keyof ComponentConfig, 'defaultInterval'>, string> = {
  autoplay: 'boolean',
  ends: '(null|string)',
  interval: '(number|boolean)',
  keyboard: 'boolean',
  pause: '(string|boolean)',
  ride: '(boolean|string)',
  touch: 'boolean',
  wrap: 'boolean',
}

class Carousel extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _interval: ReturnType<typeof setInterval> | null
  _activeElement: HTMLElement | null
  _isSliding: boolean
  // null until the play/pause buttons are synced for the first time
  _isPlaying: boolean | null
  _userChoice: 'play' | 'pause' | null
  _indicatorsElement: HTMLElement | null
  _viewport: HTMLElement | null
  _observer: IntersectionObserver | null
  _pendingElement: HTMLElement | null
  _scrollFrame: number | null
  _visibility: Map<Element, number>

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._interval = null
    this._activeElement = this._getActive()
    this._isSliding = false
    this._observer = null
    this._pendingElement = null
    this._scrollFrame = null
    this._visibility = new Map()
    this._isPlaying = null
    this._userChoice = null

    this._viewport = SelectorEngine.findOne(SELECTOR_INNER, this._element)
    this._indicatorsElement = SelectorEngine.findOne(SELECTOR_INDICATORS, this._element)

    this._addEventListeners()
    this._observeItems()
    this._updateControls()

    if (this._config.ride === CLASS_NAME_CAROUSEL) {
      this.cycle()
    } else {
      this._setPlaying(false)
    }
  }

  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<Exclude<keyof ComponentConfig, 'defaultInterval'>, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  next(): void {
    this._slide(ORDER_NEXT)
  }

  nextWhenVisible(): void {
    if (this._isAtEnd()) {
      this.pause()
      return
    }

    if (!document.hidden && isVisible(this._element)) {
      this.next()
    }
  }

  prev(): void {
    this._slide(ORDER_PREV)
  }

  pause(): void {
    this._clearInterval()
    this._setPlaying(false)
  }

  cycle(): void {
    this._clearInterval()
    this._updateInterval()

    // `interval: false` turns the automatic cycling off
    if (!this._config.interval) {
      return
    }

    this._interval = setInterval(() => this.nextWhenVisible(), this._config.interval as number)

    if (this._userChoice === 'pause') {
      this._userChoice = null
    }

    this._setPlaying(true)
  }

  _maybeEnableCycle(): void {
    if (this._userChoice === 'pause' || (!this._config.ride && this._userChoice !== 'play')) {
      return
    }

    if (this._isSliding) {
      EventHandler.one(this._element, EVENT_SLID, () => {
        if (this._userChoice !== 'pause') {
          this._cycleUnlessAtEnd()
        }
      })
      return
    }

    this._cycleUnlessAtEnd()
  }

  // A carousel that stops at its ends has nothing left to play on the last slide.
  _cycleUnlessAtEnd(): void {
    if (this._isAtEnd()) {
      this.pause()
      return
    }

    this.cycle()
  }

  to(index: number): void {
    const items = this._getItems()
    if (index > items.length - 1 || index < 0) {
      return
    }

    if (this._isSliding) {
      EventHandler.one(this._element, EVENT_SLID, () => this.to(index))
      return
    }

    const activeIndex = this._getItemIndex(this._getActive()!)
    if (activeIndex === index) {
      return
    }

    const order = index > activeIndex ? ORDER_NEXT : ORDER_PREV

    this._slide(order, items[index])
  }

  dispose(): void {
    this._clearInterval()

    if (this._observer) {
      this._observer.disconnect()
    }

    if (this._scrollFrame !== null) {
      cancelAnimationFrame(this._scrollFrame)
      this._scrollFrame = null
    }

    this._pendingElement = null
    this._isSliding = false

    if (this._viewport) {
      // A slide may be on its way: drop the clone of a loop and snap again.
      for (const clone of SelectorEngine.find(`.${CLASS_NAME_CLONE}`, this._viewport)) {
        clone.remove()
      }

      this._viewport.style.scrollSnapType = ''
    }

    for (const item of this._getItems()) {
      item.inert = false
    }

    this._updateControls(true)

    super.dispose()
  }

  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    config.defaultInterval = config.interval

    if (config.autoplay) {
      config.ride = CLASS_NAME_CAROUSEL
    }

    if (config.ends !== null) {
      if (config.ends !== ENDS_WRAP && config.ends !== ENDS_STOP && config.ends !== ENDS_LOOP) {
        throw new TypeError(`${NAME.toUpperCase()}: Option "ends" must be "wrap", "stop" or "loop".`)
      }

      // A loop goes past the ends too; where it cannot run, it is a wrap.
      config.wrap = config.ends !== ENDS_STOP
    }

    return config
  }

  _addEventListeners(): void {
    if (this._config.keyboard) {
      EventHandler.on(this._element, EVENT_KEYDOWN, (event: Event) => this._keydown(event as KeyboardEvent))
    }

    if (this._config.pause === 'hover') {
      // Hovering only holds the slides: the play/pause button keeps its state.
      EventHandler.on(this._element, EVENT_MOUSEENTER, () => this._clearInterval())
      EventHandler.on(this._element, EVENT_MOUSELEAVE, () => this._maybeEnableCycle())
    }

    // Scrolling is native; `touch: false` only turns off the drag gesture on the
    // viewport, buttons/keyboard/indicators keep working.
    if (this._viewport) {
      this._viewport.style.touchAction = this._config.touch ? '' : 'none'
    }
  }

  _keydown(event: KeyboardEvent): void {
    if (/input|textarea/i.test((event.target as HTMLElement).tagName)) {
      return
    }

    const direction = KEY_TO_DIRECTION[event.key]
    if (direction) {
      event.preventDefault()
      this._slide(this._directionToOrder(direction))
    }
  }

  _togglePlayPause(): void {
    if (this._isPlaying) {
      this._userChoice = 'pause'
      this.pause()
      return
    }

    this._userChoice = 'play'
    this.cycle()
  }

  _isAtEnd(): boolean {
    const items = this._getItems()
    return !this._config.wrap && items.length > 0 && (this._getActive() === items[items.length - 1] || this._isAtEdge(true))
  }

  // How far the viewport can scroll; 0 for a fade carousel and without a layout.
  _maxScroll(): number {
    return this._viewport ? this._viewport.scrollWidth - this._viewport.clientWidth : 0
  }

  // With several slides in view the viewport is at its end before the last
  // slide is the active one, so the end is read from the scroll position.
  // `Math.abs`: in RTL `scrollLeft` runs from 0 down.
  _isAtEdge(isNext: boolean): boolean {
    const maxScroll = this._maxScroll()
    const progress = Math.abs(this._viewport?.scrollLeft ?? 0)

    return maxScroll > 0 && (isNext ? progress >= maxScroll - 1 : progress <= 1)
  }

  // With `ends: stop` the control that has nowhere to go is disabled. A link
  // cannot be, so it says so with `aria-disabled`. Focus on a control that
  // goes off moves to the other one. `reset` puts every control back.
  _updateControls(reset = false): void {
    if (this._config.ends !== ENDS_STOP) {
      return
    }

    const items = this._getItems()
    const index = this._getItemIndex(this._activeElement ?? this._getActive() ?? items[0])
    const scrollable = this._maxScroll() > 0
    const controls = SelectorEngine.find(SELECTOR_DATA_SLIDE_CONTROL).filter((control) => SelectorEngine.getElementFromSelector(control) === this._element)

    for (const control of controls) {
      const isNext = Manipulator.getDataAttribute(control, 'slide') === 'next'
      const atEdge = scrollable ? this._isAtEdge(isNext) : index === (isNext ? items.length - 1 : 0)
      const disabled = !reset && items.length > 0 && atEdge

      if (disabled && control === document.activeElement) {
        const other = controls.find((candidate) => (Manipulator.getDataAttribute(candidate, 'slide') === 'next') !== isNext)
        ;(other ?? this._viewport)?.focus({ preventScroll: true })
      }

      if (control instanceof HTMLButtonElement) {
        control.disabled = disabled
      } else {
        control.classList.toggle('disabled', disabled)
        if (disabled) {
          control.setAttribute('aria-disabled', 'true')
        } else {
          control.removeAttribute('aria-disabled')
        }
      }
    }
  }

  // The slide that rests at the start of the viewport when `element` is asked
  // for. The last slides of a view with several slides cannot get there.
  _reachable(element: HTMLElement): HTMLElement {
    const maxScroll = this._maxScroll()

    if (maxScroll <= 0 || this._element.classList.contains(CLASS_NAME_CENTER)) {
      return element
    }

    const items = this._getItems()
    const scrollLeft = this._viewport!.scrollLeft
    const last = items.find((item) => Math.abs(scrollLeft + this._scrollDelta(item)) >= maxScroll - 1)

    return last && items.indexOf(element) > items.indexOf(last) ? last : element
  }

  _setPlaying(isPlaying: boolean): void {
    if (this._isPlaying === isPlaying) {
      return
    }

    this._isPlaying = isPlaying

    for (const button of this._getPlayPauseButtons()) {
      const state = isPlaying ? 'pause' : 'play'
      const label = Manipulator.getAttribute(button, `${state}-label`) || (isPlaying ? 'Pause' : 'Play')

      button.classList.toggle(CLASS_NAME_PAUSED, !isPlaying)
      button.setAttribute('aria-label', label)
    }
  }

  // The buttons inside the carousel, and those elsewhere that point at it.
  _getPlayPauseButtons(): HTMLElement[] {
    const inside = SelectorEngine.find(SELECTOR_PLAY_PAUSE, this._element)
    const outside = SelectorEngine.find(SELECTOR_PLAY_PAUSE_WITH_TARGET).filter((button) => !this._element.contains(button))

    return [...inside, ...outside].filter((button) => getPlayPauseTarget(button) === this._element)
  }

  _getItemIndex(element: HTMLElement): number {
    return this._getItems().indexOf(element)
  }

  _setActiveIndicatorElement(index: number): void {
    if (!this._indicatorsElement) {
      return
    }

    const activeIndicator = SelectorEngine.findOne(SELECTOR_ACTIVE, this._indicatorsElement)

    activeIndicator?.classList.remove(CLASS_NAME_ACTIVE)
    activeIndicator?.removeAttribute('aria-current')

    const newActiveIndicator = SelectorEngine.findOne(Manipulator.dataSelector('slide-to', String(index)), this._indicatorsElement)

    if (newActiveIndicator) {
      newActiveIndicator.classList.add(CLASS_NAME_ACTIVE)
      newActiveIndicator.setAttribute('aria-current', 'true')
    }
  }

  _updateInterval(): void {
    const element = this._activeElement || this._getActive()

    if (!element) {
      return
    }

    const elementInterval = Number.parseInt(Manipulator.getAttribute(element, 'interval') || '', 10)

    this._config.interval = elementInterval || (this._config.defaultInterval ?? this._config.interval)
  }

  _slide(order: string, element: HTMLElement | null = null): void {
    if (this._isSliding) {
      return
    }

    const activeElement = this._getActive()
    const isNext = order === ORDER_NEXT
    const items = this._getItems()
    const edgeElement = items[isNext ? 0 : items.length - 1]
    let nextElement: HTMLElement | null = element

    if (!nextElement) {
      // At the end of the viewport there is no next slide to scroll to, also
      // when the active slide is not the last one.
      if (!this._isAtEdge(isNext)) {
        nextElement = getNextActiveElement<HTMLElement>(items, activeElement!, isNext, this._config.wrap)
      } else if (this._config.wrap) {
        nextElement = edgeElement
      }
    }

    nextElement &&= this._reachable(nextElement)

    if (!activeElement || !nextElement || nextElement === activeElement) {
      return
    }

    // Past an end and round to the other one.
    const isWrap = !element && items.length > 1 && nextElement === this._reachable(edgeElement) && (this._isAtEdge(isNext) || activeElement === items[isNext ? items.length - 1 : 0])

    const slideEvent = EventHandler.trigger(this._element, EVENT_SLIDE, {
      relatedTarget: nextElement,
      direction: this._orderToDirection(order),
      from: this._getItemIndex(activeElement),
      to: this._getItemIndex(nextElement),
    })

    if (slideEvent?.defaultPrevented) {
      return
    }

    const isCycling = Boolean(this._interval)
    // Stops the slides without changing the state of the play/pause button.
    this._clearInterval()
    this._isSliding = true

    if (this._element.classList.contains(CLASS_NAME_FADE)) {
      activeElement.classList.remove(CLASS_NAME_ACTIVE)
      nextElement.classList.add(CLASS_NAME_ACTIVE)
      void this._queueCallback(() => this._finishSlide(activeElement, nextElement), nextElement, true)
    } else {
      // A jump of more than one item (wrap-around, `to()`) scrolls past the
      // items in between; pin the target so their transient crossings are
      // ignored until it actually arrives — see `_handleIntersection()`.
      this._pendingElement = nextElement

      if (!this._viewport) {
        this._arrive(nextElement)
      } else if (isWrap && this._config.ends === ENDS_LOOP && this._canLoop()) {
        this._loopTo(nextElement, activeElement, isNext)
      } else {
        // The viewport itself is scrolled, not scrollIntoView(): the latter
        // walks up every scrollable ancestor, so on a page taller than the
        // window it would also scroll the page to chase a carousel that isn't
        // fully in view.
        this._animateScroll(this._viewport.scrollLeft + this._scrollDelta(nextElement), () => this._arrive(nextElement))
      }
    }

    if (isCycling) {
      // Autoplay that reaches the last slide of a carousel that stops at its ends is over.
      if (!this._config.wrap && nextElement === this._reachable(items[items.length - 1])) {
        this._setPlaying(false)
      } else {
        this.cycle()
      }
    }
  }

  _observeItems(): void {
    // Fade carousels stack every item in one grid cell, so every item always
    // intersects the viewport fully — geometry can't tell them apart.
    if (!this._viewport || this._element.classList.contains(CLASS_NAME_FADE)) {
      return
    }

    this._observer = new IntersectionObserver((entries) => this._handleIntersection(entries), {
      root: this._viewport,
      threshold: [0, VISIBLE_RATIO, 0.25, 0.5, 0.75, 1],
    })

    for (const item of this._getItems()) {
      this._observer.observe(item)
    }
  }

  _handleIntersection(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
      const item = entry.target as HTMLElement
      const ratio = entry.isIntersecting ? entry.intersectionRatio : 0

      this._visibility.set(item, ratio)
      // A slide out of view takes no focus and is not read out. One that still
      // holds the focus keeps it.
      item.inert = ratio < VISIBLE_RATIO && !item.contains(document.activeElement)
    }

    if (this._pendingElement) {
      // A programmatic jump (wrap-around, `to()`) scrolls past items in
      // between; ignore their transient crossings until the actual target
      // — the only one that can clear `_pendingElement` — arrives. On its way
      // it is in view long before it rests, so its place is checked as well.
      const arrived = entries.find((entry) => entry.target === this._pendingElement && entry.intersectionRatio >= 0.5)
      if (arrived && (!this._viewport || Math.abs(this._scrollDelta(this._pendingElement)) < 1)) {
        this._arrive(this._pendingElement)
      }

      return
    }

    // A manual swipe/scroll has no pinned target. The active slide is the
    // first of those most in view, so that with several slides in view it is
    // the one at the start. A slide that rests a hair short of the others
    // still counts, hence the tolerance.
    const items = this._getItems()
    const ratios = items.map((item) => this._visibility.get(item) ?? 0)
    const maxRatio = Math.max(...ratios)

    if (maxRatio >= 0.5) {
      this._setActive(items[ratios.findIndex((ratio) => ratio >= maxRatio - ACTIVE_RATIO_TOLERANCE)])
    }

    this._updateControls()
  }

  // The target of a slide started from code has come to rest.
  _arrive(element: HTMLElement, order?: string): void {
    if (this._pendingElement === element) {
      this._pendingElement = null
      this._setActive(element, order)
    }
  }

  // Animates `scrollLeft` to `targetLeft` with snapping off, then snaps again.
  _animateScroll(targetLeft: number, onComplete: () => void): void {
    const viewport = this._viewport!

    if (this._scrollFrame !== null) {
      cancelAnimationFrame(this._scrollFrame)
    }

    const startLeft = viewport.scrollLeft
    const finish = (): void => {
      // `instant`: the viewport has `scroll-behavior: smooth`.
      viewport.scrollTo({ left: targetLeft, behavior: 'instant' })
      this._scrollFrame = null
      onComplete()
      viewport.style.scrollSnapType = ''
    }

    viewport.style.scrollSnapType = 'none'

    if (prefersReducedMotion()) {
      finish()
      return
    }

    let startTime: number | null = null
    const step = (now: number): void => {
      startTime ??= now

      const progress = Math.min((now - startTime) / SCROLL_DURATION, 1)

      if (progress === 1) {
        finish()
        return
      }

      viewport.scrollTo({ left: startLeft + (targetLeft - startLeft) * easeInOutCubic(progress), behavior: 'instant' })
      this._scrollFrame = requestAnimationFrame(step)
    }

    this._scrollFrame = requestAnimationFrame(step)
  }

  // How far the viewport has to scroll for `element` to rest where the active
  // slide sits: at the start, after the peek, or in the middle.
  _scrollDelta(element: HTMLElement): number {
    const viewport = this._viewport!
    const viewportRect = viewport.getBoundingClientRect()
    const rect = element.getBoundingClientRect()

    if (this._element.classList.contains(CLASS_NAME_CENTER)) {
      return rect.left + rect.width / 2 - (viewportRect.left + viewportRect.width / 2)
    }

    const padStart = Number.parseFloat(getComputedStyle(viewport).scrollPaddingInlineStart) || 0

    return isRTL() ? rect.right - (viewportRect.right - padStart) : rect.left - (viewportRect.left + padStart)
  }

  // A loop runs where one slide fills the viewport. With several slides in
  // view, a peek or slides of their own width it is a wrap, and so it is for
  // users who prefer reduced motion.
  _canLoop(): boolean {
    const [item] = this._getItems()

    return !prefersReducedMotion() && item.offsetWidth >= this._viewport!.clientWidth - 1
  }

  // Goes on in the same direction into a clone of the destination, then swaps
  // the clone for the real slide, so nothing is seen to jump back.
  _loopTo(element: HTMLElement, activeElement: HTMLElement, isNext: boolean): void {
    const viewport = this._viewport!
    const jump = (target: HTMLElement): void => viewport.scrollBy({ left: this._scrollDelta(target), behavior: 'instant' })
    const clone = element.cloneNode(true) as HTMLElement

    clone.classList.add(CLASS_NAME_CLONE)
    clone.classList.remove(CLASS_NAME_ACTIVE)
    clone.setAttribute('aria-hidden', 'true')
    clone.inert = true

    for (const node of [clone, ...SelectorEngine.find('[id]', clone)]) {
      node.removeAttribute('id')
    }

    viewport.style.scrollSnapType = 'none'

    if (isNext) {
      viewport.append(clone)
    } else {
      // The slides move over by one: keep the current one where it is.
      viewport.prepend(clone)
      jump(activeElement)
    }

    this._animateScroll(viewport.scrollLeft + this._scrollDelta(clone), () => {
      // Both in one frame, before the browser paints.
      clone.remove()
      jump(element)
      this._arrive(element, isNext ? ORDER_NEXT : ORDER_PREV)
    })
  }

  _setActive(nextElement: HTMLElement, order?: string): void {
    const activeElement = this._activeElement ?? this._getActive()

    if (!activeElement || nextElement === activeElement) {
      return
    }

    activeElement.classList.remove(CLASS_NAME_ACTIVE)
    nextElement.classList.add(CLASS_NAME_ACTIVE)

    this._finishSlide(activeElement, nextElement, order)
  }

  // A loop passes the way it went as `order`; elsewhere it is read from the indexes.
  _finishSlide(fromElement: HTMLElement, toElement: HTMLElement, order?: string): void {
    const fromIndex = this._getItemIndex(fromElement)
    const toIndex = this._getItemIndex(toElement)
    order ??= toIndex > fromIndex ? ORDER_NEXT : ORDER_PREV

    this._setActiveIndicatorElement(toIndex)
    this._activeElement = toElement
    this._isSliding = false
    this._updateControls()

    EventHandler.trigger(this._element, EVENT_SLID, {
      relatedTarget: toElement,
      direction: this._orderToDirection(order),
      from: fromIndex,
      to: toIndex,
    })
  }

  _getActive(): HTMLElement | null {
    return SelectorEngine.findOne(SELECTOR_ACTIVE_ITEM, this._element)
  }

  _getItems(): HTMLElement[] {
    return SelectorEngine.find(SELECTOR_ITEM, this._element)
  }

  _clearInterval(): void {
    if (this._interval) {
      clearInterval(this._interval)
      this._interval = null
    }
  }

  _directionToOrder(direction: string): string {
    if (isRTL()) {
      return direction === DIRECTION_LEFT ? ORDER_PREV : ORDER_NEXT
    }

    return direction === DIRECTION_LEFT ? ORDER_NEXT : ORDER_PREV
  }

  _orderToDirection(order: string): string {
    if (isRTL()) {
      return order === ORDER_PREV ? DIRECTION_LEFT : DIRECTION_RIGHT
    }

    return order === ORDER_PREV ? DIRECTION_RIGHT : DIRECTION_LEFT
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Carousel.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

      if (typeof config === 'number') {
        data.to(config)
        return
      }

      if (typeof config === 'string') {
        if (data[config] === undefined || config.startsWith('_') || config === 'constructor') {
          throw new TypeError(`No method named "${config}"`)
        }

        data[config]()
      }
    })
  }
}

// A play/pause button drives the carousel it points at, or the one it sits in.
const getPlayPauseTarget = (button: HTMLElement): HTMLElement | null => {
  const target = SelectorEngine.getElementFromSelector(button) || button.closest<HTMLElement>(`.${CLASS_NAME_CAROUSEL}`)
  return target?.classList.contains(CLASS_NAME_CAROUSEL) ? target : null
}

registerPlugin(Carousel, {
  selector: SELECTOR_DATA_RIDE,
  when: 'load',
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_SLIDE,
      // A control that points at something else than a carousel keeps its default action.
      when: (trigger) => Boolean(SelectorEngine.getElementFromSelector(trigger)?.classList.contains(CLASS_NAME_CAROUSEL)),
      preventDefault: 'always',
      targets: (trigger) => SelectorEngine.getElementFromSelector(trigger),
      action: ({ trigger, target }) => {
        const carousel = Carousel.getOrCreateInstance(target!)
        const slideIndex = Manipulator.getAttribute(trigger, 'slide-to')

        if (slideIndex) {
          carousel.to(Number(slideIndex))
        } else if (Manipulator.getDataAttribute(trigger, 'slide') === 'next') {
          carousel.next()
        } else {
          carousel.prev()
        }

        carousel._maybeEnableCycle()
      },
    },
  ],
})

// The play/pause button is found by its class, not a data attribute, so it is
// not a registered trigger.
EventHandler.on(document, EVENT_CLICK_DATA_API, SELECTOR_PLAY_PAUSE, function (this: HTMLElement, event: Event) {
  const target = getPlayPauseTarget(this)

  if (!target) {
    return
  }

  event.preventDefault()

  Carousel.getOrCreateInstance(target)._togglePlayPause()
})

defineJQueryPlugin(Carousel)

export default Carousel
export type { ComponentConfig as CarouselConfig, ComponentConfigInput as CarouselConfigInput }
