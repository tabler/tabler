/**
 * --------------------------------------------------------------------------
 * Tabler tour.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import { arrow, autoPlacement, flip, offset as offsetMiddleware, shift, type Alignment, type Middleware, type Placement } from '@floating-ui/dom'
import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'
import FloatingUi, { type FloatingConfig } from './bootstrap/util/floating-ui'
import FocusTrap from './bootstrap/util/focustrap'
import { registerPlugin } from './bootstrap/util/component-functions'
import { isRTL, isVisible } from './bootstrap/util/index'
import { prefersReducedMotion } from './util/prefers-reduced-motion'
import type { ElementSelector } from './bootstrap/types'

// js-docs-start tour-step
type TourStep = {
  /** The element to point at: a selector or the element. Leave it out for a step in the middle of the screen. */
  element?: string | Element | null
  title?: string
  content?: string
  /** top, bottom, start, end or auto, with an optional -start or -end */
  placement?: string
}
// js-docs-end tour-step

type ComponentConfig = {
  steps: TourStep[] | null
  placement: string
  padding: number
  offset: number
  backdrop: boolean | 'static'
  keyboard: boolean
  scroll: boolean
  progress: boolean
  labelNext: string
  labelPrevious: string
  labelDone: string
  labelClose: string
  labelProgress: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type ResolvedStep = {
  target: HTMLElement | null
  title: string
  content: string
  placement: string
}

/**
 * Constants
 */

const NAME = 'tour'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_START = `start${EVENT_KEY}`
const EVENT_STEP = `step${EVENT_KEY}`
const EVENT_SHOWN = `shown${EVENT_KEY}`
const EVENT_END = `end${EVENT_KEY}`
const EVENT_ENDED = `ended${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_KEYDOWN = `keydown${EVENT_KEY}`

const CLASS_NAME_CENTERED = 'tour-popover-centered'
const CLASS_NAME_SHOW = 'show'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
const SELECTOR_STEP = Manipulator.dataSelector(`${NAME}-step`)
const SELECTOR_ACTION = Manipulator.dataSelector(`${NAME}-action`)

const Default: ComponentConfig = {
  steps: null,
  placement: 'bottom',
  padding: 8,
  offset: 12,
  backdrop: true,
  keyboard: true,
  scroll: true,
  progress: true,
  labelNext: 'Next',
  labelPrevious: 'Previous',
  labelDone: 'Done',
  labelClose: 'Close',
  labelProgress: '{current} of {total}',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  steps: '(array|null)',
  placement: 'string',
  padding: 'number',
  offset: 'number',
  backdrop: '(boolean|string)',
  keyboard: 'boolean',
  scroll: 'boolean',
  progress: 'boolean',
  labelNext: 'string',
  labelPrevious: 'string',
  labelDone: 'string',
  labelClose: 'string',
  labelProgress: 'string',
}

// The CSS `zoom` in effect on an element; 1 where the browser cannot tell
const cssZoom = (element: Element): number => (element as Element & { currentCSSZoom?: number }).currentCSSZoom || 1

// Floating UI measures the popover and its arrow in their own pixels and everything else in viewport
// pixels. Under a CSS `zoom` the two differ, so the popover's size is brought to viewport pixels
// before the position is worked out, and the result is scaled back at the end (`zoomResult`).
const zoomRects: Middleware = {
  name: 'tourZoomRects',
  fn: ({ elements, rects, middlewareData }) => {
    const zoom = cssZoom(elements.floating)
    if (zoom === 1 || middlewareData.tourZoomRects) {
      return {}
    }

    const { reference, floating } = rects
    return { data: { zoom }, reset: { rects: { reference, floating: { ...floating, width: floating.width * zoom, height: floating.height * zoom } } } }
  },
}

// `arrow()` mixes the two units, so under a zoom the arrow is worked out here
const zoomArrow = (element: HTMLElement, padding: number): Middleware => {
  const middleware = arrow({ element, padding })

  return {
    ...middleware,
    fn: (state) => {
      const zoom = cssZoom(state.elements.floating)
      if (zoom === 1) {
        return middleware.fn(state)
      }

      const { placement, rects } = state
      const axis = /^(top|bottom)/.test(placement) ? 'x' : 'y'
      const length = axis === 'x' ? 'width' : 'height'
      const size = element.getBoundingClientRect()[length]
      const middle = rects.reference[axis] + rects.reference[length] / 2 - state[axis] - size / 2
      const edge = padding * zoom

      return { data: { [axis]: Math.max(edge, Math.min(middle, rects.floating[length] - size - edge)) / zoom } }
    },
  }
}

const zoomResult: Middleware = {
  name: 'tourZoomResult',
  fn: ({ elements, x, y }) => {
    const zoom = cssZoom(elements.floating)
    return { x: x / zoom, y: y / zoom }
  },
}

// Only one tour runs at a time
const state: { running: Tour | null } = { running: null }
let uid = 0

/**
 * Class definition
 */

class Tour extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _steps: ResolvedStep[] = []
  _index = -1
  _backdrop: HTMLElement | null = null
  _highlight: HTMLElement | null = null
  _popover: HTMLElement | null = null
  _floatingUi = new FloatingUi()
  _focustrap: FocusTrap | null = null
  _observer: ResizeObserver | null = null
  _returnFocus: HTMLElement | null = null
  _frame = 0

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)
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

  // Public
  // js-docs-start tour-methods
  /** Starts the tour, at the first step or at the given one (from 0) */
  start(index = 0): void {
    if (!this._element || this.isActive()) {
      return
    }

    const steps = this._resolveSteps()
    if (steps.length === 0) {
      return
    }

    // A handler of `end` can keep the other tour open. Then this one does not start.
    state.running?.end()
    if (state.running?.isActive()) {
      return
    }

    const startEvent = EventHandler.trigger(this._element, EVENT_START)
    if (startEvent?.defaultPrevented) {
      return
    }

    state.running = this

    this._steps = steps
    this._returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    this._build()

    if (!this._show(Math.min(Math.max(0, Math.trunc(index) || 0), steps.length - 1))) {
      this._teardown()
    }
  }

  /** Goes to the next step; on the last one it ends the tour */
  next(): void {
    if (!this.isActive()) {
      return
    }

    if (this._index >= this._steps.length - 1) {
      this._finish(true)
    } else {
      this._show(this._index + 1)
    }
  }

  previous(): void {
    if (this.isActive() && this._index > 0) {
      this._show(this._index - 1)
    }
  }

  /** Goes to a step, counted from 0 */
  goTo(index: number): void {
    if (this.isActive() && index >= 0 && index < this._steps.length) {
      this._show(Math.trunc(index))
    }
  }

  /** Ends the tour before its last step */
  end(): void {
    this._finish(false)
  }

  isActive(): boolean {
    return this._popover !== null
  }
  // js-docs-end tour-methods

  override dispose(): void {
    this._teardown()
    super.dispose()
  }

  // Private
  // The steps come from the `steps` option, or from the elements marked as steps: inside this
  // element, or on the whole page when this element is a trigger with no steps inside (a button
  // that only starts the tour).
  _resolveSteps(): ResolvedStep[] {
    const { steps, placement } = this._config

    if (steps) {
      const resolved: ResolvedStep[] = []

      for (const step of steps) {
        let target: HTMLElement | null = null

        if (step.element) {
          const found = typeof step.element === 'string' ? SelectorEngine.findOne(step.element) : step.element
          // A step whose element is missing or hidden is left out
          if (!(found instanceof HTMLElement) || !isVisible(found)) {
            continue
          }

          target = found
        }

        resolved.push({ target, title: step.title ?? '', content: step.content ?? '', placement: step.placement ?? placement })
      }

      return resolved
    }

    let elements = SelectorEngine.find(SELECTOR_STEP, this._element)
    if (elements.length === 0 && this._element.matches(SELECTOR_DATA_TOGGLE)) {
      elements = SelectorEngine.find(SELECTOR_STEP)
    }

    const order = (element: HTMLElement): number => Number(Manipulator.getAttribute(element, `${NAME}-step`)) || 0

    return elements
      .filter((element) => isVisible(element))
      .map((element, position) => ({ element, position }))
      .sort((a, b) => order(a.element) - order(b.element) || a.position - b.position)
      .map(({ element }) => ({
        target: element,
        title: Manipulator.getAttribute(element, `${NAME}-title`) ?? '',
        content: Manipulator.getAttribute(element, `${NAME}-content`) ?? '',
        placement: Manipulator.getAttribute(element, `${NAME}-placement`) ?? placement,
      }))
  }

  _build(): void {
    const id = `tour-${++uid}`
    const { labelClose, labelPrevious, backdrop } = this._config

    const backdropElement = document.createElement('div')
    backdropElement.className = 'tour-backdrop'

    const highlight = document.createElement('div')
    highlight.className = 'tour-highlight'

    const popover = document.createElement('div')
    popover.className = 'popover tour-popover bs-popover-auto'
    popover.setAttribute('role', 'dialog')
    popover.setAttribute('aria-modal', 'true')
    popover.setAttribute('aria-labelledby', `${id}-title`)
    popover.setAttribute('aria-describedby', `${id}-content`)
    popover.tabIndex = -1
    popover.innerHTML = `
      <div class="popover-arrow"></div>
      <div class="popover-header tour-header">
        <span class="tour-title" id="${id}-title" aria-live="polite"></span>
        <button type="button" class="btn-close tour-close" data-bs-tour-action="end"></button>
      </div>
      <div class="popover-body tour-content" id="${id}-content" aria-live="polite"></div>
      <div class="tour-footer">
        <span class="tour-progress"></span>
        <div class="tour-actions">
          <button type="button" class="btn btn-sm" data-bs-tour-action="previous"></button>
          <button type="button" class="btn btn-sm btn-primary" data-bs-tour-action="next"></button>
        </div>
      </div>`

    SelectorEngine.findOne('.tour-close', popover)?.setAttribute('aria-label', labelClose)
    const previous = SelectorEngine.findOne(`${Manipulator.dataSelector(`${NAME}-action`, 'previous')}`, popover)
    if (previous) {
      previous.textContent = labelPrevious
    }

    document.body.append(backdropElement, highlight, popover)

    this._backdrop = backdropElement
    this._highlight = highlight
    this._popover = popover

    EventHandler.on(popover, EVENT_CLICK, SELECTOR_ACTION, (event: Event & { delegateTarget: HTMLElement }) => {
      const action = Manipulator.getAttribute(event.delegateTarget, `${NAME}-action`)

      if (action === 'next') {
        this.next()
      } else if (action === 'previous') {
        this.previous()
      } else if (action === 'end') {
        this.end()
      }
    })

    EventHandler.on(backdropElement, EVENT_CLICK, () => {
      if (backdrop === true) {
        this.end()
      }
    })

    EventHandler.on(document, EVENT_KEYDOWN, this._onKeydown)

    window.addEventListener('resize', this._update)
    // Captured, so that a scroll inside any container moves the highlight too
    document.addEventListener('scroll', this._update, true)

    this._observer = new ResizeObserver(this._update)
    this._focustrap = new FocusTrap({ trapElement: popover })
    this._focustrap.activate()
  }

  // An arrow function, so the same one can be taken off again
  _onKeydown = (event: KeyboardEvent): void => {
    if (!this._config.keyboard || event.defaultPrevented) {
      return
    }

    const forward = isRTL() ? 'ArrowLeft' : 'ArrowRight'
    const backward = isRTL() ? 'ArrowRight' : 'ArrowLeft'

    if (event.key === 'Escape') {
      event.preventDefault()
      this.end()
    } else if (event.key === forward) {
      event.preventDefault()
      this.next()
    } else if (event.key === backward) {
      event.preventDefault()
      this.previous()
    }
  }

  _show(index: number): boolean {
    const step = this._steps[index]
    const popover = this._popover
    if (!step || !popover) {
      return false
    }

    const stepEvent = EventHandler.trigger(this._element, EVENT_STEP, { index, from: this._index, relatedTarget: step.target })
    if (stepEvent?.defaultPrevented) {
      return false
    }

    const { labelNext, labelDone, labelProgress, progress, scroll } = this._config
    const total = this._steps.length
    const last = index === total - 1

    this._index = index

    const title = SelectorEngine.findOne('.tour-title', popover)
    const content = SelectorEngine.findOne('.tour-content', popover)
    const progressElement = SelectorEngine.findOne('.tour-progress', popover)
    const previous = SelectorEngine.findOne(Manipulator.dataSelector(`${NAME}-action`, 'previous'), popover)
    const next = SelectorEngine.findOne(Manipulator.dataSelector(`${NAME}-action`, 'next'), popover)

    if (title) {
      title.textContent = step.title
    }

    if (content) {
      content.textContent = step.content
      content.hidden = step.content === ''
    }

    if (progressElement) {
      progressElement.textContent = progress && total > 1 ? labelProgress.replace('{current}', String(index + 1)).replace('{total}', String(total)) : ''
    }

    if (previous) {
      previous.hidden = index === 0
    }

    if (next) {
      next.textContent = last ? labelDone : labelNext
    }

    this._observer?.disconnect()
    this._floatingUi.stop()

    popover.classList.toggle(CLASS_NAME_CENTERED, !step.target)
    popover.classList.add(CLASS_NAME_SHOW)

    if (step.target) {
      if (scroll) {
        step.target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      }

      this._observer?.observe(step.target)
      // The page around it can change too: a banner that closes, a picture that loads
      this._observer?.observe(document.body)
      this._floatingUi.calculate(step.target, popover, this._getFloatingConfig(step.placement, popover), SelectorEngine.findOne('.popover-arrow', popover))
    } else {
      popover.removeAttribute('style')
      popover.removeAttribute('data-popper-placement')
    }

    this._place()
    ;(next ?? popover).focus({ preventScroll: true })

    EventHandler.trigger(this._element, EVENT_SHOWN, { index, relatedTarget: step.target })
    return true
  }

  // `start` and `end` follow the reading direction
  _getFloatingConfig(placement: string, popover: HTMLElement): FloatingConfig {
    const [side = 'bottom', align] = placement.split('-')
    const sides: Record<string, string> = { start: isRTL() ? 'right' : 'left', end: isRTL() ? 'left' : 'right' }
    const { padding, offset } = this._config
    const auto = side === 'auto'
    const arrowElement = SelectorEngine.findOne('.popover-arrow', popover)

    return {
      // `auto` is not a Floating UI placement, `autoPlacement()` resolves it
      placement: auto ? undefined : ([sides[side] ?? side, align].filter(Boolean).join('-') as Placement),
      strategy: 'fixed',
      middleware: [
        zoomRects,
        offsetMiddleware(({ elements }) => (padding + offset) * cssZoom(elements.floating)),
        auto ? autoPlacement({ alignment: (align as Alignment | undefined) ?? null }) : flip(),
        shift({ padding: 8 }),
        // The arrow is measured with the styles of the placement it ends up in
        FloatingUi.setPlacement(popover),
        arrowElement && zoomArrow(arrowElement, 8),
        zoomResult,
      ].filter((middleware) => middleware !== null),
    }
  }

  _update = (): void => {
    cancelAnimationFrame(this._frame)
    this._frame = requestAnimationFrame(() => this._place())
  }

  // Puts the highlight over the element of the step. With no element it has no size and sits in
  // the middle, so its shadow covers the whole page.
  _place(): void {
    const highlight = this._highlight
    const target = this._steps[this._index]?.target
    if (!highlight) {
      return
    }

    if (!target) {
      Object.assign(highlight.style, { top: '50%', left: '50%', width: '0px', height: '0px' })
      return
    }

    const { padding } = this._config
    const rect = target.getBoundingClientRect()
    const zoom = cssZoom(highlight)

    Object.assign(highlight.style, {
      top: `${rect.top / zoom - padding}px`,
      left: `${rect.left / zoom - padding}px`,
      width: `${rect.width / zoom + 2 * padding}px`,
      height: `${rect.height / zoom + 2 * padding}px`,
    })

    this._floatingUi.update()
  }

  _finish(completed: boolean): void {
    if (!this.isActive()) {
      return
    }

    const index = this._index
    const endEvent = EventHandler.trigger(this._element, EVENT_END, { index, completed })
    if (endEvent?.defaultPrevented) {
      return
    }

    const returnFocus = this._returnFocus
    this._teardown()
    returnFocus?.focus({ preventScroll: true })

    EventHandler.trigger(this._element, EVENT_ENDED, { index, completed })
  }

  _teardown(): void {
    cancelAnimationFrame(this._frame)
    window.removeEventListener('resize', this._update)
    document.removeEventListener('scroll', this._update, true)
    EventHandler.off(document, EVENT_KEYDOWN, this._onKeydown)

    this._observer?.disconnect()
    this._observer = null
    this._focustrap?.deactivate()
    this._focustrap = null
    this._floatingUi.stop()

    for (const element of [this._backdrop, this._highlight, this._popover]) {
      if (element) {
        EventHandler.off(element, EVENT_KEY)
        element.remove()
      }
    }

    this._backdrop = null
    this._highlight = null
    this._popover = null
    this._steps = []
    this._index = -1
    this._returnFocus = null

    if (state.running === this) {
      state.running = null
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start tour-init
registerPlugin(Tour, {
  triggers: [
    {
      event: `click${EVENT_KEY}.data-api`,
      selector: SELECTOR_DATA_TOGGLE,
      // A `<button>` without a type would submit the form
      preventDefault: 'always',
      // `data-bs-target` names the area with the steps; without it the trigger stands for the whole page
      targets: (trigger) => (SelectorEngine.getSelectorFromElement(trigger) ? SelectorEngine.getMultipleElementsFromSelector(trigger) : [trigger]),
      action: ({ target }) => {
        if (target) {
          Tour.getOrCreateInstance(target).start()
        }
      },
    },
  ],
})
// js-docs-end tour-init

export default Tour
export type { ComponentConfig as TourConfig, ComponentConfigInput as TourConfigInput, TourStep }
