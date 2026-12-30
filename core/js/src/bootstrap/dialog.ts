/**
 * --------------------------------------------------------------------------
 * Bootstrap dialog.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import DialogBase from './dialog-base'
import type { DialogBaseConfig, DialogBaseShowOptions } from './dialog-base'
import Data from './dom/data'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { enableDismissTrigger, registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, isVisible, reflow, resolved } from './util/index'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

/**
 * Constants
 */

const NAME = 'dialog'
const DATA_KEY = 'bs.dialog'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const EVENT_CANCEL = `cancel${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDE_PREVENTED = `hidePrevented${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_CLICK_DISMISS = `click.dismiss${EVENT_KEY}`
const EVENT_MOUSEDOWN_DISMISS = `mousedown.dismiss${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

const CLASS_NAME_OPEN = 'dialog-open'
const CLASS_NAME_HIDING = 'hiding'
const CLASS_NAME_STATIC = 'dialog-static'
const CLASS_NAME_INSTANT = 'dialog-instant'
const CLASS_NAME_NONMODAL = 'dialog-nonmodal'
const CLASS_NAME_NO_BACKDROP = 'dialog-no-backdrop'
const CLASS_NAME_OVERFLOWING = 'dialog-overflowing'
const CLASS_NAME_STACKED = 'dialog-stacked'
const CLASS_NAME_SWAP_IN = 'dialog-swap-in'

const SELECTOR_OPEN = '.dialog[open]'
const SELECTOR_BODY = '.dialog-body'
const SELECTOR_SHOWN_TOAST = '.toast.show'
const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'dialog')

type ComponentConfig = DialogBaseConfig & {
  modal: boolean
  stacked: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

const Default: ComponentConfig = {
  backdrop: true,
  keyboard: true,
  modal: true,
  stacked: false,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  backdrop: '(boolean|string)',
  keyboard: 'boolean',
  modal: 'boolean',
  stacked: 'boolean',
}

/**
 * Class definition
 */

class Dialog extends DialogBase {
  declare _config: ComponentConfig
  _isTransitioning: boolean
  _operation: number
  _parent: Dialog | null
  _resizeObserver: ResizeObserver | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isTransitioning = false
    this._operation = 0
    this._parent = null
    this._resizeObserver = null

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

  show(relatedTarget?: HTMLElement): Promise<void> | void {
    if (!this._canShow() || !this._prepareShow(relatedTarget)) {
      return resolved()
    }

    return this._show(relatedTarget)
  }

  hide(): Promise<void> | void {
    if (!this._canHide()) {
      return resolved()
    }

    return this._hide(this._isAnimated())
  }

  dispose(): void {
    // A dialog stacked on this one stays open, on top of the dialog below this one
    const parent = this._parent
    const children = this._getActiveDialogs().filter((dialog) => dialog._parent === this)

    if (this._isShown || this._isTransitioning) {
      this._closeElement()
      this._element.classList.remove(CLASS_NAME_STATIC, CLASS_NAME_STACKED)
    }

    for (const child of children) {
      child._parent = parent
      parent?._element.classList.add(CLASS_NAME_STACKED)
    }

    super.dispose()
  }

  // A dialog that doesn't fit in the window scrolls. An open dialog calls this on
  // its own when its content or the window changes size.
  handleUpdate(): void {
    const element = this._element
    const isOverflowing = Array.from(element.children).some((child) => {
      const { offsetTop, offsetHeight } = child as HTMLElement

      return offsetTop + offsetHeight > element.clientHeight + 1 && !['absolute', 'fixed'].includes(getComputedStyle(child).position)
    })

    element.classList.toggle(CLASS_NAME_OVERFLOWING, isOverflowing)
  }

  _canShow(): boolean {
    return !this._isShown && !this._isTransitioning && !this._element.open
  }

  _show(relatedTarget?: HTMLElement): Promise<void> {
    const { modal, preventBodyScroll } = this._getShowOptions()

    this._parent = modal && this._config.stacked ? this._getParent() : null
    this._parent?._element.classList.add(CLASS_NAME_STACKED)

    if (preventBodyScroll) {
      if (this._getActiveDialogs().length === 0) {
        this._scrollBar.hide()
      }

      document.documentElement.classList.add(CLASS_NAME_OPEN)
    }

    this._element.classList.toggle(CLASS_NAME_NONMODAL, !modal)
    this._element.classList.toggle(CLASS_NAME_NO_BACKDROP, !this._config.backdrop)
    this._isTransitioning = true

    return this._showElement(relatedTarget)
  }

  // Fires `hide`. False when there is nothing to hide, or a listener prevented it.
  _canHide(): boolean {
    // Opened by the browser, with `command="show-modal"`, or by a showModal() call
    if (!this._isShown && !this._isTransitioning && this._element.matches(':modal')) {
      this._isShown = true
      this._openedAsModal = true
    }

    return this._isShown && !EventHandler.trigger(this._element, EVENT_HIDE)?.defaultPrevented
  }

  // The dialog stays open until the exit transition ends: close() takes it out of
  // the top layer at once, and the backdrop with it.
  _hide(isAnimated: boolean): Promise<void> {
    const operation = ++this._operation

    this._hideChildren(isAnimated)

    this._isShown = false
    this._isTransitioning = true

    this._element.classList.add(CLASS_NAME_HIDING)

    return this._queueCallback(
      () => {
        if (operation === this._operation) {
          this._hideDialog()
        }
      },
      this._element,
      isAnimated,
    )
  }

  // Opens this dialog in the place of `current`. The new one opens first, on top,
  // and its backdrop starts visible, so the page behind does not flicker.
  _swap(current: Dialog, trigger: HTMLElement): void {
    if (!this._canShow() || !this._prepareShow(trigger)) {
      return
    }

    // Both dialogs can refuse, so ask them before either one changes
    if (!current._canHide()) {
      this._isShown = false
      this._returnFocusTarget = null
      return
    }

    // The trigger goes away with the current dialog
    this._returnFocusTarget = current._returnFocusTarget
    current._returnFocusTarget = null

    const { classList } = this._element
    classList.add(CLASS_NAME_SWAP_IN)
    void this._show(trigger).then(() => classList.remove(CLASS_NAME_SWAP_IN))
    void current._hide(false)
  }

  _showElement(relatedTarget?: HTMLElement): Promise<void> {
    const operation = ++this._operation

    this._openElement()
    this._watchSize()

    this._element.scrollTop = 0
    for (const body of SelectorEngine.find(SELECTOR_BODY, this._element)) {
      body.scrollTop = 0
    }

    // Starts the transition from the values in `@starting-style`
    reflow(this._element)

    const transitionComplete = () => {
      // Closed or hidden again while it was opening
      if (!this._isShown || operation !== this._operation) {
        return
      }

      this._isTransitioning = false
      EventHandler.trigger(this._element, EVENT_SHOWN, {
        relatedTarget,
      })
    }

    return this._queueCallback(transitionComplete, this._element, this._isAnimated())
  }

  _watchSize(): void {
    this.handleUpdate()

    this._resizeObserver = new ResizeObserver(() => this.handleUpdate())
    this._resizeObserver.observe(this._element)
    for (const child of this._element.children) {
      this._resizeObserver.observe(child)
    }
  }

  _addEventListeners(): void {
    EventHandler.on(this._element, EVENT_MOUSEDOWN_DISMISS, (event: Event) => {
      const startedOutside = this._isOutside(event as MouseEvent)

      EventHandler.one(this._element, EVENT_CLICK_DISMISS, (event2: Event) => {
        if (!startedOutside || !this._isOutside(event2 as MouseEvent) || !this._isShown || !this._openedAsModal) {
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

  // A dialog opens with showModal(). With `modal: false` it opens with show(): no
  // backdrop, no focus trap, and the page behind it stays in use.
  _getShowOptions(): DialogBaseShowOptions {
    const { modal } = this._config

    return { modal, preventBodyScroll: modal }
  }

  _onCancel(): void {
    EventHandler.trigger(this._element, EVENT_CANCEL)
  }

  _onNativeClose(): void {
    this._hideChildren()
    this._hideDialog()
  }

  // The dialogs stacked on this one, and the toasts inside it. Tooltips, popovers
  // and menus listen to the `hide` event of the dialog on their own.
  _hideChildren(isAnimated = true): void {
    for (const child of this._getActiveDialogs().filter((dialog) => dialog._parent === this)) {
      if (child._canHide()) {
        void child._hide(isAnimated && child._isAnimated())
      }
    }

    for (const toast of SelectorEngine.find(SELECTOR_SHOWN_TOAST, this._element)) {
      Data.get<{ hide(): void }>(toast, 'bs.toast')?.hide()
    }
  }

  _hideDialog(): void {
    const element = this._element

    this._closeElement()

    EventHandler.trigger(element, EVENT_HIDDEN)
  }

  _closeElement(): void {
    const returnFocusTarget = this._returnFocusTarget
    const wasModal = this._openedAsModal

    this._isShown = false
    this._isTransitioning = false
    this._operation++
    this._returnFocusTarget = null
    this._resizeObserver?.disconnect()
    this._resizeObserver = null

    this._element.close()
    this._element.classList.remove(CLASS_NAME_HIDING, CLASS_NAME_NONMODAL, CLASS_NAME_NO_BACKDROP, CLASS_NAME_OVERFLOWING)
    this._openedAsModal = false

    this._parent?._element?.classList.remove(CLASS_NAME_STACKED)
    this._parent = null

    if (wasModal && this._getActiveDialogs().length === 0) {
      document.documentElement.classList.remove(CLASS_NAME_OPEN)
      this._scrollBar.reset()
    }

    // close() returns focus to the element that had it before. That is not the
    // trigger when a script passed another one, or when the browser does not
    // focus a button on click (Safari).
    if (returnFocusTarget && returnFocusTarget !== document.activeElement && isVisible(returnFocusTarget)) {
      returnFocusTarget.focus()
    }
  }

  // The other dialogs that hold the page locked: open ones and the ones still
  // fading out. A `<dialog class="dialog" open>` in the page content isn't one,
  // and neither is a dialog opened with `modal: false`.
  _getActiveDialogs(): Dialog[] {
    return SelectorEngine.find(SELECTOR_OPEN)
      .map((element) => Dialog.getInstance(element))
      .filter((dialog): dialog is Dialog => Boolean(dialog?._openedAsModal && (dialog._isShown || dialog._isTransitioning)) && dialog !== this)
  }

  // The dialog on top of the stack: the open one that has no dialog above it
  _getParent(): Dialog | null {
    const openDialogs = this._getActiveDialogs().filter((dialog) => dialog._isShown)

    return openDialogs.find((dialog) => !openDialogs.some((other) => other._parent === dialog)) ?? null
  }

  _isAnimated(): boolean {
    return !this._element.classList.contains(CLASS_NAME_INSTANT)
  }

  _triggerBackdropTransition(): void {
    // Nothing holds the user in a dialog opened with `modal: false`
    if (!this._openedAsModal) {
      return
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE_PREVENTED)
    if (hideEvent?.defaultPrevented) {
      return
    }

    this._element.classList.add(CLASS_NAME_STATIC)
    void this._queueCallback(() => this._element.classList.remove(CLASS_NAME_STATIC), this._element)

    // A click on plain text leaves the focus on `<body>`, where the next Escape
    // would go past the keydown listener
    if (!this._element.contains(document.activeElement)) {
      SelectorEngine.focusableChildren(this._element)[0]?.focus()
    }
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown, relatedTarget?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Dialog.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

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

registerPlugin(Dialog, {
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      targets: (trigger) => SelectorEngine.getElementFromSelector(trigger),
      action: ({ trigger, target }) => {
        const currentElement = trigger.closest<HTMLElement>(SELECTOR_OPEN)

        // The dialog is already open around its own trigger
        if (currentElement === target) {
          return
        }

        const dialog = Dialog.getOrCreateInstance(target!, Manipulator.getDataAttributes(trigger))
        let current = currentElement ? Dialog.getInstance(currentElement) : null

        if (!current?._isShown || dialog._config.stacked || dialog._isShown) {
          void dialog.toggle(trigger)
          return
        }

        // Hiding a dialog also hides the ones stacked on it, so swap the bottom one
        while (current._parent) {
          current = current._parent
        }

        dialog._swap(current, trigger)
      },
    },
  ],
})

enableDismissTrigger(Dialog)

defineJQueryPlugin(Dialog)

export default Dialog
export type { ComponentConfig as DialogConfig, ComponentConfigInput as DialogConfigInput }
