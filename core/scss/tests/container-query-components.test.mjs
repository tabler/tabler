// `.card-group` and `.{breakpoint}:list-group-horizontal` change layout with a container
// query, as in Bootstrap 6. A media query is left only as the fallback for
// markup with no query container around it, and only while
// `$enable-container-query-fallback` is on.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FALLBACK = ':not(:where(.contains-inline, .contains-size) *)'

function compileWith(config = '') {
  const { css } = compileString(`@use 'tabler'${config};`, { loadPaths: [scssDir, 'node_modules'] })
  return postcss.parse(css)
}

/** Every at-rule that wraps a rule whose selector starts with `prefix`, as `name params`. */
function queriesFor(root, prefix) {
  const found = new Map()
  root.walkRules((rule) => {
    const selectors = rule.selectors.filter((selector) => selector.startsWith(prefix))
    if (!selectors.length) return
    for (let node = rule.parent; node.type !== 'root'; node = node.parent) {
      if (node.name !== 'media' && node.name !== 'container') continue
      const key = `@${node.name} ${node.params}`
      found.set(key, [...(found.get(key) ?? []), ...selectors])
    }
  })
  return found
}

const breakpoints = { sm: '576px', md: '768px', lg: '992px', xl: '1200px', xxl: '1400px' }
const root = compileWith()
const strict = compileWith(' with ($enable-container-query-fallback: false)')

describe('.card-group', () => {
  it('becomes a row in a container query at the sm width', () => {
    const queries = queriesFor(root, '.card-group')
    expect(queries.get('@container (width >= 576px)')).toContain('.card-group')
    expect(queries.get('@container (width >= 576px)')).toContain('.card-group > .card + .card')
  })

  it('keeps the viewport rule only for a group outside a query container', () => {
    const queries = queriesFor(root, '.card-group')
    expect([...queries.keys()].sort()).toEqual(['@container (width >= 576px)', '@media (min-width: 576px)'])
    for (const selector of queries.get('@media (min-width: 576px)')) {
      expect(selector.startsWith(`.card-group${FALLBACK}`)).toBe(true)
    }
    expect(queries.get('@media (min-width: 576px)')).toHaveLength(queries.get('@container (width >= 576px)').length)
  })

  it('has no media query when the fallback is off', () => {
    expect([...queriesFor(strict, '.card-group').keys()]).toEqual(['@container (width >= 576px)'])
  })
})

describe('.list-group-horizontal', () => {
  it('is a row with no query for the class without a breakpoint', () => {
    expect(queriesFor(root, '.list-group-horizontal ').size).toBe(0)
    expect(queriesFor(root, '.list-group-horizontal>').size).toBe(0)
    let direction
    root.walkRules('.list-group-horizontal', (rule) => {
      rule.walkDecls('flex-direction', (decl) => (direction = decl.value))
    })
    expect(direction).toBe('row')
  })

  for (const [name, width] of Object.entries(breakpoints)) {
    // The source emits the 2.0 spelling with the escaped colon. The 1.x name is
    // added at build time by the legacy-classes postcss plugin, on the same rule.
    const cls = `.${name}\\:list-group-horizontal`

    it(`.${name}:list-group-horizontal follows the container at ${width}`, () => {
      const queries = queriesFor(root, cls)
      expect([...queries.keys()].sort()).toEqual([`@container (width >= ${width})`, `@media (min-width: ${width})`])
      expect(queries.get(`@container (width >= ${width})`)).toContain(cls)
      for (const selector of queries.get(`@media (min-width: ${width})`)) {
        expect(selector.startsWith(`${cls}${FALLBACK}`)).toBe(true)
      }
    })

    it(`.${name}:list-group-horizontal has no media query when the fallback is off`, () => {
      expect([...queriesFor(strict, cls).keys()]).toEqual([`@container (width >= ${width})`])
    })
  }
})
