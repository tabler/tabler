import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

// The drawer navbar: an `.offcanvas` panel in a navbar holds the menu. Below the
// breakpoint of `.{breakpoint}:navbar-expand` it is the offcanvas, from it up it is part of
// the navbar and `.offcanvas-body` stands in for `.navbar-collapse`.
//
// The class only switches `--navbar-expanded` at its breakpoint (see
// navbar-expand.test.mjs); the rules here hang on a style query on that
// property, the same for every breakpoint.

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileString(`@use 'tabler';`, { loadPaths: [scssDir, 'node_modules'] })
const root = postcss.parse(css)

const MENU = ':is(.navbar-collapse, .offcanvas-body)'
const NAVBAR = '[class*=navbar-expand]'
const EXPANDED = 'container style(--navbar-expanded: 1)'
const STACKED = 'container style(--navbar-expanded: 0)'

function mediaOf(rule) {
  const medias = []
  for (let node = rule.parent; node; node = node.parent) {
    if (node.type === 'atrule' && node.name === 'media') medias.push(node.params)
    if (node.type === 'atrule' && node.name === 'container') medias.push(`container ${node.params}`)
  }
  return medias.join(' and ') || null
}

// Declarations of every rule with exactly this selector, keyed by its media or container query.
function declarations(selector) {
  const found = new Map()
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    const media = mediaOf(rule)
    const decls = found.get(media) ?? {}
    rule.walkDecls((decl) => {
      if (decl.parent === rule) decls[decl.prop] = decl.value + (decl.important ? ' !important' : '')
    })
    found.set(media, decls)
  })
  return found
}

describe('drawer navbar', () => {
  it('makes the panel part of the navbar while the navbar is expanded', () => {
    const panel = declarations(`${NAVBAR} dialog.offcanvas`)
    expect([...panel.keys()]).toEqual([EXPANDED])
    expect(panel.get(EXPANDED)).toEqual({ position: 'static', display: 'contents', transition: 'none' })
  })

  it('beats the rule that hides a closed panel', () => {
    // `.offcanvas:not([open])` has two classes' worth of specificity and comes
    // later in the same layer; the element name is what lifts the navbar rule.
    const closed = declarations('.offcanvas:not([open])')
    expect(closed.get(null)).toEqual({ display: 'none' })
  })

  it('hides the panel header and resets the body while the navbar is expanded', () => {
    expect(declarations(`${NAVBAR} .offcanvas-header`).get(EXPANDED)).toEqual({ display: 'none' })
    expect(declarations(`${NAVBAR} .offcanvas-body`).get(EXPANDED)).toMatchObject({ 'align-items': 'center', padding: '0', 'overflow-y': 'visible' })
  })

  it('needs no `!important` to do so', () => {
    root.walkRules(/^\[class\*=navbar-expand\] (dialog)?\.offcanvas/, (rule) => {
      rule.walkDecls((decl) => expect(decl.important, `${rule.selector} { ${decl.prop} }`).toBeFalsy())
    })
  })

  it('lays the body out like `.navbar-collapse` while the navbar is expanded', () => {
    const collapse = declarations(`${NAVBAR} .navbar-collapse`).get(EXPANDED)
    expect(collapse).toEqual({ display: 'flex', 'flex-basis': 'auto' })
    expect(declarations(`${NAVBAR} .offcanvas-body`).get(EXPANDED)).toMatchObject(collapse)
    expect(declarations(`${NAVBAR} ${MENU}`).get(EXPANDED)).toEqual({ flex: '1 1 auto', width: 'auto' })
  })

  it('styles the body like `.navbar-collapse` wherever a navbar styles its menu', () => {
    // A rule for the menu of a navbar names both, with `:is()` or with a twin
    // selector in the same place.
    const selectors = new Set()
    root.walkRules((rule) => {
      for (const selector of rule.selectors) selectors.add(`${mediaOf(rule)} ${selector}`)
    })
    const alone = [...selectors].filter((selector) => selector.includes('.navbar-collapse') && !selector.includes(MENU) && !selectors.has(selector.replace('.navbar-collapse', '.offcanvas-body')))
    expect(alone).toEqual([])
  })

  it('keeps the dropdowns of the panel in the flow of the menu while the navbar is stacked', () => {
    const menu = declarations(`${NAVBAR} ${MENU} .menu`)
    expect(menu.get(STACKED)).toMatchObject({ position: 'static' })
  })

  it('removes the side padding of the body while the navbar is stacked, where the menu brings its own', () => {
    expect(declarations(`${NAVBAR} .offcanvas-body`).get(STACKED)).toEqual({ padding: '0.5rem 0' })
  })

  it('gives the panel the colors of its navbar', () => {
    const panel = declarations('.navbar .offcanvas').get(null)
    expect(panel).toEqual({ '--offcanvas-bg': 'var(--navbar-bg, var(--bg-surface))', '--offcanvas-color': 'var(--navbar-color, var(--body-color))' })
    expect(declarations('[class*=navbar-expand] .offcanvas').get(null)).toEqual(panel)
  })

  it('applies the runtime navbar theme to the panel of the two-row navbar', () => {
    const themed = []
    root.walkRules((rule) => {
      for (const selector of rule.selectors) {
        if (/^html\[data-bs-navbar-theme=["']?(dark|primary)["']?\] \.page > \[class\*=["']?navbar-expand["']?\] > \.offcanvas$/.test(selector)) themed.push(selector)
      }
    })
    expect(new Set(themed).size).toBe(2)
  })
})
