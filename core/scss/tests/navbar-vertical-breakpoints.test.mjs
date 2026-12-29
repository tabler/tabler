import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function compileWith(breakpoints) {
  const config = breakpoints === undefined ? '' : ` with ($navbar-vertical-breakpoints: ${breakpoints})`
  const { css } = compileString(`@use 'tabler'${config};`, { loadPaths: [scssDir, 'node_modules'] })
  return postcss.parse(css)
}

function fixedSidebars(root) {
  const found = new Map()
  root.walkRules((rule) => {
    const match = rule.selector.match(/^\.navbar-vertical\.(?:([a-z]+)\\:)?navbar-expand$/)
    if (!match) return
    if (!rule.nodes.some((node) => node.type === 'decl' && node.prop === 'position' && node.value === 'fixed')) return
    const media = rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null
    found.set(match[1] ?? '', media)
  })
  return found
}

function selectorsMatching(root, pattern) {
  const selectors = []
  root.walkRules((rule) => {
    if (pattern.test(rule.selector)) selectors.push(rule.selector)
  })
  return selectors
}

describe('$navbar-vertical-breakpoints', () => {
  it('generates the fixed sidebar for every breakpoint by default', () => {
    expect(fixedSidebars(compileWith())).toEqual(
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

  it('generates the sidebar only for the listed breakpoints', () => {
    const root = compileWith('(xs, lg)')
    expect(fixedSidebars(root)).toEqual(
      new Map([
        ['lg', '(min-width: 992px)'],
        ['', null],
      ]),
    )
    expect(selectorsMatching(root, /\.navbar-vertical\.(sm|md|xl|xxl)\\:navbar-expand\b/)).toEqual([])
    expect(selectorsMatching(root, /\.banner:has\(~ \.navbar-vertical\.lg\\:navbar-expand\)/)).toHaveLength(1)
    expect(selectorsMatching(root, /\.banner:has\(~ \.navbar-vertical\.md\\:navbar-expand\)/)).toEqual([])
  })

  it('keeps the horizontal navbar-expand classes for every breakpoint', () => {
    const root = compileWith('()')
    expect(fixedSidebars(root).size).toBe(0)
    for (const breakpoint of ['sm', 'md', 'lg', 'xl', 'xxl']) {
      expect(selectorsMatching(root, new RegExp(`^\\.${breakpoint}\\\\:navbar-expand \\.navbar-collapse$`)).length).toBeGreaterThan(0)
    }
  })
})
