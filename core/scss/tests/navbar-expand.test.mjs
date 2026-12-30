// `.{bp}\:navbar-expand` only switches `--navbar-expanded` at its breakpoint.
// The rules of the expanded and of the stacked navbar are written once, in a
// style query on that property, and not once for each of the six classes.
// Before this the navbar rules took about a seventh of the stylesheet.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { expanded } = await buildStylesheet(path.join(scssDir, 'tabler.scss'))
const root = postcss.parse(expanded.css)

const breakpoints = { sm: '576px', md: '768px', lg: '992px', xl: '1200px', xxl: '1400px' }

/** The declarations of every rule that has `selector`, with the at-rules around it. */
function rulesFor(selector) {
  const found = []
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    const queries = []
    for (let node = rule.parent; node.type !== 'root'; node = node.parent) if (node.name !== 'layer') queries.push(`@${node.name} ${node.params}`)
    found.push({ queries, declarations: Object.fromEntries(rule.nodes.filter((node) => node.type === 'decl').map((decl) => [decl.prop, decl.value])) })
  })
  return found
}

describe('the switch', () => {
  it('is off on every navbar-expand class by default', () => {
    const base = rulesFor("[class*=navbar-expand]").filter((rule) => rule.queries.length === 0)
    expect(Object.assign({}, ...base.map((rule) => rule.declarations))).toMatchObject({ '--tblr-navbar-expanded': '0', '--tblr-navbar-compact': '0' })
  })

  it.each(Object.entries(breakpoints))('.%s\\:navbar-expand turns it on from %s, under both names', (name, width) => {
    for (const selector of [`.${name}\\:navbar-expand`, `.navbar-expand-${name}`]) {
      const on = rulesFor(selector).find((rule) => rule.declarations['--tblr-navbar-expanded'] === '1')
      expect(on, selector).toBeDefined()
      expect(on.queries).toEqual([`@media (min-width: ${width})`])
    }
  })

  it('is always on for .navbar-expand', () => {
    const on = rulesFor('.navbar-expand').find((rule) => rule.declarations['--tblr-navbar-expanded'] === '1')
    expect(on.queries).toEqual([])
  })
})

describe('the rules', () => {
  const selectors = []
  root.walkRules((rule) => selectors.push(...rule.selectors))

  it('name no breakpoint: a descendant is styled through the style query only', () => {
    expect(selectors.filter((selector) => /(\\:navbar-expand|\.navbar-expand(-\w+)?) /.test(selector))).toEqual([])
  })

  // A style query reads the parent of an element, never the element. A rule on
  // the navbar itself inside one would ask the navbar's parent, which has no
  // `--navbar-expanded`, and never match.
  it('never style the navbar itself from a style query, only what is inside it', () => {
    const subjects = []
    root.walkAtRules('container', (query) => {
      if (!query.params.includes('navbar')) return
      query.walkRules((rule) => subjects.push(...rule.selectors.filter((selector) => !selector.startsWith('[class*=navbar-expand] '))))
    })
    expect(subjects).toEqual([])
  })

  it('read the prefixed property, the one the classes set', () => {
    const queries = new Set()
    root.walkAtRules('container', (rule) => {
      if (rule.params.includes('navbar')) queries.add(rule.params)
    })
    expect([...queries].sort()).toEqual(['style(--tblr-navbar-compact: 1)', 'style(--tblr-navbar-expanded: 0)', 'style(--tblr-navbar-expanded: 1)'])
  })

  it('lay the expanded navbar out as a row and hide the toggler', () => {
    const expandedQuery = ['@container style(--tblr-navbar-expanded: 1)']
    expect(rulesFor("[class*=navbar-expand] .navbar-nav").find((rule) => rule.declarations['flex-direction'] === 'row').queries).toEqual(expandedQuery)
    expect(rulesFor("[class*=navbar-expand] .navbar-toggler")[0]).toEqual({ queries: expandedQuery, declarations: { display: 'none' } })
  })
})
