// Guards the build-time `--tblr-` prefixing of .build/stylesheet-pipeline.ts.
//
// Custom properties are authored bare in scss, so a name Tabler owns and a name
// a vendor library owns look identical in source — only `cssVarIgnore` tells
// them apart. Get that wrong and nothing fails: the vendor's variable quietly
// becomes `--tblr-fc-border-color`, the library never reads it, and the theming
// is simply gone.
//
// tabler-vendors.scss is where every foreign name lives, so its full set of
// custom-property names is snapshotted. A vendor override added without the
// matching `cssVarIgnore` entry shows up in the snapshot diff as a `--tblr-`
// name that plainly belongs to someone else.
import { describe, expect, it } from 'vitest'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet, cssVarIgnore, isEntry, prefixStyleQueries } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function buildCustomPropertyNames(entry) {
  const { expanded } = await buildStylesheet(path.join(scssDir, entry))
  const root = postcss.parse(expanded.css)

  const names = new Set()
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--')) names.add(decl.prop)
    for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) names.add(name)
  })
  root.walkAtRules('property', (atRule) => names.add(atRule.params.trim()))

  return [...names].sort()
}

describe('css custom-property prefixing', () => {
  it('leaves vendor-owned names alone and prefixes everything else', async () => {
    await expect(buildCustomPropertyNames('tabler-vendors.scss')).resolves.toMatchSnapshot()
  })

  it('has no dead entries in the ignore list', async () => {
    // A pattern matching nothing means the vendor it protected is gone, or the
    // name drifted — either way the entry no longer guards anything.
    // Every entry point, since foreign names are spread across the bundles.
    const entries = readdirSync(scssDir).filter(isEntry)
    const perEntry = await Promise.all(entries.map(buildCustomPropertyNames))
    const all = [...new Set(perEntry.flat())]

    for (const pattern of cssVarIgnore) {
      const matches = pattern instanceof RegExp ? all.some((name) => pattern.test(name)) : all.includes(pattern)
      expect(matches, `unused cssVarIgnore entry: ${pattern}`).toBe(true)
    }
  })
})

// A style query names a custom property outside a declaration, where
// postcss-prefix-custom-properties does not look. Left bare, the query asks for
// a property the build has renamed and never matches, with no error anywhere.
describe('style queries', () => {
  const run = (css) => postcss([prefixStyleQueries]).process(css, { from: undefined }).css

  it('prefixes the custom property a style query reads', () => {
    expect(run('@container style(--navbar-expanded: 1) { a { color: red } }')).toBe('@container style(--tblr-navbar-expanded: 1) { a { color: red } }')
  })

  it('prefixes every name in a compound query', () => {
    expect(run('@container card style(--a: 1) and (not style(--b)) { a { color: red } }')).toBe('@container card style(--tblr-a: 1) and (not style(--tblr-b)) { a { color: red } }')
  })

  it('leaves a vendor name and an already prefixed name alone', () => {
    expect(run('@container style(--fc-today: 1) { a { color: red } }')).toBe('@container style(--fc-today: 1) { a { color: red } }')
    expect(run('@container style(--tblr-x: 1) { a { color: red } }')).toBe('@container style(--tblr-x: 1) { a { color: red } }')
  })

  it('leaves a size query alone', () => {
    expect(run('@container (width >= 576px) { a { color: red } }')).toBe('@container (width >= 576px) { a { color: red } }')
  })
})
