/**
 * --------------------------------------------------------------------------
 * Tabler signature.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import EventHandler from './bootstrap/dom/event-handler'
import type { DelegatedEvent } from './bootstrap/dom/event-handler'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'

// js-docs-start signature-types
type SignaturePoint = {
  x: number
  y: number
  /** Milliseconds since the stroke began; the line gets thinner where the pen moved fast */
  time: number
  /** Pen pressure from 0 to 1, or 0 when the device does not report it */
  pressure: number
}

type SignatureStroke = {
  /** A CSS color, or null for the text color of the pad, which follows the theme */
  color: string | null
  points: SignaturePoint[]
}
// js-docs-end signature-types

type ComponentConfig = {
  color: string | null
  minWidth: number
  maxWidth: number
  disabled: boolean
  type: string
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

type Segment = {
  from: { x: number; y: number }
  control: { x: number; y: number }
  to: { x: number; y: number }
  fromWidth: number
  toWidth: number
}

/**
 * Constants
 */

const NAME = 'signature'
const DATA_KEY = `bs.${NAME}`
const EVENT_KEY = `.${DATA_KEY}`

const EVENT_BEGIN = `begin${EVENT_KEY}`
const EVENT_END = `end${EVENT_KEY}`
const EVENT_CHANGE = `change${EVENT_KEY}`
const EVENT_CLICK = `click${EVENT_KEY}`
const EVENT_POINTERDOWN = `pointerdown${EVENT_KEY}`
const EVENT_POINTERMOVE = `pointermove${EVENT_KEY}`
const EVENT_POINTERUP = `pointerup${EVENT_KEY}`
const EVENT_POINTERCANCEL = `pointercancel${EVENT_KEY}`

const CLASS_NAME_DISABLED = 'disabled'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
const SELECTOR_ACTION = Manipulator.dataSelector(`${NAME}-action`)
const SELECTOR_CANVAS = 'canvas'
const SELECTOR_INPUT = 'input[type="hidden"]'

const TYPE_SVG = 'image/svg+xml'

// Points closer than this to the last one are dropped, so a slow hand does not make a jagged line
const MIN_DISTANCE = 3
// How much of the new speed goes into the running speed that sets the width
const VELOCITY_WEIGHT = 0.7
// The line on the canvas is drawn in steps of this length, each a bit thinner or thicker than the last
const STEP = 2

const Default: ComponentConfig = {
  color: null,
  minWidth: 0.5,
  maxWidth: 2.5,
  disabled: false,
  type: 'image/png',
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  color: '(string|null)',
  minWidth: 'number',
  maxWidth: 'number',
  disabled: 'boolean',
  type: 'string',
}

const round = (value: number): number => Math.round(value * 100) / 100

const escapeAttribute = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * Class definition
 */

class Signature extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _canvas: HTMLCanvasElement | null = null
  _context: CanvasRenderingContext2D | null = null
  _input: HTMLInputElement | null = null
  _strokes: SignatureStroke[] = []
  _image: HTMLImageElement | null = null
  _color: string | null = null
  // The stroke under the pen, the pointer that draws it, when it began and the widths at its points
  _current: SignatureStroke | null = null
  _pointer: number | null = null
  _started = 0
  _widths: number[] = []
  _resizeObserver: ResizeObserver | null = null
  _themeObserver: MutationObserver | null = null

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (!this._element) {
      return
    }

    const canvas = SelectorEngine.findOne(SELECTOR_CANVAS, this._element) as HTMLCanvasElement | null
    if (!canvas) {
      return
    }

    this._canvas = canvas
    this._context = canvas.getContext('2d')
    this._input = SelectorEngine.findOne(SELECTOR_INPUT, this._element) as HTMLInputElement | null
    this._color = this._config.color
    this._element.classList.toggle(CLASS_NAME_DISABLED, this._config.disabled)

    EventHandler.on(canvas, EVENT_POINTERDOWN, (event: PointerEvent) => this._begin(event))
    EventHandler.on(canvas, EVENT_POINTERMOVE, (event: PointerEvent) => this._move(event))
    EventHandler.on(canvas, EVENT_POINTERUP, (event: PointerEvent) => this._end(event))
    EventHandler.on(canvas, EVENT_POINTERCANCEL, (event: PointerEvent) => this._end(event))
    EventHandler.on(this._element, EVENT_CLICK, SELECTOR_ACTION, (event: DelegatedEvent) => this._action(event))

    // A canvas has a size in pixels of its own. It follows the size of the box, also when the
    // pad first shows in a dialog or a tab, and the drawing is put back after every change.
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._resize())
      this._resizeObserver.observe(canvas)
    }

    // Strokes with no color of their own are drawn in the text color, which changes with the theme
    if (typeof MutationObserver !== 'undefined') {
      this._themeObserver = new MutationObserver(() => this._draw())
      this._themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] })
    }

    this._resize()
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
  // js-docs-start signature-methods
  /** True when there is no stroke and no picture on the pad */
  isEmpty(): boolean {
    return this._strokes.length === 0 && !this._image
  }

  /** Removes every stroke and the picture set with `fromDataURL()` */
  clear(): void {
    if (this.isEmpty()) {
      return
    }

    this._strokes = []
    this._image = null
    this._current = null
    this._pointer = null
    this._changed()
  }

  /** Removes the last stroke */
  undo(): void {
    if (this._strokes.length === 0) {
      return
    }

    this._strokes.pop()
    this._current = null
    this._pointer = null
    this._changed()
  }

  /** Sets the color of the next strokes; null is the text color of the pad */
  setColor(color: string | null): void {
    this._color = color
  }

  /** The strokes as plain data, safe to store as JSON and to give back to `fromData()` */
  toData(): SignatureStroke[] {
    return this._strokes.map(({ color, points }) => ({ color, points: points.map((point) => ({ ...point })) }))
  }

  /** Replaces the drawing with strokes from `toData()` */
  fromData(strokes: SignatureStroke[]): void {
    this._strokes = strokes.map(({ color, points }) => ({ color: color ?? null, points: points.map((point) => ({ ...point })) }))
    this._image = null
    this._current = null
    this._pointer = null
    this._changed()
  }

  /** The drawing as an SVG document, in the size the pad has on the page */
  toSVG(): string {
    const { width, height } = this._size()
    const fallback = this._textColor()
    const parts: string[] = []

    if (this._image) {
      const { x, y, width: w, height: h } = this._imageBox(this._image, width, height)
      parts.push(`<image href="${escapeAttribute(this._image.src)}" x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}"/>`)
    }

    for (const stroke of this._strokes) {
      const color = escapeAttribute(stroke.color ?? fallback)
      const widths = this._strokeWidths(stroke.points)

      if (stroke.points.length === 1) {
        const [{ x, y }] = stroke.points
        parts.push(`<circle cx="${round(x)}" cy="${round(y)}" r="${round(widths[0] / 2)}" fill="${color}"/>`)
        continue
      }

      const paths = this._segments(stroke.points, widths).map(({ from, control, to, fromWidth, toWidth }) => `<path d="M${round(from.x)} ${round(from.y)}Q${round(control.x)} ${round(control.y)} ${round(to.x)} ${round(to.y)}" stroke-width="${round((fromWidth + toWidth) / 2)}"/>`)
      parts.push(`<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${paths.join('')}</g>`)
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(width)} ${round(height)}" width="${round(width)}" height="${round(height)}">${parts.join('')}</svg>`
  }

  /** The drawing as a data URL: a PNG by default, an SVG for `image/svg+xml`, or any type the canvas can write */
  toDataURL(type: string = this._config.type, quality?: number): string {
    if (type === TYPE_SVG) {
      return `data:${TYPE_SVG};charset=utf-8,${encodeURIComponent(this.toSVG())}`
    }

    return this._canvas?.toDataURL(type, quality) ?? ''
  }

  /** Shows a saved picture under the strokes, scaled to fit the pad. Resolves when it is drawn. */
  fromDataURL(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const image = new Image()
      image.addEventListener('load', () => {
        // A pad that was disposed while the picture loaded has nothing to draw on
        if (this._canvas) {
          this._strokes = []
          this._image = image
          this._changed()
        }

        resolve()
      })
      image.addEventListener('error', () => reject(new Error('Signature: the picture could not be loaded')))
      image.src = url
    })
  }

  /** Stops the pad from taking new strokes */
  disable(): void {
    this._setDisabled(true)
  }

  /** Lets the user draw again */
  enable(): void {
    this._setDisabled(false)
  }
  // js-docs-end signature-methods

  override dispose(): void {
    this._resizeObserver?.disconnect()
    this._resizeObserver = null
    this._themeObserver?.disconnect()
    this._themeObserver = null

    if (this._canvas) {
      EventHandler.off(this._canvas, EVENT_KEY)
    }

    this._canvas = null
    this._context = null
    this._input = null
    this._strokes = []
    this._image = null
    this._current = null
    this._pointer = null
    this._widths = []

    super.dispose()
  }

  // Private
  _action(event: DelegatedEvent): void {
    if (this._config.disabled) {
      return
    }

    const action = Manipulator.getDataAttribute(event.delegateTarget, `${NAME}-action`)

    if (action === 'clear') {
      this.clear()
    } else if (action === 'undo') {
      this.undo()
    }
  }

  _setDisabled(disabled: boolean): void {
    this._config.disabled = disabled
    this._element.classList.toggle(CLASS_NAME_DISABLED, disabled)

    if (disabled) {
      this._finish()
    }
  }

  _begin(event: PointerEvent): void {
    // One pointer draws at a time, and only the main button of a mouse does
    if (!this._canvas || this._config.disabled || this._pointer !== null || event.button !== 0) {
      return
    }

    const beginEvent = EventHandler.trigger(this._element, EVENT_BEGIN)
    if (beginEvent?.defaultPrevented) {
      return
    }

    event.preventDefault()
    this._pointer = event.pointerId
    this._started = event.timeStamp
    this._current = { color: this._color, points: [] }
    this._widths = []
    this._strokes.push(this._current)

    // The stroke goes on when the pointer leaves the canvas; a pointer that is already gone cannot be held
    try {
      this._canvas.setPointerCapture(event.pointerId)
    } catch {
      // Nothing to hold
    }

    this._add(event)
  }

  _move(event: PointerEvent): void {
    if (event.pointerId !== this._pointer) {
      return
    }

    // A fast hand makes more positions than the browser sends events for
    const events = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : []
    for (const coalesced of events.length > 0 ? events : [event]) {
      this._add(coalesced)
    }
  }

  _end(event: PointerEvent): void {
    if (event.pointerId !== this._pointer) {
      return
    }

    this._add(event, true)
    this._finish()
  }

  // Closes the stroke under the pen: draws its last part and tells the page
  _finish(): void {
    const stroke = this._current
    if (!stroke) {
      return
    }

    this._current = null
    this._pointer = null
    this._draw()
    this._sync()
    EventHandler.trigger(this._element, EVENT_END)
    EventHandler.trigger(this._element, EVENT_CHANGE, { empty: this.isEmpty() })
  }

  _add(event: PointerEvent, last = false): void {
    const stroke = this._current
    if (!this._canvas || !stroke) {
      return
    }

    const box = this._canvas.getBoundingClientRect()
    const point: SignaturePoint = {
      x: event.clientX - box.left - this._canvas.clientLeft,
      y: event.clientY - box.top - this._canvas.clientTop,
      time: Math.max(0, event.timeStamp - this._started),
      pressure: event.pointerType === 'pen' ? event.pressure : 0,
    }
    const { points } = stroke
    const previous = points[points.length - 1] as SignaturePoint | undefined

    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < (last ? 0.5 : MIN_DISTANCE)) {
      return
    }

    points.push(point)
    this._widths = this._strokeWidths(points)

    // Each new point fixes the part of the line before it, so only that part is drawn
    if (points.length > 1) {
      const segments = this._segments(points, this._widths)
      this._paint(stroke.color, [segments[points.length - 2]])
    }
  }

  // The width of the line at every point: from the pressure of a pen, or else thinner where the hand was fast
  _strokeWidths(points: SignaturePoint[]): number[] {
    const { minWidth, maxWidth } = this._config
    const widths: number[] = []
    let velocity = 0

    for (const [index, point] of points.entries()) {
      if (point.pressure > 0) {
        widths.push(minWidth + (maxWidth - minWidth) * point.pressure)
        continue
      }

      if (index === 0) {
        widths.push((minWidth + maxWidth) / 2)
        continue
      }

      const previous = points[index - 1]
      const elapsed = Math.max(1, point.time - previous.time)
      const speed = Math.hypot(point.x - previous.x, point.y - previous.y) / elapsed
      velocity = VELOCITY_WEIGHT * speed + (1 - VELOCITY_WEIGHT) * velocity
      widths.push(Math.max(maxWidth / (velocity + 1), minWidth))
    }

    return widths
  }

  // A smooth line through the points: one curve per point, from the middle of the gap before it
  // to the middle of the gap after it, with the point itself as the control point.
  _segments(points: SignaturePoint[], widths: number[]): Segment[] {
    const last = points.length - 1
    const knot = (index: number): { x: number; y: number; width: number } => {
      if (index <= 0 || index > last) {
        const point = points[index <= 0 ? 0 : last]
        return { x: point.x, y: point.y, width: widths[index <= 0 ? 0 : last] }
      }

      const before = points[index - 1]
      const after = points[index]
      return { x: (before.x + after.x) / 2, y: (before.y + after.y) / 2, width: (widths[index - 1] + widths[index]) / 2 }
    }

    return points.map((point, index) => {
      const from = knot(index)
      const to = knot(index + 1)
      return { from, control: point, to, fromWidth: from.width, toWidth: to.width }
    })
  }

  _paint(color: string | null, segments: Segment[]): void {
    const context = this._context
    if (!context) {
      return
    }

    context.strokeStyle = color ?? this._textColor()
    context.lineCap = 'round'
    context.lineJoin = 'round'

    for (const { from, control, to, fromWidth, toWidth } of segments) {
      const length = Math.hypot(control.x - from.x, control.y - from.y) + Math.hypot(to.x - control.x, to.y - control.y)
      const steps = Math.max(1, Math.ceil(length / STEP))
      let { x, y } = from

      for (let step = 1; step <= steps; step++) {
        const t = step / steps
        const u = 1 - t
        const nextX = u * u * from.x + 2 * u * t * control.x + t * t * to.x
        const nextY = u * u * from.y + 2 * u * t * control.y + t * t * to.y

        context.lineWidth = fromWidth + (toWidth - fromWidth) * (t - 0.5 / steps)
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(nextX, nextY)
        context.stroke()
        x = nextX
        y = nextY
      }
    }
  }

  // Draws everything again: the saved picture, then every stroke
  _draw(): void {
    const context = this._context
    if (!context || !this._canvas) {
      return
    }

    const { width, height } = this._size()
    context.clearRect(0, 0, width, height)

    if (this._image) {
      const box = this._imageBox(this._image, width, height)
      context.drawImage(this._image, box.x, box.y, box.width, box.height)
    }

    for (const stroke of this._strokes) {
      const widths = this._strokeWidths(stroke.points)

      if (stroke.points.length === 1) {
        const [{ x, y }] = stroke.points
        context.fillStyle = stroke.color ?? this._textColor()
        context.beginPath()
        context.arc(x, y, widths[0] / 2, 0, Math.PI * 2)
        context.fill()
        continue
      }

      // The last part of the stroke under the pen is not fixed yet
      const segments = this._segments(stroke.points, widths)
      this._paint(stroke.color, stroke === this._current ? segments.slice(0, -1) : segments)
    }
  }

  _resize(): void {
    const canvas = this._canvas
    if (!canvas || !this._context) {
      return
    }

    const ratio = Math.max(window.devicePixelRatio || 1, 1)
    const width = Math.round(canvas.clientWidth * ratio)
    const height = Math.round(canvas.clientHeight * ratio)

    // A hidden pad has no size; it keeps its pixels until it shows
    if (width === 0 || height === 0 || (canvas.width === width && canvas.height === height)) {
      return
    }

    canvas.width = width
    canvas.height = height
    this._context.setTransform(ratio, 0, 0, ratio, 0, 0)
    this._draw()
  }

  _size(): { width: number; height: number } {
    return { width: this._canvas?.clientWidth ?? 0, height: this._canvas?.clientHeight ?? 0 }
  }

  // Where a saved picture goes: as large as fits, in the middle, never larger than it is
  _imageBox(image: HTMLImageElement, width: number, height: number): { x: number; y: number; width: number; height: number } {
    const naturalWidth = image.naturalWidth || width
    const naturalHeight = image.naturalHeight || height
    const scale = Math.min(1, width / naturalWidth, height / naturalHeight) || 1
    const boxWidth = naturalWidth * scale
    const boxHeight = naturalHeight * scale

    return { x: (width - boxWidth) / 2, y: (height - boxHeight) / 2, width: boxWidth, height: boxHeight }
  }

  _textColor(): string {
    return this._canvas ? getComputedStyle(this._canvas).color : '#000'
  }

  // Writes the drawing to the hidden field, so it is sent with the form
  _sync(): void {
    if (!this._input) {
      return
    }

    // A picture from another site makes the canvas unreadable; the field is then left empty
    try {
      this._input.value = this.isEmpty() ? '' : this.toDataURL()
    } catch {
      this._input.value = ''
    }
  }

  _changed(): void {
    this._draw()
    this._sync()
    EventHandler.trigger(this._element, EVENT_CHANGE, { empty: this.isEmpty() })
  }
}

/**
 * Data API implementation
 */

// js-docs-start signature-init
registerPlugin(Signature, { selector: SELECTOR_DATA_TOGGLE })
// js-docs-end signature-init

export default Signature
export type { ComponentConfig as SignatureConfig, ComponentConfigInput as SignatureConfigInput, SignaturePoint, SignatureStroke }
