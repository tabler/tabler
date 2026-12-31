// `.{bp}\:list-group-horizontal`, `.{bp}\:table-mobile` and
// `.{bp}\:stepper-horizontal` only switch a custom property at their breakpoint.
// The rules of what is inside are written once, in a style query on it. The
// navbar and the sidebar work the same way and have tests of their own.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { expanded } = await buildStylesheet(path.join(scssDir, 'tabler.scss'))
const root = postcss.parse(expanded.css)

const NAMES = ['sm', 'md', 'lg', 'xl', 'xxl']

const components = [
  { name: 'list-group-horizontal', property: '--tblr-list-group-horizontal', child: '> .list-group-item.active', switches: 2 },
  { name: 'table-mobile', property: '--tblr-table-stacked', child: 'thead', switches: 1 },
  { name: 'stepper-horizontal', property: '--tblr-stepper-horizontal', child: '.stepper-item', switches: 1 },
]

describe.each(components)('.$name', ({ name, property, child, switches }) => {
  const any = `[class*=${name}]`
  const query = `style(${property}: 1)`

  /** The values `property` gets in the rules that have a selector starting with `selector`. */
  const valuesFor = (selector) => {
    const values = []
    root.walkDecls(property, (decl) => {
      if (decl.parent.selectors.some((item) => item === selector || item.startsWith(`${selector}:not(`))) values.push(decl.value)
    })
    return values
  }

  it('resets the switch on every class, so a nested component follows its own', () => {
    expect(valuesFor(any)).toEqual(['0'])
  })

  it.each(NAMES)('turns the switch on for %s, under both names', (breakpoint) => {
    expect(valuesFor(`.${breakpoint}\\:${name}`)).toEqual(Array(switches).fill('1'))
    expect(valuesFor(`.${name}-${breakpoint}`)).toEqual(Array(switches).fill('1'))
  })

  it('resets the switch before any class turns it on', () => {
    const values = []
    root.walkDecls(property, (decl) => values.push(decl.value))
    expect(values.indexOf('0')).toBe(0)
    expect(values.lastIndexOf('0')).toBe(0)
  })

  it('styles what is inside in the style query only, and names no breakpoint', () => {
    const inside = []
    const named = []
    root.walkRules((rule) => {
      if (rule.selectors.includes(`${any} ${child}`)) inside.push(rule.parent.params)
      named.push(...rule.selectors.filter((selector) => new RegExp(`(\\\\:${name}|\\.${name}(-\\w+)?) `).test(selector.replace(/:not\(:where\(.*?\) \*\)/, ''))))
    })
    expect(inside).toEqual([query])
    expect(named).toEqual([])
  })

  // A style query reads the parent of an element, never the element itself.
  it('has no rule for the element itself in the style query', () => {
    const subjects = []
    root.walkAtRules('container', (container) => {
      if (container.params === query) container.walkRules((rule) => subjects.push(...rule.selectors))
    })
    expect(subjects.length).toBeGreaterThan(0)
    expect(subjects.filter((selector) => !selector.startsWith(`${any} `))).toEqual([])
  })
})
