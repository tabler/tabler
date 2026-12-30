/**
 * --------------------------------------------------------------------------
 * Bootstrap dialog-base.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import { getFocusReturnTarget } from './util/index'
import ScrollBarHelper from './util/scrollbar'

type ComponentConfig = {
  backdrop: boolean | 'static'
  keyboard: boolean
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type ShowOptions = {
  modal: boolean
  preventBodyScroll: boolean
}

/**
 * Constants
 */

const NAME = 'dialogbase'
const ESCAPE_KEY = 'Escape'

// Native events of the `<dialog>` element. They carry no namespace: `close` is
// also the name of a custom event (`close.bs.alert`), so it can't be on the
// list of native events `EventHandler` strips the namespace from.
const EVENT_NATIVE_CANCEL = 'cancel'
const EVENT_NATIVE_CLOSE = 'close'

/**
 * Class definition
 *
 * Shared base class of the components built on the native `<dialog>` element:
 * Dialog and Offcanvas. It holds what they have in common:
 * - the shown state and the element that gets the focus back
 * - opening with `showModal()` or `show()`
 * - Escape and the native `cancel` event, with the `keyboard` option
 * - the cleanup after a close that did not go through `hide()`
 *
 * A subclass writes `show()` and `hide()` with its own transition, and overrides
 * the hooks it needs.
 */

abstract class DialogBase extends BaseComponent {
  declare _element: HTMLDialogElement
  declare _config: ComponentConfig
  _isShown: boolean
  _openedAsModal: boolean
  _returnFocusTarget: HTMLElement | SVGElement | null
  _scrollBar: ScrollBarHelper
  _cancelHandler: (event: Event) => void
  _closeHandler: () => void

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isShown = false
    this._openedAsModal = false
    this._returnFocusTarget = null
    this._scrollBar = new ScrollBarHelper()
    this._cancelHandler = (event) => this._handleCancel(event)
    this._closeHandler = () => this._handleClose()

    this._addDialogListeners()
  }

  // Getters
  // A subclass overrides NAME with the name of its component.
  static get NAME(): string {
    return NAME
  }

  // Public
  abstract show(relatedTarget?: HTMLElement): Promise<void> | void

  abstract hide(): Promise<void> | void

  toggle(relatedTarget?: HTMLElement): Promise<void> | void {
    return this._isShown ? this.hide() : this.show(relatedTarget)
  }

  dispose(): void {
    // The native listeners have no namespace, so super.dispose() does not remove them
    EventHandler.off(this._element, EVENT_NATIVE_CANCEL, this._cancelHandler)
    EventHandler.off(this._element, EVENT_NATIVE_CLOSE, this._closeHandler)

    super.dispose()
  }

  // Hooks for subclasses

  // `modal` opens the dialog with showModal(): the browser draws `::backdrop`, keeps
  // the focus inside and makes the page inert. Without it the dialog opens with show().
  _getShowOptions(): ShowOptions {
    return { modal: true, preventBodyScroll: true }
  }

  // Escape is about to hide the dialog
  _onCancel(): void {}

  // The browser closed the dialog, and not through hide()
  _onNativeClose(): void {}

  // The dialog stays open: `keyboard` is off, or the backdrop is `static`
  _triggerBackdropTransition(): void {
    EventHandler.trigger(this._element, this._eventName('hidePrevented'))
  }

  // Shared mechanics

  _eventName(name: string): string {
    return (this.constructor as typeof DialogBase).eventName(name)
  }

  // Fires `show`. False when a listener prevented it.
  _prepareShow(relatedTarget?: HTMLElement): boolean {
    const name = (this.constructor as typeof DialogBase).NAME

    if (typeof this._element.showModal !== 'function') {
      throw new TypeError(`${name.toUpperCase()}: The ${name} has to be a <dialog> element.`)
    }

    const showEvent = EventHandler.trigger(this._element, this._eventName('show'), { relatedTarget })

    if (showEvent?.defaultPrevented) {
      return false
    }

    this._returnFocusTarget = getFocusReturnTarget(relatedTarget, this._element)
    this._isShown = true

    return true
  }

  _openElement(): void {
    // Still open while its exit transition runs, or opened in the markup with `open`
    if (this._element.open) {
      return
    }

    // showModal() throws on a dialog that isn't connected to the document
    if (!this._element.isConnected) {
      document.body.append(this._element)
    }

    this._openedAsModal = this._getShowOptions().modal

    if (this._openedAsModal) {
      this._element.showModal()
    } else {
      this._element.show()
    }
  }

  // The browser gives a click on `::backdrop` the dialog as its target, the same as a
  // click on the border of the panel. The position tells them apart.
  _isOutside(event: MouseEvent): boolean {
    const { left, right, top, bottom } = this._element.getBoundingClientRect()

    return event.target === this._element && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
  }

  _addDialogListeners(): void {
    EventHandler.on(this._element, EVENT_NATIVE_CANCEL, this._cancelHandler)
    EventHandler.on(this._element, EVENT_NATIVE_CLOSE, this._closeHandler)
    EventHandler.on(this._element, this._eventName('keydown.dismiss'), (event: Event) => this._handleKeydown(event as KeyboardEvent))
  }

  // Chrome lets the page cancel an Escape only once per user interaction. Cancel
  // the key itself, so that `keyboard: false` and a prevented `hide` always hold.
  // A dialog opened with show() gets no `cancel` event at all, only the key.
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
  // on Android, or Escape with the focus outside the dialog. Stop it, so that `hide`
  // fires and the exit transition runs.
  _handleCancel(event: Event): void {
    // A file input inside the dialog fires a `cancel` event that bubbles up here
    if (event.target !== this._element || !this._isShown) {
      return
    }

    event.preventDefault()
    this._dismissByKeyboard()
  }

  _dismissByKeyboard(): void {
    if (this._config.keyboard) {
      this._onCancel()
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
    // opened the dialog again.
    if (!this._isShown || this._element.open) {
      return
    }

    this._onNativeClose()
  }
}

export default DialogBase
export type { ComponentConfig as DialogBaseConfig, ComponentConfigInput as DialogBaseConfigInput, ShowOptions as DialogBaseShowOptions }
