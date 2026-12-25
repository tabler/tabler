/**
 * --------------------------------------------------------------------------
 * Bootstrap offcanvas.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import Backdrop from './util/backdrop'
import { enableDismissTrigger, registerPlugin } from './util/component-functions'
import { isEscapeHandledInside, markEscapeHandled } from './util/escape'
import FocusTrap from './util/focustrap'
import { defineJQueryPlugin, getFocusReturnTarget, isDisabled, resolved, restoreFocus } from './util/index'
import raiseAbove from './util/raise-above'
import ScrollBarHelper from './util/scrollbar'
import Swipe from './util/swipe'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'

/**
 * Constants
 */

const NAME = 'offcanvas'
const DATA_KEY = 'bs.offcanvas'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'
const ESCAPE_KEY = 'Escape'

const CLASS_NAME_SHOW = 'show'
const CLASS_NAME_SHOWING = 'showing'
const CLASS_NAME_HIDING = 'hiding'
const CLASS_NAME_BACKDROP = 'offcanvas-backdrop'
const OPEN_SELECTOR = '.offcanvas.show'
const SELECTOR_OPEN_MODAL = '.modal.show'

const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDE_PREVENTED = `hidePrevented${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_RESIZE = `resize${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_KEYDOWN_DISMISS = `keydown.dismiss${EVENT_KEY}`

const SELECTOR_DATA_TOGGLE = '[data-bs-toggle="offcanvas"], [data-tblr-toggle="offcanvas"]'

type ComponentConfig = {
  backdrop: boolean | 'static'
  keyboard: boolean
  scroll: boolean
  swipe: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

const Default: ComponentConfig = {
  backdrop: true,
  keyboard: true,
  scroll: false,
  swipe: true,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  backdrop: '(boolean|string)',
  keyboard: 'boolean',
  scroll: 'boolean',
  swipe: 'boolean',
}

/**
 * Class definition
 */

class Offcanvas extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _isShown: boolean
  _locksScroll: boolean
  _resetLayer: (() => void) | null
  _backdrop: Backdrop
  _focustrap: FocusTrap
  _returnFocusTarget: HTMLElement | SVGElement | null
  _swipeHelper: Swipe | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isShown = false
    this._locksScroll = false
    this._resetLayer = null
    this._returnFocusTarget = null
    this._swipeHelper = null
    this._backdrop = this._initializeBackDrop()
    this._focustrap = this._initializeFocusTrap()
    this._addEventListeners()
    this._initSwipe()
  }

  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<keyof ComponentConfig, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  toggle(relatedTarget?: HTMLElement): Promise<void> | void {
    return this._isShown ? this.hide() : this.show(relatedTarget)
  }

  show(relatedTarget?: HTMLElement): Promise<void> | void {
    if (this._isShown) {
      return resolved()
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW, { relatedTarget })

    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    this._returnFocusTarget = getFocusReturnTarget(relatedTarget, this._element)
    this._isShown = true
    this._resetLayer?.()
    this._resetLayer = raiseAbove(this._element, this._backdrop._getElement(), SELECTOR_OPEN_MODAL)
    this._backdrop.show()

    // Shown again before `hide()` finished, the page is still locked
    if (!this._config.scroll && !this._locksScroll) {
      new ScrollBarHelper().hide()
      this._locksScroll = true
    }

    this._element.setAttribute('aria-modal', 'true')
    this._element.setAttribute('role', 'dialog')
    this._element.classList.add(CLASS_NAME_SHOWING)

    const completeCallBack = () => {
      if (!this._config.scroll || this._config.backdrop) {
        this._focustrap.activate()
      }

      this._element.classList.add(CLASS_NAME_SHOW)
      this._element.classList.remove(CLASS_NAME_SHOWING)
      EventHandler.trigger(this._element, EVENT_SHOWN, { relatedTarget })
    }

    return this._queueCallback(completeCallBack, this._element, true)
  }

  hide(): Promise<void> | void {
    if (!this._isShown) {
      return resolved()
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE)

    if (hideEvent?.defaultPrevented) {
      return resolved()
    }

    this._focustrap.deactivate()
    this._element.blur()
    this._isShown = false
    this._element.classList.add(CLASS_NAME_HIDING)
    this._backdrop.hide()

    const element = this._element
    const returnFocusTarget = this._returnFocusTarget
    this._returnFocusTarget = null

    const completeCallback = () => {
      this._element.classList.remove(CLASS_NAME_SHOW, CLASS_NAME_HIDING)

      // Shown again in the meantime, the panel is still a dialog
      if (!this._isShown) {
        this._element.removeAttribute('aria-modal')
        this._element.removeAttribute('role')
        this._resetLayer?.()
        this._resetLayer = null

        this._unlockScroll()
      }

      EventHandler.trigger(element, EVENT_HIDDEN)

      if (!(Offcanvas.getInstance(element) as Offcanvas | null)?._isShown) {
        restoreFocus(returnFocusTarget, element)
      }
    }

    return this._queueCallback(completeCallback, this._element, true)
  }

  dispose(): void {
    this._backdrop.dispose()
    this._focustrap.deactivate()
    this._swipeHelper?.dispose()
    this._unlockScroll()
    this._resetLayer?.()

    // Without the plugin nothing can close an open panel
    if (this._element.matches('[aria-modal]')) {
      this._element.classList.remove(CLASS_NAME_SHOW, CLASS_NAME_SHOWING, CLASS_NAME_HIDING)
      this._element.removeAttribute('aria-modal')
      this._element.removeAttribute('role')
    }

    super.dispose()
  }

  _unlockScroll(): void {
    if (this._locksScroll) {
      this._locksScroll = false
      new ScrollBarHelper().reset()
    }
  }

  _initializeBackDrop(): Backdrop {
    const clickCallback = () => {
      if (this._config.backdrop === 'static') {
        EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
        return
      }

      void this.hide()
    }

    const isBackdropVisible = Boolean(this._config.backdrop)

    return new Backdrop({
      className: CLASS_NAME_BACKDROP,
      isVisible: isBackdropVisible,
      isAnimated: true,
      rootElement: this._element.parentNode as HTMLElement,
      clickCallback: isBackdropVisible ? clickCallback : null,
    })
  }

  _initializeFocusTrap(): FocusTrap {
    return new FocusTrap({
      trapElement: this._element,
    })
  }

  _addEventListeners(): void {
    EventHandler.on(this._element, EVENT_KEYDOWN_DISMISS, (event: Event) => {
      // A popover, tooltip or calendar opened from inside closes first
      if ((event as KeyboardEvent).key !== ESCAPE_KEY || isEscapeHandledInside(event, this._element)) {
        return
      }

      // A dialog around this one stays open
      if (this._isShown) {
        markEscapeHandled(event, this._element)
      }

      if (this._config.keyboard) {
        void this.hide()
        return
      }

      EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
    })
  }

  _initSwipe(): void {
    if (!this._config.swipe || !Swipe.isSupported()) {
      return
    }

    const dismiss = () => {
      if (this._isShown && this._config.backdrop !== 'static') {
        void this.hide()
      }
    }

    const isRtl = document.documentElement.dir === 'rtl'
    const isEnd = this._element.classList.contains('offcanvas-end')
    const isStart = this._element.classList.contains('offcanvas-start')
    const isTop = this._element.classList.contains('offcanvas-top')
    const isBottom = this._element.classList.contains('offcanvas-bottom')

    const swipeConfig = {
      leftCallback: (isStart && !isRtl) || (isEnd && isRtl) ? dismiss : null,
      rightCallback: (isEnd && !isRtl) || (isStart && isRtl) ? dismiss : null,
      upCallback: isTop ? dismiss : null,
      downCallback: isBottom ? dismiss : null,
    }

    this._swipeHelper = new Swipe(this._element, swipeConfig)
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Offcanvas.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

      if (typeof config !== 'string') {
        return
      }

      if (data[config] === undefined || config.startsWith('_') || config === 'constructor') {
        throw new TypeError(`No method named "${config}"`)
      }

      data[config](this)
    })
  }
}

/**
 * Data API implementation
 */

EventHandler.on(document, EVENT_CLICK_DATA_API, SELECTOR_DATA_TOGGLE, function (this: HTMLElement, event: Event) {
  const target = SelectorEngine.getElementFromSelector(this)

  if (['A', 'AREA'].includes(this.tagName)) {
    event.preventDefault()
  }

  if (!target) {
    return
  }

  if (isDisabled(this)) {
    return
  }

  const alreadyOpen = SelectorEngine.findOne(OPEN_SELECTOR)
  if (alreadyOpen && alreadyOpen !== target) {
    void (Offcanvas.getInstance(alreadyOpen) as Offcanvas | null)?.hide()
  }

  const data = Offcanvas.getOrCreateInstance(target) as Offcanvas
  void data.toggle(this)
})

registerPlugin(Offcanvas, {
  selector: OPEN_SELECTOR,
  filter: (element) => getComputedStyle(element).position === 'fixed',
  when: 'load',
  onCreate: (instance) => void (instance as Offcanvas).show(),
})

EventHandler.on(window, EVENT_RESIZE, () => {
  for (const element of SelectorEngine.find('[aria-modal][class*=show][class*=offcanvas-]')) {
    if (getComputedStyle(element).position !== 'fixed') {
      void (Offcanvas.getOrCreateInstance(element) as Offcanvas).hide()
    }
  }
})

enableDismissTrigger(Offcanvas, 'hide', '.offcanvas, .offcanvas-sm, .offcanvas-md, .offcanvas-lg, .offcanvas-xl, .offcanvas-xxl')

defineJQueryPlugin(Offcanvas)

export default Offcanvas
