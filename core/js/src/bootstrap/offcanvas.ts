/**
 * --------------------------------------------------------------------------
 * Bootstrap offcanvas.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { enableDismissTrigger, registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, getFocusReturnTarget, isVisible, reflow, resolved } from './util/index'
import ScrollBarHelper from './util/scrollbar'
import Swipe from './util/swipe'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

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
const CLASS_NAME_NO_BACKDROP = 'offcanvas-no-backdrop'
const CLASS_NAME_SIDEBAR = 'sidebar'
const CLASS_NAME_SIDEBAR_END = 'sidebar-end'
const SELECTOR_AUTO_SHOW = '.offcanvas.show'
const SELECTOR_OPEN = 'dialog[open]:is([class*=offcanvas], .sidebar)'
// Set by the stylesheet on a `.sidebar` below its breakpoint
const CSS_VAR_SIDEBAR_DRAWER = '--tblr-sidebar-drawer'

const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDE_PREVENTED = `hidePrevented${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_RESIZE = `resize${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_KEYDOWN_DISMISS = `keydown.dismiss${EVENT_KEY}`
const EVENT_MOUSEDOWN_DISMISS = `mousedown.dismiss${EVENT_KEY}`

// Native events of the `<dialog>` element. They carry no namespace: `close` is
// also the name of a custom event (`close.bs.alert`), so it can't be on the
// list of native events `EventHandler` strips the namespace from.
const EVENT_NATIVE_CANCEL = 'cancel'
const EVENT_NATIVE_CLOSE = 'close'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'offcanvas')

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

// A responsive offcanvas is part of the page above its breakpoint, and so is a
// `.sidebar`. The offcanvas is `static` there. The sidebar is `fixed` at every
// width, so the stylesheet says in a custom property when it is a drawer.
const isPanel = (element: HTMLElement): boolean => {
  const style = getComputedStyle(element)

  if (element.classList.contains(CLASS_NAME_SIDEBAR)) {
    return style.getPropertyValue(CSS_VAR_SIDEBAR_DRAWER).trim() === '1'
  }

  return style.position === 'fixed'
}

/**
 * Class definition
 */

class Offcanvas extends BaseComponent {
  declare _element: HTMLDialogElement
  declare _config: ComponentConfig
  _isShown: boolean
  _isScrollLocked: boolean
  _returnFocusTarget: HTMLElement | SVGElement | null
  _returnFocusFallback: HTMLElement | SVGElement | null
  _scrollBar: ScrollBarHelper
  _swipeHelper: Swipe | null
  _onCancel: (event: Event) => void
  _onClose: () => void

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isShown = false
    this._isScrollLocked = false
    this._returnFocusTarget = null
    this._returnFocusFallback = null
    this._scrollBar = new ScrollBarHelper()
    this._swipeHelper = null
    this._onCancel = (event) => this._handleCancel(event)
    this._onClose = () => this._handleClose()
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

    if (typeof this._element.showModal !== 'function') {
      throw new TypeError(`${NAME.toUpperCase()}: The offcanvas has to be a <dialog> element.`)
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW, { relatedTarget })

    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    this._returnFocusTarget = getFocusReturnTarget(relatedTarget, this._element)
    this._isShown = true

    if (!this._config.scroll && !this._isScrollLocked) {
      this._scrollBar.hide()
      this._isScrollLocked = true
    }

    this._element.classList.toggle(CLASS_NAME_NO_BACKDROP, !this._config.backdrop)
    this._openElement()

    reflow(this._element)

    // Shown again while it was sliding out
    this._element.classList.remove(CLASS_NAME_HIDING)
    this._element.classList.add(CLASS_NAME_SHOWING)

    const completeCallBack = () => {
      // Hidden, or closed by the browser, while it was sliding in
      if (!this._isShown) {
        return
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

    this._isShown = false
    this._element.classList.add(CLASS_NAME_HIDING)

    const completeCallback = () => {
      // Shown again while it was sliding out
      if (this._isShown) {
        return
      }

      this._closeElement()
    }

    return this._queueCallback(completeCallback, this._element, true)
  }

  dispose(): void {
    EventHandler.off(this._element, EVENT_NATIVE_CANCEL, this._onCancel)
    EventHandler.off(this._element, EVENT_NATIVE_CLOSE, this._onClose)

    if (this._element.open && (this._isShown || this._element.classList.contains(CLASS_NAME_HIDING))) {
      this._isShown = false
      this._closeElement(false)
    }

    this._swipeHelper?.dispose()
    super.dispose()
  }

  // With a backdrop, or with the page scroll locked, the panel is a modal dialog:
  // the browser draws `::backdrop`, keeps the focus inside and makes the page inert.
  // Without both it is a non-modal dialog and the page stays in use.
  _isModal(): boolean {
    return Boolean(this._config.backdrop) || !this._config.scroll
  }

  _openElement(): void {
    // Still open while it slides out, or opened in the markup with `open`
    if (this._element.open) {
      return
    }

    // showModal() throws on a dialog that isn't connected to the document
    if (!this._element.isConnected) {
      document.body.append(this._element)
    }

    if (this._isModal()) {
      this._element.showModal()
    } else {
      this._element.show()
    }
  }

  _closeElement(notify = true): void {
    const element = this._element
    const returnFocusTarget = this._visibleReturnFocusTarget()

    this._returnFocusTarget = null
    this._returnFocusFallback = null

    element.classList.remove(CLASS_NAME_SHOW, CLASS_NAME_SHOWING, CLASS_NAME_HIDING, CLASS_NAME_NO_BACKDROP)

    // The focus is ours to return when it is in the panel, or nowhere
    const focusBefore = document.activeElement
    const hadFocus = !focusBefore || focusBefore === document.body || element.contains(focusBefore)

    if (element.open) {
      element.close()
    }

    const focusAfter = document.activeElement

    if (this._isScrollLocked) {
      this._scrollBar.reset()
      this._isScrollLocked = false
    }

    if (!notify) {
      return
    }

    EventHandler.trigger(element, EVENT_HIDDEN)

    // Shown again, or the focus moved, by a `hidden` listener
    if (Offcanvas.getInstance(element)?._isShown || document.activeElement !== focusAfter) {
      return
    }

    // close() returns focus to the element that had it when the panel opened. That
    // is not the trigger when a script passed another one, or when the browser does
    // not focus a button on click (Safari). And it takes the focus back from an
    // element outside the panel that the page moved it to.
    const target = hadFocus ? returnFocusTarget : focusBefore

    if ((target instanceof HTMLElement || target instanceof SVGElement) && target !== focusAfter && isVisible(target)) {
      target.focus()
    }
  }

  // The trigger is gone when it sits in another panel that closed to make room for
  // this one, like a button in a sidebar drawer. Then the focus goes to the element
  // that opened that panel.
  _visibleReturnFocusTarget(): HTMLElement | SVGElement | null {
    return this._returnFocusTarget && isVisible(this._returnFocusTarget) ? this._returnFocusTarget : this._returnFocusFallback
  }

  _addEventListeners(): void {
    EventHandler.on(this._element, EVENT_NATIVE_CANCEL, this._onCancel)
    EventHandler.on(this._element, EVENT_NATIVE_CLOSE, this._onClose)
    EventHandler.on(this._element, EVENT_KEYDOWN_DISMISS, (event: Event) => this._handleKeydown(event as KeyboardEvent))

    // A click on `::backdrop` has the dialog as its target, and so has a click on
    // the border of the panel. The position tells them apart.
    EventHandler.on(this._element, EVENT_MOUSEDOWN_DISMISS, (event: Event) => {
      if (event.target !== this._element || !this._isShown || !this._config.backdrop || !this._isOutside(event as MouseEvent)) {
        return
      }

      if (this._config.backdrop === 'static') {
        EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
        return
      }

      void this.hide()
    })
  }

  _isOutside(event: MouseEvent): boolean {
    const rect = this._element.getBoundingClientRect()

    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
  }

  // Chrome lets the page cancel an Escape only once per user interaction. Cancel
  // the key itself, so that `keyboard: false` and a prevented `hide` always hold.
  _handleKeydown(event: KeyboardEvent): void {
    if (event.key !== ESCAPE_KEY || event.defaultPrevented || event.isComposing || !this._isShown) {
      return
    }

    // Another dialog inside this one
    if ((event.target as Element).closest('dialog') !== this._element) {
      return
    }

    event.preventDefault()
    this._dismissByKeyboard()
  }

  // The browser fires `cancel` when it wants to close the dialog: the back gesture
  // on Android, or Escape with the focus outside the panel. Stop it, so that `hide`
  // fires and the panel slides out.
  _handleCancel(event: Event): void {
    // A file input inside the panel fires a `cancel` event that bubbles up here
    if (event.target !== this._element || !this._isShown) {
      return
    }

    event.preventDefault()
    this._dismissByKeyboard()
  }

  _dismissByKeyboard(): void {
    if (this._config.keyboard) {
      void this.hide()
      return
    }

    EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
  }

  // `close` fires after every close. The ones that did not go through `hide()` are
  // a `<form method="dialog">` submit, a direct `close()` call and an Escape the
  // browser does not let the page cancel. They still need the cleanup.
  _handleClose(): void {
    // The event is queued: by the time it runs, a `hidden` listener may have
    // opened the panel again.
    if (!this._isShown || this._element.open) {
      return
    }

    this._isShown = false
    this._closeElement()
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
    // A sidebar is on the start side unless it says otherwise
    const isSidebar = this._element.classList.contains(CLASS_NAME_SIDEBAR)
    const isEnd = this._element.classList.contains('offcanvas-end') || this._element.classList.contains(CLASS_NAME_SIDEBAR_END)
    const isStart = this._element.classList.contains('offcanvas-start') || (isSidebar && !isEnd)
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

registerPlugin(Offcanvas, {
  selector: SELECTOR_AUTO_SHOW,
  filter: (element) => getComputedStyle(element).position === 'fixed',
  when: 'load',
  onCreate: (instance) => void (instance as Offcanvas).show(),
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      targets: (trigger) => SelectorEngine.getElementFromSelector(trigger),
      action: ({ trigger, target }) => {
        // From its breakpoint up a sidebar is always on screen: nothing to open
        if (target!.classList.contains(CLASS_NAME_SIDEBAR) && !isPanel(target!)) {
          return
        }

        const offcanvas = Offcanvas.getOrCreateInstance<Offcanvas>(target!)

        for (const element of SelectorEngine.find(SELECTOR_OPEN)) {
          const instance = Offcanvas.getInstance<Offcanvas>(element)
          if (element !== target && instance?._isShown) {
            if (element.contains(trigger)) {
              offcanvas._returnFocusFallback = instance._visibleReturnFocusTarget()
            }

            void instance.hide()
          }
        }

        void offcanvas.toggle(trigger)
      },
    },
  ],
})

// A responsive offcanvas, like a sidebar, is part of the page above its
// breakpoint: close the one that was open when the window grew past it.
EventHandler.on(window, EVENT_RESIZE, () => {
  for (const element of SelectorEngine.find(SELECTOR_OPEN)) {
    const instance = Offcanvas.getInstance(element)
    if (instance?._isShown && !isPanel(element)) {
      void instance.hide()
    }
  }
})

enableDismissTrigger(Offcanvas, 'hide', '.offcanvas, .offcanvas-sm, .offcanvas-md, .offcanvas-lg, .offcanvas-xl, .offcanvas-xxl, .sm\\:offcanvas, .md\\:offcanvas, .lg\\:offcanvas, .xl\\:offcanvas, .xxl\\:offcanvas, .sidebar')

defineJQueryPlugin(Offcanvas)

export default Offcanvas
export type { ComponentConfig as OffcanvasConfig, ComponentConfigInput as OffcanvasConfigInput }
