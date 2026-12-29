/**
 * --------------------------------------------------------------------------
 * Bootstrap scrollspy.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import SelectorEngine from './dom/selector-engine'
import { registerPlugin } from './util/component-functions'
import { defineJQueryPlugin, getElement, isDisabled, isVisible, parseSelector } from './util/index'
import type { ComponentConfig as BaseComponentConfig, JQueryCollectionLike } from './types'
import Manipulator from './dom/manipulator'

type ComponentConfig = {
  offset: number | null
  rootMargin: string
  smoothScroll: boolean
  target: HTMLElement | null
  threshold: number[]
  topMargin: string | number | null
}

type ComponentConfigInput = Partial<Omit<ComponentConfig, 'target' | 'threshold'>> & { target?: HTMLElement | string | null; threshold?: number[] | string } & Record<string, unknown>

const NAME = 'scrollspy'
const DATA_KEY = 'bs.scrollspy'
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_ACTIVATE = `activate${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_SCROLL = `scroll${EVENT_KEY}`
const EVENT_RESIZE = `resize${EVENT_KEY}`

const CLASS_NAME_DROPDOWN_ITEM = 'dropdown-item'
const CLASS_NAME_ACTIVE = 'active'

const SELECTOR_DATA_SPY = Manipulator.dataSelector('spy', 'scroll')
const SELECTOR_TARGET_LINKS = '[href]'
const SELECTOR_NAV_LIST_GROUP = '.nav, .list-group'
const SELECTOR_NAV_LINKS = '.nav-link'
const SELECTOR_NAV_ITEMS = '.nav-item'
const SELECTOR_LIST_ITEMS = '.list-group-item'
const SELECTOR_LINK_ITEMS = `${SELECTOR_NAV_LINKS}, ${SELECTOR_NAV_ITEMS} > ${SELECTOR_NAV_LINKS}, ${SELECTOR_LIST_ITEMS}`
const SELECTOR_DROPDOWN = '.dropdown'
const SELECTOR_DROPDOWN_TOGGLE = '.dropdown-toggle'

const Default: ComponentConfig = {
  offset: null,
  rootMargin: '0px 0px -25%',
  smoothScroll: false,
  target: null,
  threshold: [0.1, 0.5, 1],
  // Position of the activation line, measured from the top of the scroll root:
  // `12%` of its height or `96px`, for example below a sticky navbar. The active
  // section is the last one whose top reached the line. When it is set, `offset`,
  // `rootMargin` and `threshold` are not used.
  topMargin: null,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  offset: '(number|null)',
  rootMargin: 'string',
  smoothScroll: 'boolean',
  target: 'element',
  threshold: 'array',
  topMargin: '(string|number|null)',
}

class ScrollSpy extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _targetLinks: Map<string, HTMLElement>
  _observableSections: Map<string, HTMLElement>
  _rootElement: HTMLElement | null
  _activeTarget: HTMLElement | null
  _observer: IntersectionObserver | null
  _lineHandler: (() => void) | null
  _lineFrame: number | null
  _previousScrollData: {
    visibleEntryTop: number
    parentScrollTop: number
  }

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._targetLinks = new Map()
    this._observableSections = new Map()
    this._rootElement = getComputedStyle(this._element).overflowY === 'visible' ? null : this._element
    this._activeTarget = null
    this._observer = null
    this._lineHandler = null
    this._lineFrame = null
    this._previousScrollData = {
      visibleEntryTop: 0,
      parentScrollTop: 0,
    }
    this.refresh()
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

  refresh(): void {
    this._initializeTargetsAndObservables()
    this._maybeEnableSmoothScroll()

    if (this._config.topMargin !== null) {
      this._watchLine()
      return
    }

    if (this._observer) {
      this._observer.disconnect()
    } else {
      this._observer = this._getNewObserver()
    }

    for (const section of this._observableSections.values()) {
      this._observer.observe(section)
    }
  }

  dispose(): void {
    this._observer?.disconnect()
    this._unwatchLine()
    super.dispose()
  }

  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    config.target = getElement(config.target) || document.body

    config.rootMargin = config.offset ? `${config.offset}px 0px -30%` : config.rootMargin

    const threshold: unknown = config.threshold
    if (typeof threshold === 'string') {
      config.threshold = threshold.split(',').map((value: string) => Number.parseFloat(value))
    }

    return config
  }

  _maybeEnableSmoothScroll(): void {
    if (!this._config.smoothScroll) {
      return
    }

    EventHandler.off(this._config.target, EVENT_CLICK)

    EventHandler.on(this._config.target, EVENT_CLICK, SELECTOR_TARGET_LINKS, (event: Event) => {
      const observableSection = this._observableSections.get((event.target as HTMLAnchorElement).hash)
      if (observableSection) {
        event.preventDefault()
        const root = this._rootElement || window
        const height = observableSection.offsetTop - this._element.offsetTop
        if ('scrollTo' in root) {
          root.scrollTo({ top: height, behavior: 'smooth' })
          return
        }

        ;(root as HTMLElement).scrollTop = height
      }
    })
  }

  _getNewObserver(): IntersectionObserver {
    const options: IntersectionObserverInit = {
      root: this._rootElement,
      threshold: this._config.threshold,
      rootMargin: this._config.rootMargin,
    }

    return new IntersectionObserver((entries) => this._observerCallback(entries), options)
  }

  _observerCallback(entries: IntersectionObserverEntry[]): void {
    const targetElement = (entry: IntersectionObserverEntry) => this._targetLinks.get(`#${entry.target.id}`)
    const activate = (entry: IntersectionObserverEntry) => {
      this._previousScrollData.visibleEntryTop = (entry.target as HTMLElement).offsetTop
      this._process(targetElement(entry)!)
    }

    const parentScrollTop = (this._rootElement || document.documentElement).scrollTop
    const userScrollsDown = parentScrollTop >= this._previousScrollData.parentScrollTop
    this._previousScrollData.parentScrollTop = parentScrollTop

    for (const entry of entries) {
      if (!entry.isIntersecting) {
        this._activeTarget = null
        this._clearActiveClass(targetElement(entry)!)

        continue
      }

      const entryIsLowerThanPrevious = (entry.target as HTMLElement).offsetTop >= this._previousScrollData.visibleEntryTop
      if (userScrollsDown && entryIsLowerThanPrevious) {
        activate(entry)
        if (!parentScrollTop) {
          return
        }

        continue
      }

      if (!userScrollsDown && !entryIsLowerThanPrevious) {
        activate(entry)
      }
    }
  }

  // Activation line (`topMargin`)

  _watchLine(): void {
    if (!this._lineHandler) {
      this._lineHandler = () => {
        this._lineFrame ??= requestAnimationFrame(() => {
          this._lineFrame = null
          this._activateAtLine()
        })
      }

      EventHandler.on(this._rootElement || document, EVENT_SCROLL, this._lineHandler)
      EventHandler.on(window, EVENT_RESIZE, this._lineHandler)
    }

    this._lineHandler()
  }

  _unwatchLine(): void {
    if (!this._lineHandler) {
      return
    }

    EventHandler.off(this._rootElement || document, EVENT_SCROLL, this._lineHandler)
    EventHandler.off(window, EVENT_RESIZE, this._lineHandler)
    this._lineHandler = null

    if (this._lineFrame !== null) {
      cancelAnimationFrame(this._lineFrame)
      this._lineFrame = null
    }
  }

  _activateAtLine(): void {
    const sections = [...this._observableSections.values()].map((element) => ({ element, top: element.getBoundingClientRect().top })).sort((a, b) => a.top - b.top)

    if (sections.length === 0) {
      return
    }

    const { scrollTop, scrollHeight, clientHeight } = this._rootElement || document.documentElement
    const maxScroll = scrollHeight - clientHeight
    const line = this._getLinePosition()
    // Scroll position at which each section reaches the line
    const triggers = sections.map(({ top }) => top + scrollTop - line)
    // One pixel of tolerance, because scroll positions are rounded
    let active = Math.max(triggers.filter((trigger) => trigger <= scrollTop + 1).length - 1, 0)

    // The last sections of a page can be too short to reach the line. They share
    // the scroll that is left after the last section that does reach it.
    const lastReachable = Math.max(triggers.filter((trigger) => trigger <= maxScroll + 1).length - 1, 0)
    if (maxScroll > 0 && active === lastReachable && lastReachable < sections.length - 1) {
      const start = Math.min(Math.max(triggers[lastReachable], 0), maxScroll)
      const progress = Math.max(scrollTop - start, 0) / Math.max(maxScroll - start, 1)
      const count = sections.length - lastReachable
      active += Math.min(Math.floor(progress * count), count - 1)
    }

    this._process(this._targetLinks.get(`#${sections[active].element.id}`)!)
  }

  // Distance of the line from the top of the viewport, in pixels
  _getLinePosition(): number {
    const topMargin = String(this._config.topMargin)
    const value = Number.parseFloat(topMargin) || 0
    const rootTop = this._rootElement ? this._rootElement.getBoundingClientRect().top + this._rootElement.clientTop : 0
    const { clientHeight } = this._rootElement || document.documentElement

    return rootTop + (topMargin.trim().endsWith('%') ? (value / 100) * clientHeight : value)
  }

  _initializeTargetsAndObservables(): void {
    this._targetLinks = new Map()
    this._observableSections = new Map()

    const targetLinks = SelectorEngine.find(SELECTOR_TARGET_LINKS, this._config.target as HTMLElement)

    for (const anchor of targetLinks) {
      if (!(anchor as HTMLAnchorElement).hash || isDisabled(anchor)) {
        continue
      }

      const observableSection = SelectorEngine.findOne(parseSelector(decodeURI((anchor as HTMLAnchorElement).hash)), this._element)

      if (isVisible(observableSection!)) {
        this._targetLinks.set(decodeURI((anchor as HTMLAnchorElement).hash), anchor)
        this._observableSections.set((anchor as HTMLAnchorElement).hash, observableSection!)
      }
    }
  }

  _process(target: HTMLElement): void {
    if (this._activeTarget === target) {
      return
    }

    this._clearActiveClass(this._config.target as HTMLElement)
    this._activeTarget = target
    target.classList.add(CLASS_NAME_ACTIVE)
    this._activateParents(target)

    EventHandler.trigger(this._element, EVENT_ACTIVATE, { relatedTarget: target })
  }

  _activateParents(target: HTMLElement): void {
    if (target.classList.contains(CLASS_NAME_DROPDOWN_ITEM)) {
      SelectorEngine.findOne(SELECTOR_DROPDOWN_TOGGLE, target.closest(SELECTOR_DROPDOWN)!)!.classList.add(CLASS_NAME_ACTIVE)
      return
    }

    for (const listGroup of SelectorEngine.parents(target, SELECTOR_NAV_LIST_GROUP)) {
      for (const item of SelectorEngine.prev(listGroup, SELECTOR_LINK_ITEMS)) {
        item.classList.add(CLASS_NAME_ACTIVE)
      }
    }
  }

  _clearActiveClass(parent: HTMLElement): void {
    parent.classList.remove(CLASS_NAME_ACTIVE)

    const activeNodes = SelectorEngine.find(`${SELECTOR_TARGET_LINKS}.${CLASS_NAME_ACTIVE}`, parent)
    for (const node of activeNodes) {
      node.classList.remove(CLASS_NAME_ACTIVE)
    }
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = ScrollSpy.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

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

registerPlugin(ScrollSpy, { selector: SELECTOR_DATA_SPY, when: 'load' })

defineJQueryPlugin(ScrollSpy)

export default ScrollSpy
export type { ComponentConfig as ScrollSpyConfig, ComponentConfigInput as ScrollSpyConfigInput }
