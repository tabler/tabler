/**
 * --------------------------------------------------------------------------
 * Tabler rail.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import Manipulator from './bootstrap/dom/manipulator'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'
import railLayout from './util/rail-layout'
import type { RailLine, RailRow, RailRowLayout } from './util/rail-layout'

/**
 * Constants
 */

const NAME = 'rail'

const CLASS_NAME_ITEM = 'rail-item'
const CLASS_NAME_CELL = 'rail-cell'
const CLASS_NAME_LINES = 'rail-lines'
const CLASS_NAME_LINES_REST = 'rail-lines-rest'
const CLASS_NAME_NODE = 'rail-node'
const CLASS_NAME_NODE_CONTENT = 'rail-node-content'
const CLASS_NAME_LINE = 'rail-line'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)
const SELECTOR_ITEM = `.${CLASS_NAME_ITEM}`
const SELECTOR_CELL = `:scope > .${CLASS_NAME_CELL}`
const SELECTOR_NODE = `:scope > .${CLASS_NAME_NODE}`

// Declared in scss/ui/_rail.scss, where they get the `--tblr-` prefix at build time.
const CSS_VAR_LANES = '--tblr-rail-lanes'
const CSS_VAR_LANE = '--tblr-rail-lane'
const CSS_VAR_COLOR = '--tblr-rail-color'
const CSS_VAR_NODE_COLOR = '--tblr-rail-node-color'

const NODE_VARIANTS = ['hollow', 'lg']
// `done` is how a row looks without a state, so it has no class
const STATES = ['current', 'upcoming']
const LINE_STYLES = ['dashed']
// A colour is the name of a custom property (`green` is `--tblr-green`), so
// nothing else than a name is let through.
const COLOR_NAME = /^[a-z][a-z0-9-]*$/
const SVG_NS = 'http://www.w3.org/2000/svg'

// The part of a row with the node is two units high, with the node in the
// middle, and one unit wide for every lane. CSS stretches it to the real size.
const NODE_Y = 1
const NODE_ZONE_HEIGHT = 2

/**
 * Helpers
 */

const laneX = (lane: number): number => lane + 0.5

// A line between two lanes leaves and arrives upright
const curve = (from: number, to: number, y: number): string => {
  const end = y + NODE_Y
  return from === to ? `M${laneX(from)} ${y}V${end}` : `M${laneX(from)} ${y}C${laneX(from)} ${y + 0.6} ${laneX(to)} ${y + 0.4} ${laneX(to)} ${end}`
}

const words = (value: string | null): string[] => (value ?? '').split(/\s+/).filter(Boolean)

const readRow = (item: HTMLElement): RailRow => {
  const parents = Manipulator.getAttribute(item, 'rail-parents')
  const lane = Manipulator.getAttribute(item, 'rail-lane')

  return {
    id: Manipulator.getAttribute(item, 'rail-id'),
    parents: parents === null ? null : words(parents),
    lane: lane === null || lane.trim() === '' ? null : Number(lane),
  }
}

const readColor = (item: HTMLElement): string | null => {
  const color = Manipulator.getAttribute(item, 'rail-color')
  return color !== null && COLOR_NAME.test(color) ? color : null
}

type RowStyle = {
  // Name of the colour: `green` for `--tblr-green`
  color: string | null
  state: string | null
  line: string | null
}

const hasContent = (node: HTMLElement): boolean => node.childElementCount > 0 || (node.textContent ?? '').trim() !== ''

const oneOf = (value: string | null, allowed: string[]): string | null => (value !== null && allowed.includes(value) ? value : null)

// A row styles its own node and the line that leads to it
const readStyle = (item: HTMLElement): RowStyle => ({
  color: readColor(item),
  state: oneOf(Manipulator.getAttribute(item, 'rail-state'), STATES),
  line: oneOf(Manipulator.getAttribute(item, 'rail-line'), LINE_STYLES),
})

/**
 * Class definition
 */

class Rail extends BaseComponent {
  declare _element: HTMLElement
  // The cells this instance added, as opposed to the ones written in the markup
  _created = new WeakSet<HTMLElement>()
  // The nodes this instance added. A node written in the markup holds content, so it is kept.
  _nodes = new WeakSet<HTMLElement>()
  // What the element had before, to put it back on dispose
  _lanes = ''

  constructor(element: ElementSelector) {
    super(element)

    if (!this._element) {
      return
    }

    this._lanes = this._element.style.getPropertyValue(CSS_VAR_LANES)
    this.update()
  }

  // Getters
  static get NAME(): string {
    return NAME
  }

  // Public
  /** Draws the rail again. Call it after rows were added, removed or changed. */
  update(): void {
    const items = this._getItems()
    const { lanes, rows, warnings } = railLayout(items.map((item) => readRow(item)))
    const styles = items.map((item) => readStyle(item))

    for (const warning of warnings) {
      console.warn(`Tabler rail: ${warning}`)
    }

    this._element.style.setProperty(CSS_VAR_LANES, String(lanes))

    items.forEach((item, index) => {
      this._renderCell(item, rows[index], styles[index], styles, lanes)
    })
  }

  dispose(): void {
    for (const item of this._getItems()) {
      const cell = item.querySelector<HTMLElement>(SELECTOR_CELL)

      if (cell && this._created.has(cell)) {
        cell.remove()
      } else if (cell) {
        const node = cell.querySelector<HTMLElement>(SELECTOR_NODE)

        if (node && !this._nodes.has(node)) {
          this._styleNode(node, [], null)
          cell.replaceChildren(node)
        } else {
          cell.replaceChildren()
        }

        cell.style.removeProperty(CSS_VAR_LANE)
      }
    }

    if (this._lanes) {
      this._element.style.setProperty(CSS_VAR_LANES, this._lanes)
    } else {
      this._element.style.removeProperty(CSS_VAR_LANES)
    }

    super.dispose()
  }

  // Private
  // The rows of this rail, without the rows of a rail nested in it
  _getItems(): HTMLElement[] {
    return [...this._element.querySelectorAll<HTMLElement>(SELECTOR_ITEM)].filter((item) => item.closest(SELECTOR_DATA_TOGGLE) === this._element)
  }

  _getCell(item: HTMLElement): HTMLElement {
    const existing = item.querySelector<HTMLElement>(SELECTOR_CELL)
    if (existing) {
      return existing
    }

    const cell = document.createElement(item.tagName === 'TR' ? 'td' : 'span')
    cell.className = CLASS_NAME_CELL
    this._created.add(cell)
    item.prepend(cell)

    return cell
  }

  // The node of a row: the one written in the cell, with an icon, an avatar or
  // a number in it, or a new empty one
  _getNode(cell: HTMLElement): HTMLElement {
    const existing = cell.querySelector<HTMLElement>(SELECTOR_NODE)
    if (existing && !this._nodes.has(existing)) {
      return existing
    }

    const node = document.createElement('span')
    node.className = CLASS_NAME_NODE
    this._nodes.add(node)

    return node
  }

  // Sets the classes and the colour of a node, and takes away the ones it no longer has
  _styleNode(node: HTMLElement, modifiers: string[], color: string | null): void {
    for (const modifier of [...NODE_VARIANTS, ...STATES]) {
      node.classList.toggle(`${CLASS_NAME_NODE}-${modifier}`, modifiers.includes(modifier))
    }

    if (color) {
      node.style.setProperty(CSS_VAR_COLOR, `var(--tblr-${color})`)
      // What is written in the node has to be readable on that colour
      node.style.setProperty(CSS_VAR_NODE_COLOR, `var(--tblr-${color}-fg)`)
    } else {
      node.style.removeProperty(CSS_VAR_COLOR)
      node.style.removeProperty(CSS_VAR_NODE_COLOR)
    }
  }

  _renderCell(item: HTMLElement, row: RailRowLayout, style: RowStyle, styles: RowStyle[], lanes: number): void {
    const cell = this._getCell(item)
    const node = this._getNode(cell)
    const modifiers = words(Manipulator.getAttribute(item, 'rail-node')).filter((variant) => NODE_VARIANTS.includes(variant))
    if (style.state) {
      modifiers.push(style.state)
    }

    // A row that is still to come is drawn in the muted colour, whatever its own colour is
    this._styleNode(node, modifiers, style.state === 'upcoming' ? null : style.color)
    node.classList.toggle(CLASS_NAME_NODE_CONTENT, hasContent(node))

    const path = (line: RailLine, d: string): SVGPathElement => {
      const element = document.createElementNS(SVG_NS, 'path')
      element.setAttribute('d', d)

      const { color, state, line: lineStyle } = styles[line.row]
      const classes = [state === 'upcoming' && `${CLASS_NAME_LINE}-upcoming`, lineStyle && `${CLASS_NAME_LINE}-${lineStyle}`].filter(Boolean)
      if (classes.length > 0) {
        element.setAttribute('class', classes.join(' '))
      }

      if (color && state !== 'upcoming') {
        element.style.setProperty(CSS_VAR_COLOR, `var(--tblr-${color})`)
      }

      return element
    }

    const svg = (className: string, height: number, paths: SVGPathElement[]): SVGSVGElement => {
      const element = document.createElementNS(SVG_NS, 'svg')
      element.setAttribute('class', className)
      element.setAttribute('viewBox', `0 0 ${lanes} ${height}`)
      element.setAttribute('preserveAspectRatio', 'none')
      element.setAttribute('focusable', 'false')
      element.append(...paths)

      return element
    }

    // The lines that only pass go first, so the lines of the node are drawn over them
    const nodeZone = svg(CLASS_NAME_LINES, NODE_ZONE_HEIGHT, [...row.through.map((line) => path(line, `M${laneX(line.lane)} 0V${NODE_ZONE_HEIGHT}`)), ...row.in.map((line) => path(line, curve(line.lane, row.lane, 0))), ...row.out.map((line) => path(line, curve(row.lane, line.lane, NODE_Y)))])

    // Below the node the lines only go straight down, however tall the row is
    const rest = svg(
      `${CLASS_NAME_LINES} ${CLASS_NAME_LINES_REST}`,
      1,
      [...row.through, ...row.out].map((line) => path(line, `M${laneX(line.lane)} 0V1`)),
    )

    cell.setAttribute('aria-hidden', 'true')
    cell.style.setProperty(CSS_VAR_LANE, String(row.lane))
    cell.replaceChildren(nodeZone, rest, node)
  }
}

/**
 * Data API implementation
 */

// js-docs-start rail-init
registerPlugin(Rail, { selector: SELECTOR_DATA_TOGGLE, when: 'ready' })
// js-docs-end rail-init

export default Rail
