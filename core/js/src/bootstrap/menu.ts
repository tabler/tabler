/**
 * --------------------------------------------------------------------------
 * Bootstrap menu.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import { flip, offset, shift, type Boundary, type MiddlewareState, type Placement, type Strategy, type VirtualElement } from '@floating-ui/dom'
import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import Manipulator from './dom/manipulator'
import SelectorEngine from './dom/selector-engine'
import { registerPlugin } from './util/component-functions'
import FloatingUi, { type FloatingConfig } from './util/floating-ui'
import { defineJQueryPlugin, execute, getElement, getNextActiveElement, isDisabled, isElement, isRTL, isVisible, noop, resolved } from './util/index'
import { isPopupEventInside, linkPopup, onOverlayHide } from './util/popup'
import type { DelegatedEvent } from './dom/event-handler'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'

type FloatingConfigFunction = (defaultConfig: FloatingConfig) => Partial<FloatingConfig>

type ComponentConfig = {
  autoClose: boolean | 'inside' | 'outside'
  // A string is Popper's `clippingParents`, kept for v5 markup and mapped to `clippingAncestors`.
  boundary: Exclude<Boundary, string> | string
  // Where the menu is moved while it is open: `true` is `<body>`. It goes back when it closes.
  container: boolean | string | HTMLElement
  display: 'dynamic' | 'static'
  // The Bootstrap 6 name of `positionConfig`; it wins when both are set.
  floatingConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  // The menu to open, when it is not next to the toggle
  menu: HTMLElement | null
  // Where the menu opens: a side (`top`, `bottom`, `start`, `end`) with an optional `-start` or `-end` alignment.
  // A breakpoint prefix changes it from that width up: `bottom-start md:bottom-end`.
  placement: string
  offset: number[] | string | ((state: MiddlewareState, element: HTMLElement) => number[])
  popperConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  positionConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  reference: 'toggle' | 'parent' | HTMLElement | VirtualElement
  strategy: Strategy
  // How a `.submenu` opens: on click, on hover or both.
  submenuTrigger: 'both' | 'click' | 'hover'
  // Time in ms a submenu stays open after the pointer has left it.
  submenuDelay: number
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type RelatedTarget = { relatedTarget: HTMLElement; clickEvent?: Event }

type Point = { x: number; y: number }

const NAME = 'menu'
const DATA_KEY = 'bs.menu'
const EVENT_KEY = `.${DATA_KEY}`
const DATA_API_KEY = '.data-api'

const ESCAPE_KEY = 'Escape'
const TAB_KEY = 'Tab'
const ARROW_UP_KEY = 'ArrowUp'
const ARROW_DOWN_KEY = 'ArrowDown'
const ARROW_LEFT_KEY = 'ArrowLeft'
const ARROW_RIGHT_KEY = 'ArrowRight'
const ENTER_KEY = 'Enter'
const SPACE_KEY = ' '
const RIGHT_MOUSE_BUTTON = 2

const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}${DATA_API_KEY}`
const EVENT_KEYDOWN_DATA_API = `keydown${EVENT_KEY}${DATA_API_KEY}`
const EVENT_KEYUP_DATA_API = `keyup${EVENT_KEY}${DATA_API_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_MOUSEOVER = `mouseover${EVENT_KEY}`
const EVENT_MOUSEMOVE = `mousemove${EVENT_KEY}`
const EVENT_MOUSEOUT = `mouseout${EVENT_KEY}`

const CLASS_NAME_SHOW = 'show'

const SELECTOR_DATA_TOGGLE = `${Manipulator.dataSelector('toggle', 'menu')}:not(.disabled):not(:disabled)`
const SELECTOR_DATA_TOGGLE_SHOWN = SELECTOR_DATA_TOGGLE.split(', ')
  .map((selector) => `${selector}.${CLASS_NAME_SHOW}`)
  .join(', ')
const SELECTOR_MENU = '.menu'
const SELECTOR_NAV_CONTAINER = '.navbar, .sidebar'
const SELECTOR_SIDEBAR = '.sidebar'
const SELECTOR_NAV_LIST = '.navbar-nav, .sidebar-nav'
const SELECTOR_VISIBLE_ITEMS = '.menu .menu-item:not(.disabled):not(:disabled)'
const SELECTOR_SUBMENU = '.submenu'
const SELECTOR_SUBMENU_TOGGLE = `${SELECTOR_SUBMENU} > .menu-item`
const SELECTOR_SUBMENU_MENU = `${SELECTOR_SUBMENU} > ${SELECTOR_MENU}`

const SELECTOR_TAB_STOPS = ':is(a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]):not(:disabled, .disabled)'

const SUBMENU_TRIGGER_CLICK = 'click'
const SUBMENU_TRIGGER_HOVER = 'hover'
const SUBMENU_CLOSE_DELAY = 100
// How many times longer a submenu waits while the pointer travels towards it.
const SUBMENU_SAFE_DELAY_FACTOR = 4
const SUBMENU_SHIFT_PADDING = 8
// What the positioner writes on a submenu, removed again when it closes.
const SUBMENU_STYLES = ['position', 'top', 'right', 'bottom', 'left', 'margin']

const DEFAULT_PLACEMENT = 'bottom-start'

// The placement for the current width: the last part of `bottom-start md:bottom-end` whose breakpoint matches.
const getActivePlacement = (value: string): string => {
  let active = DEFAULT_PLACEMENT

  for (const part of value.trim().split(/\s+/)) {
    const [placement, breakpoint] = part.split(':').reverse()
    if (!placement) {
      continue
    }

    const minWidth = breakpoint ? getComputedStyle(document.documentElement).getPropertyValue(`--tblr-breakpoint-${breakpoint}`).trim() : ''
    if (!breakpoint || (minWidth && window.matchMedia(`(min-width: ${minWidth})`).matches)) {
      active = placement
    }
  }

  return active
}

// Turns the logical sides `start` and `end` into `left` and `right`, and mirrors the alignment of a
// menu above or below its toggle, so a placement reads the same in both text directions.
const resolvePlacement = (value: string): Placement => {
  const [side = 'bottom', alignment] = getActivePlacement(value).split('-')
  const rtl = isRTL()

  if (side === 'start' || side === 'end') {
    const physical = (side === 'start') === rtl ? 'right' : 'left'
    return (alignment ? `${physical}-${alignment}` : physical) as Placement
  }

  if (!alignment || !rtl || (side !== 'top' && side !== 'bottom')) {
    return (alignment ? `${side}-${alignment}` : side) as Placement
  }

  return `${side}-${alignment === 'start' ? 'end' : 'start'}` as Placement
}

const Default: ComponentConfig = {
  autoClose: true,
  boundary: 'clippingParents',
  container: false,
  display: 'dynamic',
  floatingConfig: null,
  menu: null,
  offset: [0, 2],
  placement: DEFAULT_PLACEMENT,
  popperConfig: null,
  positionConfig: null,
  reference: 'toggle',
  strategy: 'absolute',
  submenuTrigger: 'both',
  submenuDelay: SUBMENU_CLOSE_DELAY,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  autoClose: '(boolean|string)',
  boundary: '(string|element)',
  container: '(string|element|boolean)',
  display: 'string',
  floatingConfig: '(null|object|function)',
  menu: '(null|element)',
  offset: '(array|string|function)',
  placement: 'string',
  popperConfig: '(null|object|function)',
  positionConfig: '(null|object|function)',
  reference: '(string|element|object)',
  strategy: 'string',
  submenuTrigger: 'string',
  submenuDelay: 'number',
}

const getSubmenu = (wrapper: Element | null): HTMLElement | null => wrapper && SelectorEngine.findOne(`:scope > ${SELECTOR_MENU}`, wrapper)

const getSubmenuToggle = (wrapper: Element): HTMLElement | null => SelectorEngine.findOne(':scope > .menu-item', wrapper)

// The menu a submenu hangs from, through every level; the element itself outside of a submenu.
const getRootMenu = (element: HTMLElement): HTMLElement => {
  const parentMenu = element.parentElement?.matches(SELECTOR_SUBMENU) ? element.parentElement.closest<HTMLElement>(SELECTOR_MENU) : null

  return parentMenu ? getRootMenu(parentMenu) : element
}

// The toggle of each open menu. In `container`, or with the `menu` option, the two are not siblings.
const openToggles = new WeakMap<Element, HTMLElement>()

const getToggle = (menu: HTMLElement): HTMLElement | null => openToggles.get(menu) || SelectorEngine.prev(menu, SELECTOR_DATA_TOGGLE)[0] || SelectorEngine.next(menu, SELECTOR_DATA_TOGGLE)[0] || SelectorEngine.findOne(SELECTOR_DATA_TOGGLE, menu.parentNode as Element)

// The menus that are in `container` now
const movedMenus = new Set<Menu>()

const triangleSign = (p1: Point, p2: Point, p3: Point): number => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y)

// The safe triangle: `point` is between `anchor` and the edge of `element` that faces it,
// so a pointer that went from `anchor` to `point` is on its way to `element`.
const isHeadingTo = (point: Point, anchor: Point, element: Element): boolean => {
  const rect = element.getBoundingClientRect()
  const x = Math.abs(anchor.x - rect.left) < Math.abs(anchor.x - rect.right) ? rect.left : rect.right
  const top = { x, y: rect.top }
  const bottom = { x, y: rect.bottom }
  const signs = [triangleSign(point, anchor, top), triangleSign(point, top, bottom), triangleSign(point, bottom, anchor)]

  return !(signs.some((sign) => sign < 0) && signs.some((sign) => sign > 0))
}

class Menu extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _floatingUi: FloatingUi
  _parent: HTMLElement
  _menu: HTMLElement
  _inNavbar: boolean
  _offOverlayHide: (() => void) | null
  // Holds the place of the menu while it is in `container`
  _placeholder: Comment | null
  // The open submenus with their positioner, which is `null` for a submenu the stylesheet places.
  _submenus: Map<HTMLElement, FloatingUi | null>
  _submenuTimeouts: Map<HTMLElement, number>
  // The submenus opened by the pointer and not confirmed by a click yet.
  _submenuHovered: Set<HTMLElement>
  _pointer: Point | null
  // The submenu the pointer travels towards, and where it left the trigger.
  _safe: { submenu: HTMLElement; anchor: Point } | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._floatingUi = new FloatingUi()
    this._parent = this._element.parentNode as HTMLElement
    this._menu = this._config.menu || SelectorEngine.next(this._element, SELECTOR_MENU)[0] || SelectorEngine.prev(this._element, SELECTOR_MENU)[0] || SelectorEngine.findOne(SELECTOR_MENU, this._parent)!
    this._inNavbar = this._detectNavbar()
    this._offOverlayHide = null
    this._placeholder = null
    this._submenus = new Map()
    this._submenuTimeouts = new Map()
    this._submenuHovered = new Set()
    this._pointer = null
    this._safe = null

    if (this._menu) {
      this._addSubmenuListeners()
      this._initSubmenuTriggers()

      // Written open in the markup
      if (this._isShown()) {
        this._hideWithOverlay()
      }
    }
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

  toggle(): Promise<void> | void {
    return this._isShown() ? this.hide() : this.show()
  }

  show(): Promise<void> | void {
    if (isDisabled(this._element) || this._isShown()) {
      return resolved()
    }

    const relatedTarget = {
      relatedTarget: this._element,
    }

    const showEvent = EventHandler.trigger(this._element, EVENT_SHOW, relatedTarget)

    if (showEvent?.defaultPrevented) {
      return resolved()
    }

    this._moveToContainer()
    this._createFloatingUi()

    if ('ontouchstart' in document.documentElement && !this._parent.closest(SELECTOR_NAV_LIST)) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.on(element, 'mouseover', noop)
      }
    }

    this._element.focus()
    this._element.setAttribute('aria-expanded', 'true')

    this._menu.classList.add(CLASS_NAME_SHOW)
    this._element.classList.add(CLASS_NAME_SHOW)
    this._hideWithOverlay()
    openToggles.set(this._menu, this._element)

    if (this._placeholder || this._config.menu) {
      linkPopup(this._menu, this._element)
    }

    EventHandler.trigger(this._element, EVENT_SHOWN, relatedTarget)
    return resolved()
  }

  hide(): Promise<void> | void {
    if (isDisabled(this._element) || !this._isShown()) {
      return resolved()
    }

    const relatedTarget = {
      relatedTarget: this._element,
    }

    this._completeHide(relatedTarget)
    return resolved()
  }

  dispose(): void {
    if (this._isShown() && 'ontouchstart' in document.documentElement) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.off(element, 'mouseover', noop)
      }
    }

    this._floatingUi.stop()

    // Opened by the plugin, not written open in the markup
    if (this._isShown() && this._element.classList.contains(CLASS_NAME_SHOW)) {
      this._setHidden()
    }

    this._closeSubmenus()
    this._offOverlayHide?.()
    this._restoreFromContainer()
    EventHandler.off(this._menu, EVENT_KEY)

    super.dispose()
  }

  update(): void {
    this._inNavbar = this._detectNavbar()
    this._floatingUi.update()
  }

  _isStatic(): boolean {
    if (this._config.display === 'static') {
      return true
    }

    if (!this._inNavbar) {
      return false
    }

    return this._element.closest(SELECTOR_SIDEBAR) !== null || getComputedStyle(this._menu).position === 'static'
  }

  _completeHide(relatedTarget: RelatedTarget): void {
    const hideEvent = EventHandler.trigger(this._element, EVENT_HIDE, relatedTarget)
    if (hideEvent?.defaultPrevented) {
      return
    }

    if ('ontouchstart' in document.documentElement) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.off(element, 'mouseover', noop)
      }
    }

    this._floatingUi.stop()

    this._setHidden()
    EventHandler.trigger(this._element, EVENT_HIDDEN, relatedTarget)
  }

  // A menu inside an overlay that closes would still be open the next time it is shown
  _hideWithOverlay(): void {
    this._offOverlayHide?.()
    this._offOverlayHide = onOverlayHide(this._element, () => {
      if (this._config.autoClose !== false) {
        void this.hide()
      }
    })
  }

  _setHidden(): void {
    this._closeSubmenus()
    this._offOverlayHide?.()
    this._offOverlayHide = null
    this._menu.classList.remove(CLASS_NAME_SHOW)
    this._element.classList.remove(CLASS_NAME_SHOW)
    this._element.setAttribute('aria-expanded', 'false')
    Manipulator.removeDataAttribute(this._menu, 'popper')
    openToggles.delete(this._menu)
    this._restoreFromContainer()
  }

  _moveToContainer(): void {
    const { container } = this._config
    const target = container === true ? document.body : getElement(container)

    // A static menu is part of the flow around its toggle, as in a collapsed navbar
    if (!target || this._isStatic() || this._menu.parentNode === target) {
      return
    }

    this._placeholder = document.createComment('')
    this._menu.replaceWith(this._placeholder)
    target.append(this._menu)
    movedMenus.add(this)
  }

  _restoreFromContainer(): void {
    if (!this._placeholder) {
      return
    }

    // The page may have drawn the part around the toggle again
    if (this._placeholder.parentNode) {
      this._placeholder.replaceWith(this._menu)
    } else {
      this._menu.remove()
    }

    this._placeholder = null
    movedMenus.delete(this)
  }

  _getConfig(config?: ComponentConfigInput): ComponentConfig {
    const merged = super._getConfig(config) as ComponentConfig

    if (typeof merged.reference === 'object' && !isElement(merged.reference) && typeof merged.reference.getBoundingClientRect !== 'function') {
      throw new TypeError(`${NAME.toUpperCase()}: Option "reference" provided type "object" without a required "getBoundingClientRect" method.`)
    }

    return merged
  }

  _createFloatingUi(): void {
    // A static menu is placed by the stylesheet, so nothing has to be computed.
    if (this._isStatic()) {
      Manipulator.setDataAttribute(this._menu, 'popper', 'static')
      return
    }

    const referenceElement = FloatingUi.getReferenceElement(this._config.reference, this._element, this._parent)
    this._floatingUi.calculate(referenceElement, this._menu, this._getFloatingConfig())
  }

  _isShown(): boolean {
    // The menu is missing when the toggle was started without one
    return Boolean(this._menu?.classList.contains(CLASS_NAME_SHOW))
  }

  _getPlacement(): Placement {
    return resolvePlacement(this._config.placement)
  }

  _detectNavbar(): boolean {
    return this._element.closest(SELECTOR_NAV_CONTAINER) !== null
  }

  _getFloatingConfig(): FloatingConfig {
    const boundary = FloatingUi.getBoundary(this._config.boundary)

    const defaultBsConfig: FloatingConfig = {
      placement: this._getPlacement(),
      strategy: this._config.strategy,
      middleware: [offset(FloatingUi.parseOffset(this._config.offset, this._element)), flip({ boundary }), shift({ boundary })],
    }

    const positionConfig = execute(this._config.floatingConfig ?? this._config.positionConfig ?? this._config.popperConfig, [undefined, defaultBsConfig])
    return {
      ...defaultBsConfig,
      ...(typeof positionConfig === 'object' && positionConfig !== null ? positionConfig : {}),
    }
  }

  _selectMenuItem({ key, target }: { key: string; target: EventTarget | null }): void {
    const activeElement = target as HTMLElement
    const submenu = activeElement?.closest?.<HTMLElement>(SELECTOR_SUBMENU_MENU)
    const menu = submenu && this._submenus.has(submenu) ? submenu : this._menu
    const items = this._getItems(menu)

    if (!items.length) {
      return
    }

    const nextItem = getNextActiveElement(items, activeElement, key === ARROW_DOWN_KEY, !items.includes(activeElement))
    nextItem.focus()
    // The submenus the focus left behind close, as they do for the pointer.
    this._closeSubmenus(menu, nextItem)
  }

  // The items of one level: those of a `.submenu` belong to the submenu.
  _getItems(menu: HTMLElement): HTMLElement[] {
    const level = menu.closest(SELECTOR_SUBMENU_MENU)

    return SelectorEngine.find(SELECTOR_VISIBLE_ITEMS, menu).filter((element) => isVisible(element) && element.closest(SELECTOR_SUBMENU_MENU) === level)
  }

  _addSubmenuListeners(): void {
    EventHandler.on<MouseEvent>(this._menu, EVENT_CLICK, SELECTOR_SUBMENU_TOGGLE, (event) => this._onSubmenuClick(event as DelegatedEvent<MouseEvent>))

    if (this._config.submenuTrigger === SUBMENU_TRIGGER_CLICK) {
      return
    }

    for (const type of [EVENT_MOUSEOVER, EVENT_MOUSEMOVE]) {
      EventHandler.on<MouseEvent>(this._menu, type, (event) => this._onSubmenuPointer(event))
    }

    EventHandler.on<MouseEvent>(this._menu, EVENT_MOUSEOUT, (event) => this._onSubmenuOut(event))
  }

  // Every submenu trigger is announced up front: assistive technology would
  // otherwise learn about the submenu only after it has been opened.
  _initSubmenuTriggers(): void {
    for (const trigger of SelectorEngine.find(SELECTOR_SUBMENU_TOGGLE, this._menu)) {
      if (!getSubmenu(trigger.parentElement)) {
        continue
      }

      trigger.setAttribute('aria-haspopup', 'true')

      if (!trigger.hasAttribute('aria-expanded')) {
        trigger.setAttribute('aria-expanded', 'false')
      }
    }
  }

  // In a collapsed or vertical navbar the menus are part of the flow, and so are their submenus.
  _isSubmenuStatic(submenu: HTMLElement): boolean {
    return getComputedStyle(submenu).position === 'static'
  }

  _onSubmenuClick(event: DelegatedEvent<MouseEvent>): void {
    const wrapper = event.delegateTarget.parentElement
    const submenu = getSubmenu(wrapper)

    // A submenu in the flow has nothing to hover over, so a click always works there.
    if (!wrapper || !submenu || (this._config.submenuTrigger === SUBMENU_TRIGGER_HOVER && !this._isSubmenuStatic(submenu))) {
      return
    }

    event.preventDefault()

    // A touch screen sends the hover right before the click: that click confirms the submenu.
    if (this._submenus.has(submenu) && !this._submenuHovered.delete(submenu)) {
      this._closeSubmenu(submenu)
      return
    }

    this._openSubmenu(wrapper)
  }

  _onSubmenuPointer(event: MouseEvent): void {
    const target = event.target as Element
    const point = { x: event.clientX, y: event.clientY }
    const safe = this._safe

    if (safe && !safe.submenu.parentElement?.contains(target) && !isHeadingTo(point, safe.anchor, safe.submenu)) {
      // The pointer has turned away from the submenu it was travelling to
      this._scheduleSubmenuClose(safe.submenu)
    } else if (safe?.submenu.parentElement?.contains(target)) {
      this._safe = null
    }

    this._pointer = point

    if (this._safe) {
      return
    }

    // Back in a submenu that was about to close, or over its trigger
    for (const submenu of Array.from(this._submenuTimeouts.keys())) {
      if (submenu.parentElement?.contains(target)) {
        this._cancelSubmenuClose(submenu)
      }
    }

    const wrapper = target.closest(SELECTOR_SUBMENU_TOGGLE)?.parentElement
    const submenu = getSubmenu(wrapper ?? null)

    if (wrapper && submenu && !this._submenus.has(submenu) && !this._isSubmenuStatic(submenu)) {
      this._openSubmenu(wrapper)
      this._submenuHovered.add(submenu)
    }
  }

  _onSubmenuOut(event: MouseEvent): void {
    const related = event.relatedTarget as Node | null
    const inMenu = this._menu.contains(related)

    if (this._safe && !inMenu) {
      this._scheduleSubmenuClose(this._safe.submenu)
    }

    // Every level the pointer has left, the innermost first
    for (let wrapper = (event.target as Element).closest(SELECTOR_SUBMENU); wrapper; wrapper = wrapper.parentElement?.closest(SELECTOR_SUBMENU) ?? null) {
      const submenu = getSubmenu(wrapper)

      if (!submenu || !this._submenus.has(submenu) || wrapper.contains(related)) {
        continue
      }

      // Moving diagonally to the submenu crosses the items next to its trigger:
      // the submenu stays open for as long as the pointer keeps that direction.
      if (!this._safe && inMenu && this._pointer && isHeadingTo({ x: event.clientX, y: event.clientY }, this._pointer, submenu)) {
        this._scheduleSubmenuClose(submenu, this._config.submenuDelay * SUBMENU_SAFE_DELAY_FACTOR)
        this._safe = { submenu, anchor: this._pointer }
      } else if (this._safe?.submenu !== submenu) {
        this._scheduleSubmenuClose(submenu)
      }
    }
  }

  _openSubmenu(wrapper: HTMLElement): void {
    const submenu = getSubmenu(wrapper)

    if (!submenu || this._submenus.has(submenu)) {
      return
    }

    // One submenu at a time on each level
    this._closeSubmenus(wrapper.closest<HTMLElement>(SELECTOR_MENU), wrapper)

    const trigger = getSubmenuToggle(wrapper)
    trigger?.setAttribute('aria-haspopup', 'true')
    trigger?.setAttribute('aria-expanded', 'true')

    const isStatic = this._isSubmenuStatic(submenu)

    submenu.classList.add(CLASS_NAME_SHOW)
    wrapper.classList.add(CLASS_NAME_SHOW)

    let floatingUi: FloatingUi | null = null

    if (!isStatic) {
      let [side, otherSide] = isRTL() ? ['left', 'right'] : ['right', 'left']

      // A submenu that had to open on the other side takes its own submenus along,
      // so they do not come back over the menus before them.
      if (wrapper.closest(SELECTOR_SUBMENU_MENU)?.getAttribute('data-popper-placement')?.startsWith(otherSide)) {
        ;[side, otherSide] = [otherSide, side]
      }

      floatingUi = new FloatingUi()
      floatingUi.calculate(wrapper, submenu, {
        placement: `${side}-start` as Placement,
        middleware: [
          // The first item of the submenu lines up with its trigger
          offset({ alignmentAxis: -Number.parseFloat(getComputedStyle(submenu).paddingTop) || 0 }),
          flip({ fallbackPlacements: [`${otherSide}-start`, `${side}-end`, `${otherSide}-end`] as Placement[] }),
          // On a narrow screen neither side has room: the submenu then covers a part of its parent
          shift({ padding: SUBMENU_SHIFT_PADDING, crossAxis: true }),
        ],
      })
    }

    this._submenus.set(submenu, floatingUi)
  }

  _closeSubmenu(submenu: HTMLElement, focusTrigger = false): void {
    if (!this._submenus.has(submenu)) {
      return
    }

    for (const nested of Array.from(this._submenus.keys())) {
      if (nested !== submenu && submenu.contains(nested)) {
        this._closeSubmenu(nested)
      }
    }

    this._cancelSubmenuClose(submenu)
    this._submenus.get(submenu)?.stop()
    this._submenus.delete(submenu)
    this._submenuHovered.delete(submenu)

    const wrapper = submenu.parentElement as HTMLElement
    const trigger = getSubmenuToggle(wrapper)
    trigger?.setAttribute('aria-expanded', 'false')

    submenu.classList.remove(CLASS_NAME_SHOW)
    wrapper.classList.remove(CLASS_NAME_SHOW)

    // The same submenu can be part of the flow the next time, in a navbar that has collapsed
    for (const property of SUBMENU_STYLES) {
      submenu.style.removeProperty(property)
    }

    if (focusTrigger) {
      trigger?.focus()
    }
  }

  // Closes the open submenus: all of them, or those on the level of `menu`
  // other than the one `except` is in.
  _closeSubmenus(menu?: HTMLElement | null, except?: Element): void {
    for (const submenu of Array.from(this._submenus.keys())) {
      const wrapper = submenu.parentElement as HTMLElement

      if ((!menu || wrapper.closest(SELECTOR_MENU) === menu) && !(except && wrapper.contains(except))) {
        this._closeSubmenu(submenu)
      }
    }
  }

  _scheduleSubmenuClose(submenu: HTMLElement, delay: number = this._config.submenuDelay): void {
    this._cancelSubmenuClose(submenu)

    // Open and placed by the positioner: a submenu in the flow closes on a click only
    if (this._submenus.get(submenu)) {
      this._submenuTimeouts.set(
        submenu,
        window.setTimeout(() => this._closeSubmenu(submenu), delay),
      )
    }
  }

  _cancelSubmenuClose(submenu: HTMLElement): void {
    clearTimeout(this._submenuTimeouts.get(submenu))
    this._submenuTimeouts.delete(submenu)

    if (this._safe?.submenu === submenu) {
      this._safe = null
    }
  }

  // A menu in `container` is not after its toggle in the page, so Tab is led from one to the other.
  _handleContainerTab(event: KeyboardEvent): void {
    if (!this._placeholder || event.defaultPrevented) {
      return
    }

    const { target, shiftKey } = event
    const stops = SelectorEngine.find(SELECTOR_TAB_STOPS, this._menu).filter((element) => element.tabIndex >= 0 && isVisible(element))

    if (target === this._element && !shiftKey && stops.length) {
      event.preventDefault()
      stops[0].focus()
    } else if (shiftKey && target === stops[0]) {
      event.preventDefault()
      this._element.focus()
    } else if (!shiftKey && target === stops[stops.length - 1]) {
      // The browser goes on from the toggle
      this._element.focus()
    }
  }

  // Returns true when the key was used for a submenu.
  _handleSubmenuKeydown({ key, target }: KeyboardEvent): boolean {
    const element = target as HTMLElement
    const [openKey, closeKey] = isRTL() ? [ARROW_LEFT_KEY, ARROW_RIGHT_KEY] : [ARROW_RIGHT_KEY, ARROW_LEFT_KEY]

    if ([ENTER_KEY, SPACE_KEY, openKey].includes(key) && element.matches(SELECTOR_SUBMENU_TOGGLE)) {
      const wrapper = element.parentElement as HTMLElement
      const submenu = getSubmenu(wrapper)

      if (!submenu) {
        return false
      }

      this._openSubmenu(wrapper)
      this._getItems(submenu)[0]?.focus()
      return true
    }

    const submenu = element.closest<HTMLElement>(SELECTOR_SUBMENU_MENU)

    if (key === closeKey && submenu && this._submenus.has(submenu)) {
      this._closeSubmenu(submenu, true)
      return true
    }

    return false
  }

  static clearMenus(event: Event & { button?: number; key?: string; composedPath?: () => EventTarget[] }): void {
    if ((event as MouseEvent).button === RIGHT_MOUSE_BUTTON || (event.type === 'keyup' && (event as KeyboardEvent).key !== TAB_KEY)) {
      return
    }

    // The toggle was removed from the page, but its menu is still in `container`
    for (const context of movedMenus) {
      if (!context._element.isConnected) {
        context._floatingUi.stop()
        context._setHidden()
      }
    }

    for (const toggle of SelectorEngine.find(SELECTOR_DATA_TOGGLE_SHOWN)) {
      const context = Menu.getInstance(toggle)
      if (!context || context._config.autoClose === false) {
        continue
      }

      // A calendar or a list opened from a field in the menu works like the field itself
      if (isPopupEventInside(event, context._menu)) {
        continue
      }

      const composedPath = event.composedPath()
      const isMenuTarget = composedPath.includes(context._menu)
      if (composedPath.includes(context._element) || (context._config.autoClose === 'inside' && !isMenuTarget) || (context._config.autoClose === 'outside' && isMenuTarget)) {
        continue
      }

      // A click on the trigger of a submenu opens or closes that submenu only
      const submenuToggle = (event.target as Element).closest?.(SELECTOR_SUBMENU_TOGGLE)
      if (event.type === 'click' && submenuToggle && context._menu.contains(submenuToggle) && getSubmenu(submenuToggle.parentElement)) {
        continue
      }

      if (context._menu.contains(event.target as Node) && ((event.type === 'keyup' && (event as KeyboardEvent).key === TAB_KEY) || /input|select|option|textarea|form/i.test((event.target as HTMLElement).tagName))) {
        continue
      }

      const relatedTarget: RelatedTarget = { relatedTarget: context._element }

      if (event.type === 'click') {
        relatedTarget.clickEvent = event
      }

      context._completeHide(relatedTarget)
    }
  }

  static dataApiKeydownHandler(this: HTMLElement, event: KeyboardEvent): void {
    if (event.key === TAB_KEY) {
      const toggle = this.matches(SELECTOR_DATA_TOGGLE) ? this : openToggles.get(getRootMenu(this))
      if (toggle) {
        Menu.getInstance(toggle)?._handleContainerTab(event)
      }

      return
    }

    const isInput = /input|textarea/i.test((event.target as HTMLElement).tagName)
    const isEscapeEvent = event.key === ESCAPE_KEY
    const isUpOrDownEvent = [ARROW_UP_KEY, ARROW_DOWN_KEY].includes(event.key)
    const isSubmenuEvent = [ARROW_LEFT_KEY, ARROW_RIGHT_KEY, ENTER_KEY, SPACE_KEY].includes(event.key) && (event.target as Element).closest(SELECTOR_SUBMENU) !== null

    if (!isUpOrDownEvent && !isEscapeEvent && !isSubmenuEvent) {
      return
    }

    if (isInput && !isEscapeEvent) {
      return
    }

    // A key pressed in a submenu belongs to the menu the submenu is part of
    const menu = getRootMenu(this)

    const getToggleButton = menu.matches(SELECTOR_DATA_TOGGLE) ? menu : getToggle(menu)

    if (!getToggleButton) {
      return
    }

    const instance = Menu.getOrCreateInstance(getToggleButton)

    // Another component can use `.menu` next to a menu toggle, as the
    // combobox does; its keys must not open the menu beside it.
    if (menu !== getToggleButton && menu !== instance._menu) {
      return
    }

    if (isSubmenuEvent) {
      if (instance._handleSubmenuKeydown(event)) {
        event.preventDefault()
        event.stopPropagation()
      }

      return
    }

    if (isUpOrDownEvent) {
      event.preventDefault()
      event.stopPropagation()
      void instance.show()
      instance._selectMenuItem(event)
      return
    }

    // Keep the default action of Escape while the menu is closed: in a modal it
    // closes the `<dialog>`.
    if (instance._isShown()) {
      event.preventDefault()
      event.stopPropagation()

      // In a submenu Escape closes that level and goes back to its trigger
      const submenu = (event.target as Element).closest<HTMLElement>(SELECTOR_SUBMENU_MENU)
      if (submenu && instance._submenus.has(submenu)) {
        instance._closeSubmenu(submenu, true)
        return
      }

      void instance.hide()
      getToggleButton.focus()
    }
  }

  // A menu written open in the markup, as in a sidebar, has no instance until its
  // toggle is used: the first click on one of its submenus creates it. Delegated
  // listeners run in the capture phase, so the new listener of the menu still gets
  // this click and opens the submenu.
  static dataApiSubmenuHandler(event: DelegatedEvent<MouseEvent>): void {
    const parentMenu = event.delegateTarget.closest<HTMLElement>(SELECTOR_MENU)
    const menu = parentMenu && getRootMenu(parentMenu)
    const toggle = menu?.classList.contains(CLASS_NAME_SHOW) ? getToggle(menu) : null

    if (toggle) {
      Menu.getOrCreateInstance(toggle)
    }
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Menu.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

      if (typeof config !== 'string') {
        return
      }

      if (typeof data[config] === 'undefined') {
        throw new TypeError(`No method named "${config}"`)
      }

      data[config]()
    })
  }
}

EventHandler.on(document, EVENT_KEYDOWN_DATA_API, SELECTOR_DATA_TOGGLE, Menu.dataApiKeydownHandler)
EventHandler.on(document, EVENT_KEYDOWN_DATA_API, SELECTOR_MENU, Menu.dataApiKeydownHandler)
EventHandler.on(document, EVENT_CLICK_DATA_API, Menu.clearMenus)
EventHandler.on<MouseEvent>(document, EVENT_CLICK_DATA_API, SELECTOR_SUBMENU_TOGGLE, (event) => Menu.dataApiSubmenuHandler(event as DelegatedEvent<MouseEvent>))
EventHandler.on(document, EVENT_KEYUP_DATA_API, Menu.clearMenus)

registerPlugin(Menu, {
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      // Without the `:not(.disabled)` of SELECTOR_DATA_TOGGLE: a disabled link must not navigate either.
      selector: Manipulator.dataSelector('toggle', 'menu'),
      preventDefault: 'always',
      action: ({ trigger }) => void Menu.getOrCreateInstance(trigger).toggle(),
    },
  ],
})

defineJQueryPlugin(Menu)

export default Menu
export type { ComponentConfig as MenuConfig, ComponentConfigInput as MenuConfigInput }
