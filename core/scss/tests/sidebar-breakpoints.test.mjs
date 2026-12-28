import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function compileWith(config) {
  const { css } = compileString(`@use 'tabler'${config ? ` with (${config})` : ''};`, { loadPaths: [scssDir, 'node_modules'] })
  return postcss.parse(css)
}

const mediaOf = (rule) => (rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null)
const declares = (rule, prop, value) => rule.nodes.some((node) => node.type === 'decl' && node.prop === prop && node.value === value)

// A plain `.sidebar` shares the selector of the breakpoint it expands at.
const SIDEBAR = /^\.sidebar(?:\.sidebar-expand(-[a-z]+)?|:is\(\.sidebar-expand(-[a-z]+)?, :not\(\[class\*=sidebar-expand\]\)\))$/

/** infix → the media query the sidebar is a fixed column in */
function expandedSidebars(root) {
  const found = new Map()
  root.walkRules((rule) => {
    const match = rule.selector.match(SIDEBAR)
    if (match && declares(rule, 'width', 'var(--sidebar-width)')) found.set(match[1] ?? match[2] ?? '', mediaOf(rule))
  })
  return found
}

/** infix → the media query the sidebar is a drawer in */
function drawerSidebars(root) {
  const found = new Map()
  root.walkRules((rule) => {
    const match = rule.selector.match(SIDEBAR)
    if (match && declares(rule, '--sidebar-drawer', '1')) found.set(match[1] ?? match[2] ?? '', mediaOf(rule))
  })
  return found
}

/** The infix whose selector also matches a `.sidebar` with no `sidebar-expand-*` class. */
function defaultInfix(root) {
  let infix
  root.walkRules((rule) => {
    const match = rule.selector.match(SIDEBAR)
    if (match && match[2] !== undefined && declares(rule, 'width', 'var(--sidebar-width)')) infix = match[2]
    if (match && rule.selector.includes(':is(.sidebar-expand,') && declares(rule, 'width', 'var(--sidebar-width)')) infix = ''
  })
  return infix
}

function selectorsMatching(root, pattern) {
  const selectors = []
  root.walkRules((rule) => {
    if (pattern.test(rule.selector)) selectors.push(rule.selector)
  })
  return selectors
}

describe('$sidebar-breakpoints', () => {
  it('generates the fixed sidebar for every breakpoint by default', () => {
    expect(expandedSidebars(compileWith())).toEqual(
      new Map([
        ['-sm', '(min-width: 576px)'],
        ['-md', '(min-width: 768px)'],
        ['-lg', '(min-width: 992px)'],
        ['-xl', '(min-width: 1200px)'],
        ['-xxl', '(min-width: 1400px)'],
        ['', null],
      ]),
    )
  })

  it('makes the sidebar a drawer below each breakpoint, and never for .sidebar-expand', () => {
    expect(drawerSidebars(compileWith())).toEqual(
      new Map([
        ['-sm', '(max-width: 575.98px)'],
        ['-md', '(max-width: 767.98px)'],
        ['-lg', '(max-width: 991.98px)'],
        ['-xl', '(max-width: 1199.98px)'],
        ['-xxl', '(max-width: 1399.98px)'],
      ]),
    )
  })

  it('generates the sidebar only for the listed breakpoints', () => {
    const root = compileWith('$sidebar-breakpoints: (xs, lg)')
    expect(expandedSidebars(root)).toEqual(
      new Map([
        ['-lg', '(min-width: 992px)'],
        ['', null],
      ]),
    )
    expect(selectorsMatching(root, /\.sidebar-expand-(sm|md|xl|xxl)\b/)).toEqual([])
    expect(selectorsMatching(root, /^\.banner:has\(~ \.sidebar:is\(\.sidebar-expand-lg, :not\(\[class\*=sidebar-expand\]\)\)\)$/)).toHaveLength(1)
    expect(selectorsMatching(root, /\.banner:has\(~ \.sidebar\.sidebar-expand-md\)/)).toEqual([])
  })

  it('leaves the navbar-expand classes alone', () => {
    const root = compileWith('$sidebar-breakpoints: ()')
    expect(expandedSidebars(root).size).toBe(0)
    for (const infix of ['-sm', '-md', '-lg', '-xl', '-xxl']) {
      expect(selectorsMatching(root, new RegExp(`^\\.navbar-expand${infix} \\.navbar-collapse$`)).length).toBeGreaterThan(0)
    }
  })
})

describe('$sidebar-breakpoint', () => {
  it('expands a plain .sidebar at lg by default', () => {
    expect(defaultInfix(compileWith())).toBe('-lg')
  })

  it('moves the breakpoint of a plain .sidebar', () => {
    expect(defaultInfix(compileWith('$sidebar-breakpoint: md'))).toBe('-md')
    expect(defaultInfix(compileWith('$sidebar-breakpoint: xs'))).toBe('')
  })
})

describe('$enable-sidebar', () => {
  it('drops every sidebar rule, and keeps the stacked menu of the navbar', () => {
    const root = compileWith('$enable-sidebar: false')
    // What is left only keeps a `<dialog class="sidebar">` out of the plain dialog rule.
    expect(selectorsMatching(root, /\.sidebar\b/).filter((selector) => !selector.startsWith('dialog:where('))).toEqual([])
    expect(selectorsMatching(root, /^\.navbar-expand-md \.navbar-nav \.nav-section-title$/).length).toBeGreaterThan(0)
  })
})
