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
import { defineJQueryPlugin, getNextActiveElement, isRTL, isVisible, reflow, triggerTransitionEnd } from './util/index'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Swipe from './util/swipe'

type ComponentConfig = {
  autoplay: boolean
  ends: 'wrap' | 'stop' | null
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
const TOUCHEVENT_COMPAT_WAIT = 500

const ORDER_NEXT = 'next'
const ORDER_PREV = 'prev'
const DIRECTION_LEFT = 'left'
const DIRECTION_RIGHT = 'right'

const EVENT_SLIDE = `slide${EVENT_KEY}`
const EVENT_SLID = `slid${EVENT_KEY}`
const EVENT_KEYDOWN = `keydown${EVENT_KEY}`
const EVENT_MOUSEENTER = `mouseenter${EVENT_KEY}`
const EVENT_MOUSELEAVE = `mouseleave${EVENT_KEY}`
const EVENT_DRAG_START = `dragstart${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

const CLASS_NAME_CAROUSEL = 'carousel'
const CLASS_NAME_ACTIVE = 'active'
const CLASS_NAME_SLIDE = 'slide'
const CLASS_NAME_END = 'carousel-item-end'
const CLASS_NAME_START = 'carousel-item-start'
const CLASS_NAME_NEXT = 'carousel-item-next'
const CLASS_NAME_PREV = 'carousel-item-prev'
const CLASS_NAME_PAUSED = 'paused'

const ENDS_WRAP = 'wrap'
const ENDS_STOP = 'stop'

const SELECTOR_ACTIVE = '.active'
const SELECTOR_ITEM = '.carousel-item'
const SELECTOR_ACTIVE_ITEM = SELECTOR_ACTIVE + SELECTOR_ITEM
const SELECTOR_ITEM_IMG = '.carousel-item img'
const SELECTOR_INDICATORS = '.carousel-indicators'
const SELECTOR_DATA_SLIDE = `${Manipulator.dataSelector('slide')}, ${Manipulator.dataSelector('slide-to')}`
const SELECTOR_DATA_RIDE = `${Manipulator.dataSelector('ride', 'carousel')}, .carousel${Manipulator.dataSelector('autoplay', 'true')}`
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
  touchTimeout: ReturnType<typeof setTimeout> | null
  _swipeHelper: Swipe | null
  _indicatorsElement: HTMLElement | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._interval = null
    this._activeElement = null
    this._isSliding = false
    this.touchTimeout = null
    this._swipeHelper = null
    this._isPlaying = null
    this._userChoice = null

    this._indicatorsElement = SelectorEngine.findOne(SELECTOR_INDICATORS, this._element)
    this._addEventListeners()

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
    this._stopInterval()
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

    if (this.touchTimeout) {
      clearTimeout(this.touchTimeout)
    }

    if (this._swipeHelper) {
      this._swipeHelper.dispose()
    }

    for (const img of SelectorEngine.find(SELECTOR_ITEM_IMG, this._element)) {
      EventHandler.off(img, EVENT_DRAG_START)
    }

    super.dispose()
  }

  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    config.defaultInterval = config.interval

    if (config.autoplay) {
      config.ride = CLASS_NAME_CAROUSEL
    }

    if (config.ends !== null) {
      if (config.ends !== ENDS_WRAP && config.ends !== ENDS_STOP) {
        throw new TypeError(`${NAME.toUpperCase()}: Option "ends" must be "wrap" or "stop".`)
      }

      config.wrap = config.ends === ENDS_WRAP
    }

    return config
  }

  _addEventListeners(): void {
    if (this._config.keyboard) {
      EventHandler.on(this._element, EVENT_KEYDOWN, (event: Event) => this._keydown(event as KeyboardEvent))
    }

    if (this._config.pause === 'hover') {
      // Hovering only holds the slides: the play/pause button keeps its state.
      EventHandler.on(this._element, EVENT_MOUSEENTER, () => this._stopInterval())
      EventHandler.on(this._element, EVENT_MOUSELEAVE, () => this._maybeEnableCycle())
    }

    if (this._config.touch && Swipe.isSupported()) {
      this._addTouchEventListeners()
    }
  }

  _addTouchEventListeners(): void {
    for (const img of SelectorEngine.find(SELECTOR_ITEM_IMG, this._element)) {
      EventHandler.on(img, EVENT_DRAG_START, (event: Event) => event.preventDefault())
    }

    const endCallBack = () => {
      if (this._config.pause !== 'hover') {
        return
      }

      this._stopInterval()
      if (this.touchTimeout) {
        clearTimeout(this.touchTimeout)
      }

      this.touchTimeout = setTimeout(() => this._maybeEnableCycle(), TOUCHEVENT_COMPAT_WAIT + (this._config.interval as number))
    }

    const swipeConfig = {
      leftCallback: () => this._slide(this._directionToOrder(DIRECTION_LEFT)),
      rightCallback: () => this._slide(this._directionToOrder(DIRECTION_RIGHT)),
      endCallback: endCallBack,
    }

    this._swipeHelper = new Swipe(this._element, swipeConfig)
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

  // Stops the slides without changing the state of the play/pause button.
  _stopInterval(): void {
    if (this._isSliding) {
      triggerTransitionEnd(this._element)
    }

    this._clearInterval()
  }

  _isAtEnd(): boolean {
    const items = this._getItems()
    return !this._config.wrap && items.length > 0 && this._getActive() === items[items.length - 1]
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
    const nextElement = element || getNextActiveElement<HTMLElement>(this._getItems(), activeElement!, isNext, this._config.wrap)

    if (nextElement === activeElement) {
      return
    }

    const nextElementIndex = this._getItemIndex(nextElement)

    const triggerEvent = (eventName: string) => {
      return EventHandler.trigger(this._element, eventName, {
        relatedTarget: nextElement,
        direction: this._orderToDirection(order),
        from: this._getItemIndex(activeElement!),
        to: nextElementIndex,
      })
    }

    const slideEvent = triggerEvent(EVENT_SLIDE)

    if (slideEvent?.defaultPrevented) {
      return
    }

    if (!activeElement || !nextElement) {
      return
    }

    const isCycling = Boolean(this._interval)
    this._stopInterval()

    this._isSliding = true

    this._setActiveIndicatorElement(nextElementIndex)
    this._activeElement = nextElement

    const directionalClassName = isNext ? CLASS_NAME_START : CLASS_NAME_END
    const orderClassName = isNext ? CLASS_NAME_NEXT : CLASS_NAME_PREV

    nextElement.classList.add(orderClassName)

    reflow(nextElement)

    activeElement.classList.add(directionalClassName)
    nextElement.classList.add(directionalClassName)

    const completeCallBack = () => {
      nextElement.classList.remove(directionalClassName, orderClassName)
      nextElement.classList.add(CLASS_NAME_ACTIVE)

      activeElement.classList.remove(CLASS_NAME_ACTIVE, orderClassName, directionalClassName)

      this._isSliding = false

      triggerEvent(EVENT_SLID)
    }

    void this._queueCallback(completeCallBack, activeElement, this._isAnimated())

    if (isCycling) {
      const items = this._getItems()

      // Autoplay that reaches the last slide of a carousel that stops at its ends is over.
      if (!this._config.wrap && nextElement === items[items.length - 1]) {
        this._setPlaying(false)
      } else {
        this.cycle()
      }
    }
  }

  _isAnimated(): boolean {
    return this._element.classList.contains(CLASS_NAME_SLIDE)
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
