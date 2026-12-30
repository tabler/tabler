/**
 * --------------------------------------------------------------------------
 * Bootstrap drawer.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import DialogBase from './dialog-base'
import type { DialogBaseConfig, DialogBaseShowOptions } from './dialog-base'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { enableDismissTrigger, registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, isVisible, reflow, resolved } from './util/index'
import Swipe from './util/swipe'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

/**
 * Constants
 */

const NAME = 'drawer'
const DATA_KEY = 'bs.drawer'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const CLASS_NAME_HIDING = 'hiding'
const CLASS_NAME_INSTANT = 'drawer-instant'
const CLASS_NAME_NO_BACKDROP = 'drawer-no-backdrop'
const CLASS_NAME_SIDEBAR = 'sidebar'
const CLASS_NAME_SIDEBAR_END = 'sidebar-end'
// `.drawer`, or a responsive one such as `.lg:drawer`
const SELECTOR_DRAWER = ':is(.drawer, [class*=":drawer"])'
const SELECTOR_OPEN_DRAWER = `dialog[open]${SELECTOR_DRAWER}`
const SELECTOR_OPEN = `${SELECTOR_OPEN_DRAWER}, dialog[open].${CLASS_NAME_SIDEBAR}`
// Set by the stylesheet on a `.sidebar` below its breakpoint
const CSS_VAR_SIDEBAR_DRAWER = '--tblr-sidebar-drawer'

const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDE_PREVENTED = `hidePrevented${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_RESIZE = `resize${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_MOUSEDOWN_DISMISS = `mousedown.dismiss${EVENT_KEY}`

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'drawer')

type ComponentConfig = DialogBaseConfig & {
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

// A responsive drawer is part of the page above its breakpoint, and so is a
// `.sidebar`. The drawer is `static` there. The sidebar is `fixed` at every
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

class Drawer extends DialogBase {
  declare _config: ComponentConfig
  _isScrollLocked: boolean
  _returnFocusFallback: HTMLElement | SVGElement | null
  _swipeHelper: Swipe | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isScrollLocked = false
    this._returnFocusFallback = null
    this._swipeHelper = null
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
    this._adoptOpen()

    return super.toggle(relatedTarget)
  }

  show(relatedTarget?: HTMLElement): Promise<void> | void {
    this._adoptOpen()

    if (this._isShown) {
      return resolved()
    }

    if (!this._prepareShow(relatedTarget)) {
      return resolved()
    }

    if (this._getShowOptions().preventBodyScroll && !this._isScrollLocked) {
      this._scrollBar.hide()
      this._isScrollLocked = true
    }

    this._element.classList.toggle(CLASS_NAME_NO_BACKDROP, !this._config.backdrop)
    this._openElement()

    // Starts the transition from the values in `@starting-style`
    reflow(this._element)

    // Shown again while it was sliding out
    this._element.classList.remove(CLASS_NAME_HIDING)

    const completeCallBack = () => {
      // Hidden, or closed by the browser, while it was sliding in
      if (!this._isShown) {
        return
      }

      EventHandler.trigger(this._element, EVENT_SHOWN, { relatedTarget })
    }

    return this._queueCallback(completeCallBack, this._element, this._isAnimated())
  }

  hide(): Promise<void> | void {
    this._adoptOpen()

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

    return this._queueCallback(completeCallback, this._element, this._isAnimated())
  }

  dispose(): void {
    if (this._element.open && (this._isShown || this._element.classList.contains(CLASS_NAME_HIDING))) {
      this._isShown = false
      this._closeElement(false)
    }

    this._swipeHelper?.dispose()
    super.dispose()
  }

  // The panel can be open with no call to show(): with `open` in the markup, or with
  // `command="show-modal"` on a button. It then closes like any other. A panel that
  // is part of the page, like an example with `.position-static`, stays as it is.
  _adoptOpen(): void {
    if (this._isShown || !this._element.open || this._element.classList.contains(CLASS_NAME_HIDING) || !isPanel(this._element)) {
      return
    }

    this._isShown = true
    this._openedAsModal = this._element.matches(':modal')
  }

  _isAnimated(): boolean {
    return !this._element.classList.contains(CLASS_NAME_INSTANT)
  }

  // With a backdrop, or with the page scroll locked, the panel is a modal dialog:
  // the browser draws `::backdrop`, keeps the focus inside and makes the page inert.
  // Without both it is a non-modal dialog and the page stays in use.
  _getShowOptions(): DialogBaseShowOptions {
    const { backdrop, scroll } = this._config

    return { modal: Boolean(backdrop) || !scroll, preventBodyScroll: !scroll }
  }

  _onNativeClose(): void {
    this._isShown = false
    this._closeElement()
  }

  _closeElement(notify = true): void {
    const element = this._element
    const returnFocusTarget = this._visibleReturnFocusTarget()

    this._returnFocusTarget = null
    this._returnFocusFallback = null

    element.classList.remove(CLASS_NAME_HIDING, CLASS_NAME_NO_BACKDROP)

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
    if (Drawer.getInstance(element)?._isShown || document.activeElement !== focusAfter) {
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
    // A click on `::backdrop` has the dialog as its target, and so has a click on
    // the border of the panel. The position tells them apart.
    EventHandler.on(this._element, EVENT_MOUSEDOWN_DISMISS, (event: Event) => {
      if (!this._isShown || !this._config.backdrop || !this._isOutside(event as MouseEvent)) {
        return
      }

      if (this._config.backdrop === 'static') {
        EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
        return
      }

      void this.hide()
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
    // A sidebar is on the start side unless it says otherwise
    const isSidebar = this._element.classList.contains(CLASS_NAME_SIDEBAR)
    const isEnd = this._element.classList.contains('drawer-end') || this._element.classList.contains(CLASS_NAME_SIDEBAR_END)
    const isStart = this._element.classList.contains('drawer-start') || (isSidebar && !isEnd)
    const isTop = this._element.classList.contains('drawer-top')
    const isBottom = this._element.classList.contains('drawer-bottom')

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
      const data = Drawer.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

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

registerPlugin(Drawer, {
  selector: SELECTOR_OPEN_DRAWER,
  filter: isPanel,
  when: 'load',
  onCreate: (instance) => (instance as Drawer)._adoptOpen(),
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

        const drawer = Drawer.getOrCreateInstance<Drawer>(target!, Manipulator.getDataAttributes(trigger))

        for (const element of SelectorEngine.find(SELECTOR_OPEN)) {
          if (element === target || !isPanel(element)) {
            continue
          }

          const instance = Drawer.getOrCreateInstance<Drawer>(element)
          if (element.contains(trigger)) {
            drawer._returnFocusFallback = instance._visibleReturnFocusTarget()
          }

          void instance.hide()
        }

        void drawer.toggle(trigger)
      },
    },
  ],
})

// A responsive drawer, like a sidebar, is part of the page above its
// breakpoint: close the one that was open when the window grew past it.
EventHandler.on(window, EVENT_RESIZE, () => {
  for (const element of SelectorEngine.find(SELECTOR_OPEN)) {
    const instance = Drawer.getInstance(element)
    if (instance?._isShown && !isPanel(element)) {
      void instance.hide()
    }
  }
})

enableDismissTrigger(Drawer, 'hide', `${SELECTOR_DRAWER}, .${CLASS_NAME_SIDEBAR}`)

defineJQueryPlugin(Drawer)

export default Drawer
export type { ComponentConfig as DrawerConfig, ComponentConfigInput as DrawerConfigInput }
