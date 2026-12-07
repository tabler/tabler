/**
 * --------------------------------------------------------------------------
 * Tabler card-fullscreen.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import { getElement, isDisabled, resolved } from './bootstrap/util/index'
import type { ElementSelector } from './bootstrap/types'

type ComponentConfig = {
  target: string | HTMLElement | null
  labelExpand: string
  labelCollapse: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'card-fullscreen'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const ESCAPE_KEY = 'Escape'
const TAB_KEY = 'Tab'

const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`

const CLASS_NAME_FULLSCREEN = 'card-fullscreen'
const CLASS_NAME_OPEN = 'card-fullscreen-open'

const SELECTOR_CARD = '.card'
const SELECTOR_DATA_TOGGLE = `[data-bs-toggle="${NAME}"], [data-tblr-toggle="${NAME}"]`
const SELECTOR_OPEN_OVERLAY = '.modal.show, .offcanvas.show, .offcanvas.showing'
const SELECTOR_OPEN_DROPDOWN = '.dropdown-menu.show, [data-bs-toggle="dropdown"][aria-expanded="true"], [data-tblr-toggle="dropdown"][aria-expanded="true"]'
// Floating layers appended to <body> that may take focus while a card is expanded.
const SELECTOR_FLOATING = '.dropdown-menu, .popover, .tooltip, .modal, .offcanvas'

const Default: ComponentConfig = {
  target: null,
  labelExpand: 'Expand',
  labelCollapse: 'Collapse',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  target: '(null|string|element)',
  labelExpand: 'string',
  labelCollapse: 'string',
}

/**
 * The one expanded card. Shared by every trigger of that card, so any of them
 * can collapse it and the page-level listeners are always removed.
 */
type ExpandedState = {
  card: HTMLElement
  opener: HTMLElement | null
  placeholder: Comment | null
  theme: string | null
  lastTabBackward: boolean
}

let expanded: ExpandedState | null = null

const isInside = (card: HTMLElement, node: EventTarget | null): boolean => node instanceof Node && card.contains(node)

// True when an ancestor would trap a `position: fixed` card inside itself.
const hasContainingBlockAncestor = (element: HTMLElement): boolean => {
  for (let node = element.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const style = getComputedStyle(node)

    if (
      style.transform !== 'none' ||
      style.perspective !== 'none' ||
      style.filter !== 'none' ||
      (style.backdropFilter && style.backdropFilter !== 'none') ||
      /layout|paint|strict|content/.test(style.contain) ||
      (style.containerType && style.containerType !== 'normal') ||
      /transform|perspective|filter/.test(style.willChange)
    ) {
      return true
    }
  }

  return false
}

const onKeydown = (event: KeyboardEvent): void => {
  if (!expanded) {
    return
  }

  if (event.key === TAB_KEY) {
    expanded.lastTabBackward = event.shiftKey
    return
  }

  if (event.key !== ESCAPE_KEY || event.defaultPrevented || SelectorEngine.findOne(SELECTOR_OPEN_OVERLAY) || (event.target as Element | null)?.closest?.(SELECTOR_OPEN_DROPDOWN)) {
    return
  }

  const owner = CardFullscreen.forCard(expanded.card)
  if (owner) {
    void owner.hide()
  }
}

// Keeps keyboard focus inside the expanded card. Overlays opened from it
// (dropdowns, popovers, modals, offcanvas) live outside the card and are allowed.
const onFocusin = (event: FocusEvent): void => {
  if (!expanded) {
    return
  }

  const target = event.target
  const { card } = expanded

  if (target === document || isInside(card, target) || (target as Element | null)?.closest?.(SELECTOR_FLOATING) || SelectorEngine.findOne(SELECTOR_OPEN_OVERLAY)) {
    return
  }

  const focusables = SelectorEngine.focusableChildren(card)
  const next = focusables.length ? focusables[expanded.lastTabBackward ? focusables.length - 1 : 0] : card
  next.focus({ preventScroll: true })
}

/**
 * Class definition
 */

class CardFullscreen extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig

  #card: HTMLElement | null = null

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    this.#card = (this._config.target ? getElement(this._config.target) : null) ?? this._element.closest<HTMLElement>(SELECTOR_CARD)

    EventHandler.on(this._element, EVENT_CLICK, (event: Event) => {
      if (['A', 'AREA'].includes(this._element.tagName)) {
        event.preventDefault()
      }

      if (!isDisabled(this._element)) {
        void this.toggle()
      }
    })

    if (this.#isShown() && expanded?.card !== this.#card) {
      this.#apply(true, false)
    } else {
      this.#updateTrigger(this.#isShown())
    }
  }

  // Getters
  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<keyof ComponentConfig, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  /**
   * Returns the instances of every trigger that controls `card`.
   */
  static triggersFor(card: HTMLElement): CardFullscreen[] {
    return SelectorEngine.find(SELECTOR_DATA_TOGGLE)
      .map((element) => CardFullscreen.getInstance(element) as CardFullscreen | null)
      .filter((instance): instance is CardFullscreen => Boolean(instance && instance.#card === card))
  }

  /**
   * Returns one instance that controls `card`, or null.
   */
  static forCard(card: HTMLElement): CardFullscreen | null {
    return CardFullscreen.triggersFor(card)[0] ?? null
  }

  // Public
  toggle(): Promise<void> {
    return this.#isShown() ? this.hide() : this.show()
  }

  show(): Promise<void> {
    if (!this.#card || this.#isShown()) {
      return resolved()
    }

    const showEvent = EventHandler.trigger(this.#card, EVENT_SHOW, { relatedTarget: this._element })
    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    if (expanded && expanded.card !== this.#card) {
      const current = CardFullscreen.forCard(expanded.card)
      if (current ? !current.#close() : false) {
        return resolved()
      }

      if (expanded) {
        // No instance is left for the expanded card: release it directly.
        this.#release()
      }
    }

    this.#apply(true)
    EventHandler.trigger(this.#card, EVENT_SHOWN, { relatedTarget: this._element })
    return resolved()
  }

  hide(): Promise<void> {
    this.#close()
    return resolved()
  }

  dispose(): void {
    const card = this.#card

    if (card && this.#isShown()) {
      const others = CardFullscreen.triggersFor(card).filter((instance) => instance !== this)
      if (others.length === 0) {
        this.#apply(false)
      }
    }

    super.dispose()
  }

  // Private
  #isShown(): boolean {
    return Boolean(this._element && this.#card?.classList.contains(CLASS_NAME_FULLSCREEN))
  }

  #close(): boolean {
    if (!this.#card || !this.#isShown()) {
      return true
    }

    const hideEvent = EventHandler.trigger(this.#card, EVENT_HIDE, { relatedTarget: this._element })
    if (hideEvent?.defaultPrevented) {
      return false
    }

    this.#apply(false)
    EventHandler.trigger(this.#card, EVENT_HIDDEN, { relatedTarget: this._element })
    return true
  }

  #apply(shown: boolean, moveFocus = true): void {
    const card = this.#card
    if (!card) {
      return
    }

    if (shown) {
      this.#expand(card, moveFocus)
    } else {
      this.#release()
    }

    for (const instance of CardFullscreen.triggersFor(card)) {
      instance.#updateTrigger(shown)
    }

    window.dispatchEvent(new Event('resize'))
  }

  #expand(card: HTMLElement, moveFocus: boolean): void {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null

    card.classList.add(CLASS_NAME_FULLSCREEN)
    document.documentElement.classList.add(CLASS_NAME_OPEN)

    expanded = { card, opener: moveFocus ? active : null, placeholder: null, theme: null, lastTabBackward: false }

    // An ancestor with `contain`, `transform` or `filter` (the boxed layout's
    // `.page`, for one) becomes the containing block of a fixed element. Move
    // the card to <body> while it is expanded so it covers the viewport.
    if (hasContainingBlockAncestor(card)) {
      const placeholder = document.createComment(NAME)
      const themed = card.parentElement?.closest<HTMLElement>('[data-bs-theme]')

      if (themed && !themed.contains(document.body) && !card.hasAttribute('data-bs-theme')) {
        expanded.theme = themed.getAttribute('data-bs-theme')
        card.setAttribute('data-bs-theme', expanded.theme ?? '')
      }

      card.before(placeholder)
      document.body.append(card)
      expanded.placeholder = placeholder
    }

    if (!moveFocus) {
      // Adopting a card rendered expanded: leave focus where it is.
    } else if (active && isInside(card, active)) {
      // Moving the card drops focus; give it back.
      if (document.activeElement !== active) {
        active.focus({ preventScroll: true })
      }
    } else {
      if (!card.hasAttribute('tabindex')) {
        card.setAttribute('tabindex', '-1')
        card.dataset.bsCardFullscreenTabindex = ''
      }

      card.focus({ preventScroll: true })
    }

    window.addEventListener('keydown', onKeydown, true)
    document.addEventListener('focusin', onFocusin)
  }

  #release(): void {
    const state = expanded
    if (!state) {
      this.#card?.classList.remove(CLASS_NAME_FULLSCREEN)
      document.documentElement.classList.remove(CLASS_NAME_OPEN)
      return
    }

    const { card, opener, placeholder, theme } = state
    const focusWasInside = isInside(card, document.activeElement)
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null

    expanded = null
    window.removeEventListener('keydown', onKeydown, true)
    document.removeEventListener('focusin', onFocusin)

    card.classList.remove(CLASS_NAME_FULLSCREEN)
    document.documentElement.classList.remove(CLASS_NAME_OPEN)

    if (placeholder) {
      if (placeholder.isConnected) {
        placeholder.replaceWith(card)
      } else {
        placeholder.remove()
      }

      if (theme !== null) {
        card.removeAttribute('data-bs-theme')
      }
    }

    if ('bsCardFullscreenTabindex' in card.dataset) {
      card.removeAttribute('tabindex')
      delete card.dataset.bsCardFullscreenTabindex
    }

    if (opener && opener.isConnected && !isInside(card, opener)) {
      opener.focus({ preventScroll: true })
    } else if (active && focusWasInside && document.activeElement !== active) {
      active.focus({ preventScroll: true })
    }
  }

  #updateTrigger(shown: boolean): void {
    const element = this._element
    const label = shown ? this._config.labelCollapse : this._config.labelExpand

    element.setAttribute('aria-pressed', String(shown))

    if (element.hasAttribute('title')) {
      element.setAttribute('title', label)
    }

    if (element.hasAttribute('aria-label') || (!element.hasAttribute('title') && !element.textContent?.trim())) {
      element.setAttribute('aria-label', label)
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start card-fullscreen-init
registerPlugin(CardFullscreen, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end card-fullscreen-init

export default CardFullscreen
