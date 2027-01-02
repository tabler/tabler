/**
 * --------------------------------------------------------------------------
 * Bootstrap tab.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { registerPlugin } from './util/component-functions'
import { enableHashTarget } from './util/hash-target'
import { defineJQueryPlugin, getNextActiveElement, isDisabled, isVisible, noop, resolved, settle } from './util/index'
import type { JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

const NAME = 'tab'
const DATA_KEY = 'bs.tab'
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_HIDE = `hide${EVENT_KEY}`
const EVENT_HIDDEN = `hidden${EVENT_KEY}`
const EVENT_SHOW = `show${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_CLICK_DATA_API = `click${EVENT_KEY}`
const EVENT_KEYDOWN = `keydown${EVENT_KEY}`

const ARROW_LEFT_KEY = 'ArrowLeft'
const ARROW_RIGHT_KEY = 'ArrowRight'
const ARROW_UP_KEY = 'ArrowUp'
const ARROW_DOWN_KEY = 'ArrowDown'
const HOME_KEY = 'Home'
const END_KEY = 'End'

const CLASS_NAME_ACTIVE = 'active'
const CLASS_NAME_FADE = 'fade'
const CLASS_NAME_SHOW = 'show'

const SELECTOR_MENU_TOGGLE = Manipulator.dataSelector('toggle', 'menu')
const SELECTOR_MENU = '.menu'
const SELECTOR_NAV_OVERFLOW_TOGGLE = '.nav-overflow-toggle'
const SELECTOR_NAV_OVERFLOW_MENU = '.nav-overflow-menu'
const NOT_SELECTOR_MENU_TOGGLE = `:not(${SELECTOR_MENU_TOGGLE})`

const SELECTOR_TAB_PANEL = '.list-group, .nav, [role="tablist"]'
const SELECTOR_OUTER = '.nav-item, .list-group-item'
const SELECTOR_INNER = `.nav-link${NOT_SELECTOR_MENU_TOGGLE}, .list-group-item${NOT_SELECTOR_MENU_TOGGLE}, [role="tab"]${NOT_SELECTOR_MENU_TOGGLE}`
const SELECTOR_DATA_TOGGLE = `:is(${['tab', 'pill', 'list'].map((name) => Manipulator.dataSelector('toggle', name)).join(', ')})`
const SELECTOR_INNER_ELEM = `${SELECTOR_INNER}, ${SELECTOR_DATA_TOGGLE}`

const SELECTOR_DATA_TOGGLE_ACTIVE = `.${CLASS_NAME_ACTIVE}${SELECTOR_DATA_TOGGLE}`

class Tab extends BaseComponent {
  _parent: HTMLElement | null

  constructor(element: HTMLElement | string) {
    super(element)
    this._parent = this._element.closest(SELECTOR_TAB_PANEL)

    if (!this._parent) {
      return
    }

    this._setInitialAttributes(this._parent, this._getChildren())

    EventHandler.on(this._element, EVENT_KEYDOWN, (event: KeyboardEvent) => this._keydown(event))
  }

  static get NAME(): string {
    return NAME
  }

  show(): Promise<void> | void {
    const innerElem = this._element
    if (this._elemIsActive(innerElem)) {
      return resolved()
    }

    const active = this._getActiveElem()

    const hideEvent = active ? EventHandler.trigger(active, EVENT_HIDE, { relatedTarget: innerElem }) : null

    const showEvent = EventHandler.trigger(innerElem, EVENT_SHOW, { relatedTarget: active })

    if (showEvent?.defaultPrevented || hideEvent?.defaultPrevented) {
      return resolved()
    }

    return settle([this._deactivate(active, innerElem), this._activate(innerElem, active)])
  }

  _activate(element: HTMLElement | null, relatedElem?: HTMLElement | null): Promise<void> {
    if (!element) {
      return resolved()
    }

    element.classList.add(CLASS_NAME_ACTIVE)

    const panelTransition = this._activate(SelectorEngine.getElementFromSelector(element))

    const complete = () => {
      if (element.getAttribute('role') !== 'tab') {
        element.classList.add(CLASS_NAME_SHOW)
        return this._queueCallback(noop, element, element.classList.contains(CLASS_NAME_FADE))
      }

      element.removeAttribute('tabindex')
      element.setAttribute('aria-selected', 'true')
      this._toggleMenu(element, true)
      EventHandler.trigger(element, EVENT_SHOWN, {
        relatedTarget: relatedElem,
      })
    }

    return settle([panelTransition, this._queueCallback(complete, element, element.classList.contains(CLASS_NAME_FADE))])
  }

  _deactivate(element: HTMLElement | null, relatedElem?: HTMLElement | null): Promise<void> {
    if (!element) {
      return resolved()
    }

    element.classList.remove(CLASS_NAME_ACTIVE)
    element.blur()

    const panelTransition = this._deactivate(SelectorEngine.getElementFromSelector(element))

    const complete = () => {
      if (element.getAttribute('role') !== 'tab') {
        element.classList.remove(CLASS_NAME_SHOW)
        return
      }

      element.setAttribute('aria-selected', 'false')
      element.setAttribute('tabindex', '-1')
      this._toggleMenu(element, false)
      EventHandler.trigger(element, EVENT_HIDDEN, { relatedTarget: relatedElem })
    }

    return settle([panelTransition, this._queueCallback(complete, element, element.classList.contains(CLASS_NAME_FADE))])
  }

  _keydown(event: KeyboardEvent): void {
    if (![ARROW_LEFT_KEY, ARROW_RIGHT_KEY, ARROW_UP_KEY, ARROW_DOWN_KEY, HOME_KEY, END_KEY].includes(event.key)) {
      return
    }

    event.stopPropagation()
    event.preventDefault()

    const children = this._getChildren().filter((element) => !isDisabled(element) && isVisible(element))
    let nextActiveElement: HTMLElement | undefined

    if ([HOME_KEY, END_KEY].includes(event.key)) {
      nextActiveElement = children[event.key === HOME_KEY ? 0 : children.length - 1]
    } else {
      const isNext = [ARROW_RIGHT_KEY, ARROW_DOWN_KEY].includes(event.key)
      nextActiveElement = getNextActiveElement<HTMLElement>(children, event.target as HTMLElement, isNext, true)
    }

    if (nextActiveElement) {
      nextActiveElement.focus({ preventScroll: true })
      void Tab.getOrCreateInstance(nextActiveElement).show()
    }
  }

  _getChildren(): HTMLElement[] {
    // The More button of a nav-overflow and the copies in its menu are not tabs
    return SelectorEngine.find(SELECTOR_INNER_ELEM, this._parent!).filter((child) => !child.matches(SELECTOR_NAV_OVERFLOW_TOGGLE) && !child.closest(SELECTOR_NAV_OVERFLOW_MENU))
  }

  _getActiveElem(): HTMLElement | null {
    return this._getChildren().find((child) => this._elemIsActive(child)) || null
  }

  _setInitialAttributes(parent: HTMLElement, children: HTMLElement[]): void {
    this._setAttributeIfNotExists(parent, 'role', 'tablist')

    for (const child of children) {
      this._setInitialAttributesOnChild(child)
    }
  }

  _setInitialAttributesOnChild(child: HTMLElement): void {
    child = this._getInnerElement(child)!
    const isActive = this._elemIsActive(child)
    const outerElem = this._getOuterElement(child)
    child.setAttribute('aria-selected', String(isActive))

    if (outerElem !== child) {
      this._setAttributeIfNotExists(outerElem, 'role', 'presentation')
    }

    if (!isActive) {
      child.setAttribute('tabindex', '-1')
    }

    this._setAttributeIfNotExists(child, 'role', 'tab')

    this._setInitialAttributesOnTargetPanel(child)
  }

  _setInitialAttributesOnTargetPanel(child: HTMLElement): void {
    const target = SelectorEngine.getElementFromSelector(child)

    if (!target) {
      return
    }

    this._setAttributeIfNotExists(target, 'role', 'tabpanel')

    if (child.id) {
      this._setAttributeIfNotExists(target, 'aria-labelledby', `${child.id}`)
    }
  }

  _toggleMenu(element: HTMLElement, open: boolean): void {
    const outerElem = this._getOuterElement(element)
    if (!SelectorEngine.findOne(SELECTOR_MENU_TOGGLE, outerElem)) {
      return
    }

    const toggle = (selector: string, className: string) => {
      const el = SelectorEngine.findOne(selector, outerElem)
      if (el) {
        el.classList.toggle(className, open)
      }
    }

    toggle(SELECTOR_MENU_TOGGLE, CLASS_NAME_ACTIVE)
    toggle(SELECTOR_MENU, CLASS_NAME_SHOW)
    outerElem.setAttribute('aria-expanded', String(open))
  }

  _setAttributeIfNotExists(element: HTMLElement, attribute: string, value: string): void {
    if (!element.hasAttribute(attribute)) {
      element.setAttribute(attribute, value)
    }
  }

  _elemIsActive(elem: HTMLElement): boolean {
    return elem.classList.contains(CLASS_NAME_ACTIVE)
  }

  _getInnerElement(elem: HTMLElement): HTMLElement | null {
    return elem.matches(SELECTOR_INNER_ELEM) ? elem : SelectorEngine.findOne(SELECTOR_INNER_ELEM, elem)
  }

  _getOuterElement(elem: HTMLElement): HTMLElement {
    return elem.closest(SELECTOR_OUTER) || elem
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Tab.getOrCreateInstance(this) as unknown as Record<string, (arg?: unknown) => unknown>

      if (typeof config !== 'string') {
        return
      }

      if (data[config] === undefined || config.startsWith('_') || config === 'constructor') {
        throw new TypeError(`No method named "${config}"`)
      }

      data[config]()
    })
  }
}

registerPlugin(Tab, {
  selector: SELECTOR_DATA_TOGGLE_ACTIVE,
  when: 'load',
  triggers: [
    {
      event: EVENT_CLICK_DATA_API,
      selector: SELECTOR_DATA_TOGGLE,
      action: ({ trigger }) => void Tab.getOrCreateInstance(trigger).show(),
    },
  ],
})

const getTabOfPane = (pane: HTMLElement): HTMLElement | null =>
  // The copies in the menu of a nav-overflow are not tabs
  SelectorEngine.find(SELECTOR_DATA_TOGGLE).find((tab) => !tab.closest(SELECTOR_NAV_OVERFLOW_MENU) && SelectorEngine.getElementFromSelector(tab) === pane) ?? null

// Put `data-bs-hash` on the tab pane
enableHashTarget({
  matches: (element) => getTabOfPane(element) !== null,
  getTrigger: getTabOfPane,
  async open(_element, tab) {
    await Tab.getOrCreateInstance(tab!).show()
    return tab!.classList.contains(CLASS_NAME_ACTIVE)
  },
})

defineJQueryPlugin(Tab)

export default Tab
