/**
 * --------------------------------------------------------------------------
 * Bootstrap modal.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { enableDismissTrigger, registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, getFocusReturnTarget, isVisible, reflow, resolved } from './util/index'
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
const EVENT_CLICK_DISMISS = `click.dismiss${EVENT_KEY}`
const EVENT_MOUSEDOWN_DISMISS = `mousedown.dismiss${EVENT_KEY}`
const EVENT_KEYDOWN_DISMISS = `keydown.dismiss${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`

// Native events of the `<dialog>` element. They carry no namespace: `close` is
// also the name of a custom event (`close.bs.alert`), so it can't be on the
// list of native events `EventHandler` strips the namespace from.
const EVENT_NATIVE_CANCEL = 'cancel'
const EVENT_NATIVE_CLOSE = 'close'

const CLASS_NAME_OPEN = 'modal-open'
const CLASS_NAME_FADE = 'fade'
const CLASS_NAME_SHOW = 'show'
const CLASS_NAME_STATIC = 'modal-static'
const CLASS_NAME_STACKED = 'modal-stacked'

const OPEN_SELECTOR = '.modal[open]'
const SELECTOR_DIALOG = '.modal-dialog'
const SELECTOR_MODAL_BODY = '.modal-body'
const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'modal')

type ComponentConfig = {
  backdrop: boolean | 'static'
  keyboard: boolean
  stacked: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

const Default: ComponentConfig = {
  backdrop: true,
  keyboard: true,
  stacked: false,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  backdrop: '(boolean|string)',
  keyboard: 'boolean',
  stacked: 'boolean',
}

/**
 * Class definition
 */

class Modal extends BaseComponent {
  declare _element: HTMLDialogElement
  declare _config: ComponentConfig
  _dialog: HTMLElement | null
  _isShown: boolean
  _isTransitioning: boolean
  _parent: Modal | null
  _returnFocusTarget: HTMLElement | SVGElement | null
  _scrollBar: ScrollBarHelper
  _onCancel: (event: Event) => void
  _onClose: () => void

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._dialog = SelectorEngine.findOne(SELECTOR_DIALOG, this._element)
    this._isShown = false
    this._isTransitioning = false
    this._parent = null
    this._returnFocusTarget = null
    this._scrollBar = new ScrollBarHelper()
    this._onCancel = (event) => this._handleCancel(event)
    this._onClose = () => this._handleClose()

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
    if (this._isShown || this._isTransitioning || this._element.open) {
      return resolved()
    }

    if (typeof this._element.showModal !== 'function') {
      throw new TypeError(`${NAME.toUpperCase()}: The modal has to be a <dialog> element.`)
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW, {
      relatedTarget,
    })

    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    this._returnFocusTarget = getFocusReturnTarget(relatedTarget, this._element)
    this._parent = this._config.stacked ? this._getParent() : null
    this._parent?._element.classList.add(CLASS_NAME_STACKED)

    if (this._getActiveModals().length === 0) {
      this._scrollBar.hide()
    }

    this._isShown = true
    this._isTransitioning = true

    document.body.classList.add(CLASS_NAME_OPEN)

    return this._showElement(relatedTarget)
  }

  hide(): Promise<void> | void {
    if (!this._isShown || this._isTransitioning) {
      return resolved()
    }

    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE)

    if (hideEvent?.defaultPrevented) {
      return resolved()
    }

    this._hideChildren()

    this._isShown = false
    this._isTransitioning = true

    this._element.classList.remove(CLASS_NAME_SHOW)

    return this._queueCallback(() => this._hideModal(), this._element, this._isAnimated())
  }

  dispose(): void {
    EventHandler.off(this._element, EVENT_NATIVE_CANCEL, this._onCancel)
    EventHandler.off(this._element, EVENT_NATIVE_CLOSE, this._onClose)

    // A modal stacked on this one stays open, on top of the modal below this one
    const parent = this._parent
    const children = this._getActiveModals().filter((modal) => modal._parent === this)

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

  handleUpdate(): void {
    // Kept for API compatibility: the browser positions the dialog on its own.
  }

  _showElement(relatedTarget?: HTMLElement): Promise<void> {
    // showModal() throws on a dialog that isn't connected to the document
    if (!this._element.isConnected) {
      document.body.append(this._element)
    }

    this._element.showModal()
    this._element.scrollTop = 0

    const modalBody = this._dialog ? SelectorEngine.findOne(SELECTOR_MODAL_BODY, this._dialog) : null
    if (modalBody) {
      modalBody.scrollTop = 0
    }

    reflow(this._element)

    this._element.classList.add(CLASS_NAME_SHOW)

    const transitionComplete = () => {
      // Closed by the browser while it was opening
      if (!this._isShown) {
        return
      }

      this._isTransitioning = false
      EventHandler.trigger(this._element, EVENT_SHOWN, {
        relatedTarget,
      })
    }

    return this._queueCallback(transitionComplete, this._dialog ?? this._element, this._isAnimated())
  }

  _addEventListeners(): void {
    EventHandler.on(this._element, EVENT_NATIVE_CANCEL, this._onCancel)
    EventHandler.on(this._element, EVENT_NATIVE_CLOSE, this._onClose)
    EventHandler.on(this._element, EVENT_KEYDOWN_DISMISS, (event: Event) => this._handleKeydown(event as KeyboardEvent))

    // `.modal` fills the viewport and covers its own `::backdrop`, so a click
    // outside `.modal-content` has the dialog itself as the target.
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
  // on Android, or Escape with the focus outside the modal. Stop it, so that `hide`
  // fires and the exit transition runs.
  _handleCancel(event: Event): void {
    // A file input inside the modal fires a `cancel` event that bubbles up here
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

    this._triggerBackdropTransition()
  }

  // `close` fires after every close. The ones that did not go through `hide()` are
  // a `<form method="dialog">` submit, a direct `close()` call and an Escape the
  // browser does not let the page cancel. They still need the cleanup.
  _handleClose(): void {
    // The event is queued: by the time it runs, a `hidden` listener may have
    // opened the modal again.
    if (!this._isShown || this._element.open) {
      return
    }

    this._hideChildren()
    this._hideModal()
  }

  _hideChildren(): void {
    for (const child of this._getActiveModals().filter((modal) => modal._parent === this)) {
      void child.hide()
    }
  }

  _hideModal(): void {
    const element = this._element

    this._closeElement()

    EventHandler.trigger(element, EVENT_HIDDEN)
  }

  _closeElement(): void {
    const returnFocusTarget = this._returnFocusTarget

    this._isShown = false
    this._isTransitioning = false
    this._returnFocusTarget = null

    this._element.classList.remove(CLASS_NAME_SHOW)
    this._element.close()

    this._parent?._element?.classList.remove(CLASS_NAME_STACKED)
    this._parent = null

    if (this._getActiveModals().length === 0) {
      document.body.classList.remove(CLASS_NAME_OPEN)
      this._scrollBar.reset()
    }

    // close() returns focus to the element that had it before. That is not the
    // trigger when a script passed another one, or when the browser does not
    // focus a button on click (Safari).
    if (returnFocusTarget && returnFocusTarget !== document.activeElement && isVisible(returnFocusTarget)) {
      returnFocusTarget.focus()
    }
  }

  // The other modals that hold the page locked: open ones and the ones still
  // fading out. A `<dialog class="modal" open>` in the page content isn't one.
  _getActiveModals(): Modal[] {
    return SelectorEngine.find(OPEN_SELECTOR)
      .map((element) => Modal.getInstance(element))
      .filter((modal): modal is Modal => Boolean(modal?._isShown || modal?._isTransitioning) && modal !== this)
  }

  // The modal on top of the stack: the open one that has no modal above it
  _getParent(): Modal | null {
    const openModals = this._getActiveModals().filter((modal) => modal._isShown)

    return openModals.find((modal) => !openModals.some((other) => other._parent === modal)) ?? null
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

    const transitionElement = this._dialog ?? this._element

    this._element.classList.add(CLASS_NAME_STATIC)
    void this._queueCallback(() => {
      this._element.classList.remove(CLASS_NAME_STATIC)
      void this._queueCallback(() => {
        this._element.style.overflowY = initialOverflowY
      }, transitionElement)
    }, transitionElement)

    // A click on plain text leaves the focus on `<body>`, where the next Escape
    // would go past the keydown listener
    if (!this._element.contains(document.activeElement)) {
      SelectorEngine.focusableChildren(this._element)[0]?.focus()
    }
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

        if (!data._config.stacked) {
          // Hiding a modal also hides the ones stacked on it, so the bottom one is enough
          const openModal = data._getActiveModals().find((modal) => modal._isShown && !modal._parent)
          void openModal?.hide()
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
