/**
 * --------------------------------------------------------------------------
 * Bootstrap tooltip.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import { arrow, autoPlacement, flip, offset, shift, type Boundary, type Middleware, type MiddlewareState, type Placement } from '@floating-ui/dom'
import BaseComponent from './base-component'
import EventHandler from './dom/event-handler'
import Manipulator from './dom/manipulator'
import FloatingUi, { type FloatingConfig } from './util/floating-ui'
import { defineJQueryPlugin, execute, findShadowRoot, getElement, getUID, isRTL, noop, resolved } from './util/index'
import { linkPopup } from './util/popup'
import { DefaultAllowlist } from './util/sanitizer'
import TemplateFactory from './util/template-factory'
import type { AllowList, ComponentConfig as BaseComponentConfig, JQueryCollectionLike, SanitizeFn } from './types'

/**
 * Constants
 */

const NAME = 'tooltip'
const DISALLOWED_ATTRIBUTES = new Set(['sanitize', 'allowList', 'sanitizeFn'])

const CLASS_NAME_FADE = 'fade'
const CLASS_NAME_SHOW = 'show'

const SELECTOR_TOOLTIP_INNER = '.tooltip-inner'
const SELECTOR_DIALOG = '.dialog'
// The components built on `<dialog>`, which open in the top layer
const SELECTOR_TOP_LAYER = `${SELECTOR_DIALOG}, .drawer`
const SELECTOR_DRAWER = ':is(.drawer, [class*=":drawer"])'

const PLACEMENT_AUTO = 'auto'

const EVENT_DIALOG_HIDE = 'hide.bs.dialog'
const EVENT_DRAWER_HIDE = 'hide.bs.drawer'

const TRIGGER_HOVER = 'hover'
const TRIGGER_FOCUS = 'focus'
const TRIGGER_CLICK = 'click'
const TRIGGER_MANUAL = 'manual'

const EVENT_HIDE = 'hide'
const EVENT_HIDDEN = 'hidden'
const EVENT_SHOW = 'show'
const EVENT_SHOWN = 'shown'
const EVENT_INSERTED = 'inserted'
const EVENT_CLICK = 'click'
const EVENT_FOCUSIN = 'focusin'
const EVENT_FOCUSOUT = 'focusout'
const EVENT_MOUSEENTER = 'mouseenter'
const EVENT_MOUSELEAVE = 'mouseleave'
const EVENT_KEYDOWN = 'keydown'

const ESCAPE_KEY = 'Escape'

type FloatingConfigFunction = (defaultConfig: FloatingConfig) => Partial<FloatingConfig>

export type TooltipDelay = number | { show: number; hide: number }
export type TooltipContent = string | HTMLElement | null | ((this: HTMLElement, element: HTMLElement) => string | HTMLElement | null)
// Keys are selectors inside the template, values the content for that slot
export type TooltipContentMap = Record<string, TooltipContent>
export type TooltipPlacement = string | ((this: Tooltip, tip: HTMLElement, element: HTMLElement) => string)

export type TooltipConfig = {
  allowList: AllowList
  animation: boolean
  // A string is Popper's `clippingParents`, kept for v5 markup and mapped to `clippingAncestors`.
  boundary: Exclude<Boundary, string> | string
  container: HTMLElement | string | false
  customClass: string | ((this: HTMLElement, element: HTMLElement) => string)
  delay: TooltipDelay
  fallbackPlacements: string[]
  // The Bootstrap 6 name of `positionConfig`; it wins when both are set.
  floatingConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  html: boolean
  offset: number[] | string | ((state: MiddlewareState, element: HTMLElement) => number[])
  placement: TooltipPlacement
  popperConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  positionConfig: Partial<FloatingConfig> | FloatingConfigFunction | null
  sanitize: boolean
  sanitizeFn: SanitizeFn | null
  selector: string | false
  template: string
  title: TooltipContent
  trigger: string
}

type ComponentConfig = TooltipConfig

export type TooltipConfigInput = Partial<TooltipConfig> & Record<string, unknown>

type ComponentConfigInput = TooltipConfigInput

const AttachmentMap: Record<string, string> = {
  AUTO: 'auto',
  TOP: 'top',
  RIGHT: isRTL() ? 'left' : 'right',
  BOTTOM: 'bottom',
  LEFT: isRTL() ? 'right' : 'left',
}

const Default: ComponentConfig = {
  allowList: DefaultAllowlist,
  animation: true,
  boundary: 'clippingParents',
  container: false,
  customClass: '',
  delay: 0,
  fallbackPlacements: ['top', 'right', 'bottom', 'left'],
  floatingConfig: null,
  html: false,
  offset: [0, 6],
  placement: 'top',
  popperConfig: null,
  positionConfig: null,
  sanitize: true,
  sanitizeFn: null,
  selector: false,
  template: '<div class="tooltip" role="tooltip">' + '<div class="tooltip-arrow"></div>' + '<div class="tooltip-inner"></div>' + '</div>',
  title: '',
  trigger: 'hover focus',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  allowList: 'object',
  animation: 'boolean',
  boundary: '(string|element)',
  container: '(string|element|boolean)',
  customClass: '(string|function)',
  delay: '(number|object)',
  fallbackPlacements: 'array',
  floatingConfig: '(null|object|function)',
  html: 'boolean',
  offset: '(array|string|function)',
  placement: '(string|function)',
  popperConfig: '(null|object|function)',
  positionConfig: '(null|object|function)',
  sanitize: 'boolean',
  sanitizeFn: '(null|function)',
  selector: '(string|boolean)',
  template: 'string',
  title: '(string|element|function)',
  trigger: 'string',
}

/**
 * Class definition
 */

class Tooltip extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _isEnabled: boolean
  _timeout: ReturnType<typeof setTimeout>
  _settleTimeout?: () => void
  _isHovered: boolean | null
  _activeTrigger: Record<string, boolean>
  _floatingUi: FloatingUi
  _templateFactory: TemplateFactory | null
  _newContent: TooltipContentMap | null
  tip: HTMLElement | null
  _hideDialogHandler: () => void
  _isHoverable: boolean
  _escapeHandler: (event: KeyboardEvent) => void
  _tipHandler: (event: Event) => void
  _titleObserver: MutationObserver | null

  constructor(element: HTMLElement | string, config?: ComponentConfigInput) {
    super(element, config)

    this._isEnabled = true
    this._timeout = 0
    this._isHovered = null
    this._activeTrigger = {}
    this._floatingUi = new FloatingUi()
    this._templateFactory = null
    this._newContent = null
    this._titleObserver = null

    this.tip = null
    this._hideDialogHandler = () => {
      if (this._element) {
        void this.hide()
      }
    }

    this._isHoverable = this._config.trigger.split(' ').includes(TRIGGER_HOVER)
    this._escapeHandler = (event: KeyboardEvent) => {
      if (event.key !== ESCAPE_KEY || !this._isShown()) {
        return
      }

      void this.hide()

      // Still shown when a listener prevented `hide`
      if (this._isShown()) {
        return
      }

      // One Escape closes one layer: without this the browser would also close the
      // `<dialog>` around the trigger, unless another dialog is open over it.
      const dialog = this._element.closest('dialog[open]')
      const focused = event.target instanceof Element ? event.target.closest('dialog[open]') : null
      if (dialog && (focused ?? dialog) === dialog) {
        event.preventDefault()
      }
    }
    this._tipHandler = (event: Event) => {
      const isEnter = event.type === 'mouseover'
      this._activeTrigger[TRIGGER_HOVER] = isEnter
      if (isEnter) {
        clearTimeout(this._timeout)
        this._settleTimeout?.()
        void this._enter()
      } else {
        void this._leave()
      }
    }

    this._setListeners()

    if (!this._config.selector) {
      this._fixTitle()
      this._titleObserver = new MutationObserver(() => this._updateTitle())
      this._titleObserver.observe(this._element, { attributeFilter: ['title'] })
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

  enable(): void {
    this._isEnabled = true
  }

  disable(): void {
    this._isEnabled = false
  }

  toggleEnabled(): void {
    this._isEnabled = !this._isEnabled
  }

  toggle(): Promise<void> | void {
    if (!this._isEnabled) {
      return resolved()
    }

    return this._isShown() ? this._leave() : this._enter()
  }

  dispose(): void {
    clearTimeout(this._timeout)
    this._settleTimeout?.()
    this._titleObserver?.disconnect()

    EventHandler.off(this._element.closest(SELECTOR_DIALOG), EVENT_DIALOG_HIDE, this._hideDialogHandler)
    EventHandler.off(this._element.closest(SELECTOR_DRAWER), EVENT_DRAWER_HIDE, this._hideDialogHandler)

    if (Manipulator.getAttribute(this._element, 'original-title')) {
      this._element.setAttribute('title', Manipulator.getAttribute(this._element, 'original-title') || '')
    }

    if (this._isShown() && 'ontouchstart' in document.documentElement) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.off(element, 'mouseover', noop)
      }
    }

    this._disposeFloatingUi()
    super.dispose()
  }

  show(): Promise<void> | void {
    if (this._element.style.display === 'none') {
      throw new Error('Please use show on visible elements')
    }

    if (!(this._isWithContent() && this._isEnabled)) {
      return resolved()
    }

    const showEvent = EventHandler.trigger(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_SHOW))
    const shadowRoot = findShadowRoot(this._element)
    const isInTheDom = (shadowRoot || this._element.ownerDocument.documentElement).contains(this._element)

    if (showEvent?.defaultPrevented || !isInTheDom) {
      return resolved()
    }

    this._disposeFloatingUi()

    const tip = this._getTipElement()!

    this._element.setAttribute('aria-describedby', tip.getAttribute('id')!)

    linkPopup(tip, this._element)

    const { container } = this._config

    if (!this._element.ownerDocument.documentElement.contains(this.tip)) {
      // `_configAfterMerge` resolved the container to an element
      ;(container as HTMLElement).append(tip)
      EventHandler.trigger(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_INSERTED))
    }

    this._createFloatingUi(tip)

    tip.classList.add(CLASS_NAME_SHOW)

    this._toggleTipListeners(tip, true)

    if ('ontouchstart' in document.documentElement) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.on(element, 'mouseover', noop)
      }
    }

    const complete = () => {
      EventHandler.trigger(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_SHOWN))

      if (this._isHovered === false) {
        void this._leave()
      }

      this._isHovered = false
    }

    return this._queueCallback(complete, this.tip!, this._isAnimated())
  }

  hide(): Promise<void> | void {
    if (!this._isShown()) {
      return resolved()
    }

    const hideEvent = EventHandler.trigger(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_HIDE))
    if (hideEvent?.defaultPrevented) {
      return resolved()
    }

    const tip = this._getTipElement()
    tip!.classList.remove(CLASS_NAME_SHOW)
    this._toggleTipListeners(tip, false)

    if ('ontouchstart' in document.documentElement) {
      for (const element of Array.from(document.body.children)) {
        EventHandler.off(element, 'mouseover', noop)
      }
    }

    this._activeTrigger[TRIGGER_CLICK] = false
    this._activeTrigger[TRIGGER_FOCUS] = false
    this._activeTrigger[TRIGGER_HOVER] = false
    this._isHovered = null

    const complete = () => {
      if (this._isWithActiveTrigger()) {
        return
      }

      if (!this._isHovered) {
        this._disposeFloatingUi()
      }

      this._element.removeAttribute('aria-describedby')
      EventHandler.trigger(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_HIDDEN))
    }

    return this._queueCallback(complete, this.tip!, this._isAnimated())
  }

  update(): void {
    this._floatingUi.update()
  }

  _isWithContent(): boolean {
    return Boolean(this._getTitle())
  }

  _getTipElement(): HTMLElement | null {
    if (!this.tip) {
      this.tip = this._createTipElement(this._newContent || this._getContentForTemplate())
    }

    return this.tip
  }

  _createTipElement(content: TooltipContentMap): HTMLElement | null {
    const tip = this._getTemplateFactory(content).toHtml() as HTMLElement

    if (!tip) {
      return null
    }

    tip.classList.remove(CLASS_NAME_FADE, CLASS_NAME_SHOW)
    tip.classList.add(`bs-${(this.constructor as typeof Tooltip).NAME}-auto`)

    if (this._isHoverable) {
      tip.classList.add(`bs-${(this.constructor as typeof Tooltip).NAME}-hoverable`)
      const { offset: configOffset } = this._config
      const distances = typeof configOffset === 'string' ? configOffset.split(',').map((value: string) => Number.parseInt(value, 10)) : configOffset
      if (Array.isArray(distances)) {
        tip.style.setProperty(`--tblr-${(this.constructor as typeof Tooltip).NAME}-bridge`, `${distances[1]}px`)
      }
    }

    const tipId = getUID((this.constructor as typeof Tooltip).NAME).toString()

    tip.setAttribute('id', tipId)

    if (this._isAnimated()) {
      tip.classList.add(CLASS_NAME_FADE)
    }

    return tip
  }

  setContent(content: TooltipContentMap): void {
    this._newContent = content
    if (this._isShown()) {
      this._disposeFloatingUi()
      void this.show()
    }
  }

  _getTemplateFactory(content: TooltipContentMap): TemplateFactory {
    if (this._templateFactory) {
      this._templateFactory.changeContent(content)
    } else {
      this._templateFactory = new TemplateFactory({
        ...this._config,
        content,
        extraClass: this._resolvePossibleFunction(this._config.customClass),
      })
    }

    return this._templateFactory
  }

  _getContentForTemplate(): TooltipContentMap {
    return {
      [SELECTOR_TOOLTIP_INNER]: this._getTitle(),
    }
  }

  _getTitle(): string | HTMLElement {
    return this._resolvePossibleFunction(this._config.title) || Manipulator.getAttribute(this._element, 'original-title') || ''
  }

  _initializeOnDelegatedTarget(event: Event & { delegateTarget?: HTMLElement }): Tooltip {
    const context = (this.constructor as typeof Tooltip).getOrCreateInstance(event.delegateTarget!, this._getDelegateConfig())
    context._isHoverable = this._isHoverable
    return context
  }

  _isAnimated(): boolean {
    return this._config.animation || (this.tip !== null && this.tip.classList.contains(CLASS_NAME_FADE))
  }

  _isShown(): boolean {
    return this.tip !== null && this.tip.classList.contains(CLASS_NAME_SHOW)
  }

  _createFloatingUi(tip: HTMLElement): void {
    const placement = execute(this._config.placement, [this, tip, this._element]) as string
    const attachment = AttachmentMap[placement.toUpperCase()]
    const arrowElement = this._getArrowElement(tip)

    this._floatingUi.calculate(this._element, tip, this._getFloatingConfig(attachment, tip), arrowElement)
  }

  _getArrowElement(tip: HTMLElement): HTMLElement | null {
    return tip.querySelector<HTMLElement>(`.${(this.constructor as typeof Tooltip).NAME}-arrow`)
  }

  _resolvePossibleFunction<T>(arg: T | ((this: HTMLElement, element: HTMLElement) => T)): T {
    return execute(arg, [this._element, this._element]) as T
  }

  _getFloatingConfig(attachment: string, tip: HTMLElement | null = null): FloatingConfig {
    const boundary = FloatingUi.getBoundary(this._config.boundary)
    const middleware: Middleware[] = [offset(FloatingUi.parseOffset(this._config.offset, this._element))]

    // Popper resolved `auto` inside its flip modifier, Floating UI has a
    // dedicated one and the two must not be combined.
    middleware.push(attachment === PLACEMENT_AUTO ? autoPlacement({ boundary }) : flip({ boundary, fallbackPlacements: this._config.fallbackPlacements as Placement[] }), shift({ boundary }))

    const arrowElement = tip ? this._getArrowElement(tip) : null

    if (arrowElement) {
      // The attribute has to land before the arrow is measured: the arrow swaps
      // its width and height between the vertical and horizontal placements.
      middleware.push(FloatingUi.setPlacement(tip!), arrow({ element: arrowElement }))
    }

    const defaultBsConfig: FloatingConfig = {
      // `auto` is not a Floating UI placement, `autoPlacement()` resolves it.
      placement: attachment === PLACEMENT_AUTO ? undefined : (attachment as Placement),
      middleware,
    }

    const positionConfig = execute(this._config.floatingConfig ?? this._config.positionConfig ?? this._config.popperConfig, [undefined, defaultBsConfig])
    return {
      ...defaultBsConfig,
      ...(typeof positionConfig === 'object' && positionConfig !== null ? positionConfig : {}),
    }
  }

  _setListeners(): void {
    const triggers = this._config.trigger.split(' ')

    for (const trigger of triggers) {
      if (trigger === 'click') {
        EventHandler.on(this._element, (this.constructor as typeof Tooltip).eventName(EVENT_CLICK), this._config.selector, (event: Event) => {
          const context = this._initializeOnDelegatedTarget(event)
          context._activeTrigger[TRIGGER_CLICK] = !(context._isShown() && context._activeTrigger[TRIGGER_CLICK])
          void context.toggle()
        })
      } else if (trigger !== TRIGGER_MANUAL) {
        const eventIn = trigger === TRIGGER_HOVER ? (this.constructor as typeof Tooltip).eventName(EVENT_MOUSEENTER) : (this.constructor as typeof Tooltip).eventName(EVENT_FOCUSIN)
        const eventOut = trigger === TRIGGER_HOVER ? (this.constructor as typeof Tooltip).eventName(EVENT_MOUSELEAVE) : (this.constructor as typeof Tooltip).eventName(EVENT_FOCUSOUT)

        EventHandler.on(this._element, eventIn, this._config.selector, (event: Event) => {
          const context = this._initializeOnDelegatedTarget(event)
          context._activeTrigger[event.type === 'focusin' ? TRIGGER_FOCUS : TRIGGER_HOVER] = true
          void context._enter()
        })
        EventHandler.on(this._element, eventOut, this._config.selector, (event: Event & { relatedTarget?: HTMLElement }) => {
          const context = this._initializeOnDelegatedTarget(event)
          context._activeTrigger[event.type === 'focusout' ? TRIGGER_FOCUS : TRIGGER_HOVER] = context._element.contains(event.relatedTarget as Node)

          void context._leave()
        })
      }
    }

    EventHandler.on(this._element.closest(SELECTOR_DIALOG), EVENT_DIALOG_HIDE, this._hideDialogHandler)
    EventHandler.on(this._element.closest(SELECTOR_DRAWER), EVENT_DRAWER_HIDE, this._hideDialogHandler)
  }

  _fixTitle(): void {
    const title = this._element.getAttribute('title')

    if (!title) {
      return
    }

    // The name taken from the previous title follows the new one
    const label = this._element.getAttribute('aria-label')
    if ((!label || label === this._element.getAttribute('data-bs-original-title')) && !this._element.textContent.trim()) {
      this._element.setAttribute('aria-label', title)
    }

    Manipulator.setDataAttribute(this._element, 'original-title', title)
    this._element.removeAttribute('title')
  }

  // A title set after the start, for example by a framework, replaces the first one
  _updateTitle(): void {
    if (!this._element?.getAttribute('title')) {
      return
    }

    this._fixTitle()

    if (!this.tip || this._newContent) {
      return
    }

    const title = this._getTitle()
    for (const [selector, content] of Object.entries(this._getContentForTemplate())) {
      if (content === title) {
        this._templateFactory!._setContent(this.tip, content, selector)
      }
    }

    this.update()
  }

  _enter(): Promise<void> {
    if (this._isShown() || this._isHovered) {
      this._isHovered = true
      return resolved()
    }

    this._isHovered = true

    return this._setTimeout(() => (this._isHovered ? this.show() : undefined), this._getDelay().show)
  }

  _leave(): Promise<void> {
    if (this._isWithActiveTrigger()) {
      return resolved()
    }

    this._isHovered = false

    return this._setTimeout(() => (!this._isHovered ? this.hide() : undefined), this._getDelay().hide)
  }

  _getDelay(): { show: number; hide: number } {
    const { delay } = this._config
    return typeof delay === 'number' ? { show: delay, hide: delay } : delay
  }

  _setTimeout(handler: () => Promise<void> | void, timeout: number): Promise<void> {
    clearTimeout(this._timeout)
    this._settleTimeout?.()

    return new Promise((resolve) => {
      this._settleTimeout = resolve
      this._timeout = setTimeout(() => {
        this._settleTimeout = undefined
        try {
          resolve(handler())
        } finally {
          resolve()
        }
      }, timeout)
    })
  }

  _isWithActiveTrigger(): boolean {
    return Object.values(this._activeTrigger).includes(true)
  }

  _getConfig(config?: ComponentConfigInput): ComponentConfig {
    const dataAttributes = Manipulator.getDataAttributes(this._element)

    for (const dataAttribute of Object.keys(dataAttributes)) {
      if (DISALLOWED_ATTRIBUTES.has(dataAttribute)) {
        delete dataAttributes[dataAttribute]
      }
    }

    let merged: Record<string, unknown> = {
      ...dataAttributes,
      ...(typeof config === 'object' && config ? config : {}),
    }
    merged = this._mergeConfigObj(merged)
    merged = this._configAfterMerge(merged as ComponentConfig)
    this._typeCheckConfig(merged)
    return merged as ComponentConfig
  }

  _configAfterMerge(config: ComponentConfig): ComponentConfig {
    // A dialog or a drawer is a `<dialog>` in the top layer: a tip on `<body>` would be under it
    config.container = config.container === false ? (this._element.closest<HTMLElement>(SELECTOR_TOP_LAYER) ?? document.body) : (getElement(config.container) as HTMLElement)

    if (typeof config.delay === 'number') {
      config.delay = {
        show: config.delay,
        hide: config.delay,
      }
    }

    // Numbers are accepted at runtime (`data-bs-title="42"`) even though the type says string
    const raw = config as Record<string, unknown>
    if (typeof raw.title === 'number') {
      raw.title = raw.title.toString()
    }

    if (typeof raw.content === 'number') {
      raw.content = raw.content.toString()
    }

    return config
  }

  _getDelegateConfig(): ComponentConfigInput {
    const config: Record<string, unknown> = {}
    const defaults = (this.constructor as typeof Tooltip).Default as Record<string, unknown>

    for (const [key, value] of Object.entries(this._config)) {
      if (defaults[key] !== value) {
        config[key] = value
      }
    }

    config.selector = false
    config.trigger = 'manual'

    return config
  }

  _toggleTipListeners(tip: HTMLElement | null, add: boolean): void {
    const method = add ? 'on' : 'off'
    const eventName = (name: string) => (this.constructor as typeof Tooltip).eventName(name)

    if (add) {
      this._element.ownerDocument.addEventListener(EVENT_KEYDOWN, this._escapeHandler, true)
    } else {
      this._element.ownerDocument.removeEventListener(EVENT_KEYDOWN, this._escapeHandler, true)
    }

    if (tip && this._isHoverable) {
      EventHandler[method](tip, eventName(EVENT_MOUSEENTER), this._tipHandler)
      EventHandler[method](tip, eventName(EVENT_MOUSELEAVE), this._tipHandler)
    }
  }

  _disposeFloatingUi(): void {
    this._toggleTipListeners(this.tip, false)
    this._floatingUi.stop()

    if (this.tip) {
      this.tip.remove()
      this.tip = null
    }
  }

  static jQueryInterface(this: JQueryCollectionLike, config?: unknown): unknown {
    return this.each(function (this: HTMLElement) {
      const data = Tooltip.getOrCreateInstance(this, config as BaseComponentConfig) as unknown as Record<string, (arg?: unknown) => unknown>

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

defineJQueryPlugin(Tooltip)

export default Tooltip
