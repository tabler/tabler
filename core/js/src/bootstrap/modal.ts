/**
 * --------------------------------------------------------------------------
 * Bootstrap modal.ts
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
import { defineJQueryPlugin, getFocusReturnTarget, isRTL, reflow, resolved, restoreFocus } from './util/index'
import raiseAbove from './util/raise-above'
import ScrollBarHelper from './util/scrollbar'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

/**
 * Constants
 */

const NAME = 'modal'
const DATA_KEY = 'bs.modal'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'
const ESCAPE_KEY = 'Escape'

const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDE_PREVENTED = `hidePrevented${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_RESIZE = `resize${EVENT_KEY}`
const EVENT_CLICK_DISMISS = `click.dismiss${EVENT_KEY}`
const EVENT_MOUSEDOWN_DISMISS = `mousedown.dismiss${EVENT_KEY}`
const EVENT_KEYDOWN_DISMISS = `keydown.dismiss${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

const CLASS_NAME_OPEN = 'modal-open'
const CLASS_NAME_FADE = 'fade'
const CLASS_NAME_SHOW = 'show'
const CLASS_NAME_STATIC = 'modal-static'
const CLASS_NAME_STACKED = 'modal-stacked'
const STACK_ZINDEX_STEP = 10

const OPEN_SELECTOR = '.modal.show'
const SELECTOR_OPEN_OFFCANVAS = '[aria-modal][class*="offcanvas"]:not(.hiding)'
const SELECTOR_DIALOG = '.modal-dialog'
const SELECTOR_MODAL_BODY = '.modal-body'
const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'modal')

type ComponentConfig = {
  backdrop: boolean | 'static'
  focus: boolean
  keyboard: boolean
  stacked: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

const Default: ComponentConfig = {
  backdrop: true,
  focus: true,
  keyboard: true,
  stacked: false,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  backdrop: '(boolean|string)',
  focus: 'boolean',
  keyboard: 'boolean',
  stacked: 'boolean',
}

/**
 * Class definition
 */

class Modal extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _dialog: HTMLElement | null
  _backdrop: Backdrop
  _focustrap: FocusTrap
  _isShown: boolean
  _isTransitioning: boolean
  _holdsPage: boolean
  _parent: Modal | null
  _resetLayer: (() => void) | null
  _returnFocusTarget: HTMLElement | SVGElement | null
  _scrollBar: ScrollBarHelper
  _onResize = (): void => {
    if (this._isShown && !this._isTransitioning) {
      this._adjustDialog()
    }
  }

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._dialog = SelectorEngine.findOne(SELECTOR_DIALOG, this._element)
    this._backdrop = this._initializeBackDrop()
    this._focustrap = this._initializeFocusTrap()
    this._isShown = false
    this._isTransitioning = false
    this._holdsPage = false
    this._parent = null
    this._resetLayer = null
    this._returnFocusTarget = null
    this._scrollBar = new ScrollBarHelper()

    this._addEventListeners()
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
    if (this._isShown || this._isTransitioning) {
      return resolved()
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW, {
      relatedTarget,
    })

    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    this._returnFocusTarget = getFocusReturnTarget(relatedTarget, this._element)
    this._isShown = true
    this._isTransitioning = true

    this._holdsPage = true
    this._parent = this._config.stacked ? this._getParent() : null

    if (this._parent) {
      this._stackOnParent(this._parent)
    } else {
      this._scrollBar.hide()
      this._resetLayer = raiseAbove(this._element, this._backdrop._getElement(), SELECTOR_OPEN_OFFCANVAS)
    }

    document.body.classList.add(CLASS_NAME_OPEN)

    this._adjustDialog()

    return new Promise((resolve) => {
      this._backdrop.show(() => resolve(this._element ? this._showElement(relatedTarget) : undefined))
    })
  }

  hide(): Promise<void> | void {
    if (!this._isShown || this._isTransitioning) {
      return resolved()
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE)

    if (hideEvent?.defaultPrevented) {
      return resolved()
    }

    for (const child of this._getChildren()) {
      void child.hide()
    }

    this._isShown = false
    this._isTransitioning = true
    this._focustrap.deactivate()

    this._element.classList.remove(CLASS_NAME_SHOW)

    const returnFocusTarget = this._returnFocusTarget
    this._returnFocusTarget = null

    return this._queueCallback(() => this._hideModal(returnFocusTarget), this._element, this._isAnimated())
  }

  dispose(): void {
    // Only its own handler: the other modals on the page listen on `window` as well
    EventHandler.off(window, EVENT_RESIZE, this._onResize)
    EventHandler.off(this._dialog, EVENT_KEY)

    this._backdrop.dispose()
    this._focustrap.deactivate()

    // A modal stacked on this one keeps the page locked until it closes
    const children = this._getChildren()
    for (const child of children) {
      child._parent = this._parent
    }

    if (children.length === 0) {
      this._releasePage()
    }

    // Without the plugin nothing can close an open dialog, and one caught in the
    // middle of closing would stay over the page as an invisible layer
    if (this._isShown || this._isTransitioning) {
      this._element.classList.remove(CLASS_NAME_SHOW, CLASS_NAME_STATIC, CLASS_NAME_STACKED)
      this._setHidden()
      this._resetAdjustments()
    }

    this._resetLayer?.()

    super.dispose()
  }

  handleUpdate(): void {
    this._adjustDialog()
  }

  _initializeBackDrop(): Backdrop {
    return new Backdrop({
      isVisible: Boolean(this._config.backdrop),
      isAnimated: this._isAnimated(),
    })
  }

  _initializeFocusTrap(): FocusTrap {
    return new FocusTrap({
      trapElement: this._element,
    })
  }

  _showElement(relatedTarget?: HTMLElement): Promise<void> {
    if (!document.body.contains(this._element)) {
      document.body.append(this._element)
    }

    this._element.style.display = 'block'
    this._element.removeAttribute('aria-hidden')
    this._element.setAttribute('aria-modal', 'true')
    this._element.setAttribute('role', 'dialog')
    this._element.scrollTop = 0

    const modalBody = this._dialog ? SelectorEngine.findOne(SELECTOR_MODAL_BODY, this._dialog) : null
    if (modalBody) {
      modalBody.scrollTop = 0
    }

    reflow(this._element)

    this._element.classList.add(CLASS_NAME_SHOW)

    const transitionComplete = () => {
      if (this._config.focus) {
        this._focustrap.activate()
      }

      this._isTransitioning = false
      EventHandler.trigger(this._element, EVENT_SHOWN, {
        relatedTarget,
      })
    }

    return this._queueCallback(transitionComplete, this._dialog!, this._isAnimated())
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

      this._triggerBackdropTransition()
    })

    EventHandler.on(window, EVENT_RESIZE, this._onResize)

    EventHandler.on(this._element, EVENT_MOUSEDOWN_DISMISS, (event: Event) => {
      EventHandler.one(this._element, EVENT_CLICK_DISMISS, (event2: Event) => {
        if (this._element !== event.target || this._element !== event2.target) {
          return
        }

        if (this._config.backdrop === 'static') {
          this._triggerBackdropTransition()
          return
        }

        if (this._config.backdrop) {
          void this.hide()
        }
      })
    })
  }

  _hideModal(returnFocusTarget: HTMLElement | SVGElement | null): Promise<void> {
    const element = this._element

    this._setHidden()
    this._isTransitioning = false

    return new Promise((resolve) => {
      this._backdrop.hide(() => {
        const parent = this._parent

        if (this._element) {
          this._resetAdjustments()
          this._releasePage()
          this._resetLayer?.()
          this._resetLayer = null
        }

        EventHandler.trigger(element, EVENT_HIDDEN)

        if (!Modal.getInstance(element)?._isShown) {
          restoreFocus(returnFocusTarget, parent?._element ?? element)
        }

        resolve()
      })
    })
  }

  _setHidden(): void {
    this._element.style.display = 'none'
    this._element.setAttribute('aria-hidden', 'true')
    this._element.removeAttribute('aria-modal')
    this._element.removeAttribute('role')
  }

  // Gives back what `show()` took: the parent modal, or the scroll of the page
  _releasePage(): void {
    if (!this._holdsPage) {
      return
    }

    const parent = this._parent
    this._holdsPage = false
    this._parent = null

    if (parent?._element) {
      this._unstackFromParent(parent)
    } else {
      document.body.classList.remove(CLASS_NAME_OPEN)
      this._scrollBar.reset()
    }
  }

  _getParent(): Modal | null {
    const openModals = SelectorEngine.find(OPEN_SELECTOR)
      .map((element) => Modal.getInstance(element))
      .filter((modal): modal is Modal => Boolean(modal?._isShown) && modal !== this)

    return openModals.pop() ?? null
  }

  _getChildren(): Modal[] {
    return SelectorEngine.find(OPEN_SELECTOR)
      .map((element) => Modal.getInstance(element))
      .filter((modal): modal is Modal => modal?._parent === this)
  }

  _stackOnParent(parent: Modal): void {
    parent._focustrap.deactivate()
    parent._element.classList.add(CLASS_NAME_STACKED)

    const zIndex = Number.parseInt(window.getComputedStyle(parent._element).zIndex, 10)
    if (Number.isNaN(zIndex)) {
      return
    }

    this._element.style.zIndex = `${zIndex + STACK_ZINDEX_STEP}`
    this._backdrop._getElement().style.zIndex = `${zIndex + STACK_ZINDEX_STEP / 2}`
  }

  _unstackFromParent(parent: Modal): void {
    this._element.style.zIndex = ''
    this._backdrop._getElement().style.zIndex = ''
    parent._element.classList.remove(CLASS_NAME_STACKED)

    if (parent._isShown && parent._config.focus) {
      parent._focustrap.activate()
    }
  }

  _isAnimated(): boolean {
    return this._element.classList.contains(CLASS_NAME_FADE)
  }

  _triggerBackdropTransition(): void {
    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
    if (hideEvent?.defaultPrevented) {
      return
    }

    const isModalOverflowing = this._element.scrollHeight > document.documentElement.clientHeight
    const initialOverflowY = this._element.style.overflowY
    if (initialOverflowY === 'hidden' || this._element.classList.contains(CLASS_NAME_STATIC)) {
      return
    }

    if (!isModalOverflowing) {
      this._element.style.overflowY = 'hidden'
    }

    this._element.classList.add(CLASS_NAME_STATIC)
    void this._queueCallback(() => {
      this._element.classList.remove(CLASS_NAME_STATIC)
      void this._queueCallback(() => {
        this._element.style.overflowY = initialOverflowY
      }, this._dialog!)
    }, this._dialog!)

    this._element.focus()
  }

  _adjustDialog(): void {
    const isModalOverflowing = this._element.scrollHeight > document.documentElement.clientHeight
    const scrollbarWidth = this._scrollBar.getWidth()
    const isBodyOverflowing = scrollbarWidth > 0

    if (isBodyOverflowing && !isModalOverflowing) {
      const property = isRTL() ? 'paddingLeft' : 'paddingRight'
      this._element.style[property] = `${scrollbarWidth}px`
    }

    if (!isBodyOverflowing && isModalOverflowing) {
      const property = isRTL() ? 'paddingRight' : 'paddingLeft'
      this._element.style[property] = `${scrollbarWidth}px`
    }
  }

  _resetAdjustments(): void {
    this._element.style.paddingLeft = ''
    this._element.style.paddingRight = ''
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown, relatedTarget?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Modal.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

      if (typeof config !== 'string') {
        return
      }

      if (typeof data[config] === 'undefined') {
        throw new TypeError(`No method named "${config}"`)
      }

      data[config](relatedTarget)
    })
  }
}

/**
 * Data API implementation
 */

registerPlugin(Modal, {
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      targets: (trigger) => SelectorEngine.getElementFromSelector(trigger),
      action: ({ trigger, target }) => {
        const data = Modal.getOrCreateInstance(target!)

        const alreadyOpen = SelectorEngine.findOne(OPEN_SELECTOR)
        if (alreadyOpen && !(data._config.stacked && alreadyOpen !== target)) {
          void Modal.getInstance(alreadyOpen)?.hide()
        }

        void data.toggle(trigger)
      },
    },
  ],
})

enableDismissTrigger(Modal)

defineJQueryPlugin(Modal)

export default Modal
export type { ComponentConfig as ModalConfig, ComponentConfigInput as ModalConfigInput }
