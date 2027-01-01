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
const SIDEBAR = /^\.sidebar(?:\.(?:([a-z]+)\\:)?sidebar-expand|:is\(\.(?:([a-z]+)\\:)?sidebar-expand, :not\(\[class\*=sidebar-expand\]\)\))$/

/** breakpoint → the media query the sidebar is a fixed column in */
function expandedSidebars(root) {
  const found = new Map()
  root.walkRules((rule) => {
    const match = rule.selector.match(SIDEBAR)
    if (match && declares(rule, 'width', 'var(--sidebar-width)')) found.set(match[1] ?? match[2] ?? '', mediaOf(rule))
  })
  return found
}

/** breakpoint → the media query the sidebar is a drawer in */
function drawerSidebars(root) {
  const found = new Map()
  root.walkRules((rule) => {
    const match = rule.selector.match(SIDEBAR)
    if (match && declares(rule, '--sidebar-drawer', '1')) found.set(match[1] ?? match[2] ?? '', mediaOf(rule))
  })
  return found
}

/** The breakpoint whose selector also matches a `.sidebar` with no `sidebar-expand` class. */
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
        ['sm', '(min-width: 576px)'],
        ['md', '(min-width: 768px)'],
        ['lg', '(min-width: 992px)'],
        ['xl', '(min-width: 1200px)'],
        ['xxl', '(min-width: 1400px)'],
        ['', null],
      ]),
    )
  })

  it('makes the sidebar a drawer below each breakpoint, and never for .sidebar-expand', () => {
    expect(drawerSidebars(compileWith())).toEqual(
      new Map([
        ['sm', '(max-width: 575.98px)'],
        ['md', '(max-width: 767.98px)'],
        ['lg', '(max-width: 991.98px)'],
        ['xl', '(max-width: 1199.98px)'],
        ['xxl', '(max-width: 1399.98px)'],
      ]),
    )
  })

  it('generates the sidebar only for the listed breakpoints', () => {
    const root = compileWith('$sidebar-breakpoints: (xs, lg)')
    expect(expandedSidebars(root)).toEqual(
      new Map([
        ['lg', '(min-width: 992px)'],
        ['', null],
      ]),
    )
    expect(selectorsMatching(root, /\.(sm|md|xl|xxl)\\:sidebar-expand\b/)).toEqual([])
    expect(selectorsMatching(root, /^\.banner:has\(~ \.sidebar:is\(\.lg\\:sidebar-expand, :not\(\[class\*=sidebar-expand\]\)\)\)$/)).toHaveLength(1)
    expect(selectorsMatching(root, /\.banner:has\(~ \.sidebar\.md\\:sidebar-expand\)/)).toEqual([])
  })

  it('leaves the navbar-expand classes alone', () => {
    const root = compileWith('$sidebar-breakpoints: ()')
    expect(expandedSidebars(root).size).toBe(0)
    for (const breakpoint of ['sm', 'md', 'lg', 'xl', 'xxl']) {
      expect(selectorsMatching(root, new RegExp(`^\\.${breakpoint}\\\\:navbar-expand$`)).length).toBeGreaterThan(0)
    }
  })
})

describe('$sidebar-breakpoint', () => {
  it('expands a plain .sidebar at lg by default', () => {
    expect(defaultInfix(compileWith())).toBe('lg')
  })

  it('moves the breakpoint of a plain .sidebar', () => {
    expect(defaultInfix(compileWith('$sidebar-breakpoint: md'))).toBe('md')
    expect(defaultInfix(compileWith('$sidebar-breakpoint: xs'))).toBe('')
  })
})

describe('$enable-sidebar', () => {
  it('drops every sidebar rule, and keeps the stacked menu of the navbar', () => {
    const root = compileWith('$enable-sidebar: false')
    // What is left only keeps a `<dialog class="sidebar">` out of the plain dialog rule.
    expect(selectorsMatching(root, /\.sidebar\b/).filter((selector) => !selector.startsWith('dialog:where('))).toEqual([])
    expect(selectorsMatching(root, /^\[class\*=navbar-expand\] \.navbar-nav \.nav-section-title$/).length).toBeGreaterThan(0)
  })
})

// The rules of the folded sidebar are long. They are written once, in a style
// query on `--sidebar-expanded`, and not once for every breakpoint.
describe('the folded sidebar', () => {
  const root = compileWith()
  const FOLDED = /^\.sidebar:is\(\.sidebar-folded, /

  it('is styled in one style query, whatever the breakpoint', () => {
    const queries = new Set()
    root.walkRules((rule) => {
      if (!rule.selectors.some((selector) => FOLDED.test(selector) && selector.endsWith('.nav-link-title'))) return
      queries.add(`@${rule.parent.name} ${rule.parent.params}`)
    })
    expect([...queries]).toEqual(['@container style(--sidebar-expanded: 1)'])
  })

  it('names no breakpoint in its selectors', () => {
    expect(selectorsMatching(root, /sidebar-expand[^,]*:is\(\.sidebar-folded/)).toEqual([])
  })

  // A style query reads the parent of an element, never the element itself, so
  // a rule on the sidebar inside the query would never match.
  it('has no rule for the sidebar itself in the style query', () => {
    const subjects = []
    root.walkAtRules('container', (query) => {
      if (!query.params.includes('--sidebar-expanded')) return
      query.walkRules((rule) => subjects.push(...rule.selectors.filter((selector) => !/\)\) \S|\)\)\.sidebar-end \S|^\.sidebar(:hover|:has\(:focus-visible\))? \S/.test(selector))))
    })
    expect(subjects).toEqual([])
  })

  it('reads the property every expanded sidebar sets on itself', () => {
    const expanded = []
    root.walkRules((rule) => {
      if (SIDEBAR.test(rule.selector) && declares(rule, '--sidebar-expanded', '1')) expanded.push(mediaOf(rule))
    })
    expect(expanded).toEqual(['(min-width: 576px)', '(min-width: 768px)', '(min-width: 992px)', '(min-width: 1200px)', '(min-width: 1400px)', null])
  })

  it('goes away with the sidebar breakpoints', () => {
    const root = compileWith('$sidebar-breakpoints: ()')
    expect(selectorsMatching(root, /^\.sidebar:is\(\.sidebar-folded, .*\.nav-link-title$/)).toEqual([])
    expect(root.toString()).not.toMatch(/--sidebar-expanded:/)
  })
})

// The toggle is inside the sidebar, so its rules can be in a style query too.
describe('the fold toggle', () => {
  const root = compileWith()

  it('is hidden in the drawer and revealed in the fixed column, with one rule each', () => {
    const found = []
    root.walkRules((rule) => {
      if (!/^\.sidebar(:hover)? \[data-bs-toggle=sidebar-folded\]/.test(rule.selector)) return
      rule.walkDecls(/^(display|opacity)$/, (decl) => found.push([rule.parent.params, decl.prop, decl.value]))
    })
    expect(found).toEqual([
      ['style(--sidebar-drawer: 1)', 'display', 'none'],
      ['style(--sidebar-expanded: 1)', 'opacity', '0'],
      ['style(--sidebar-expanded: 1)', 'opacity', '1'],
    ])
  })
})
