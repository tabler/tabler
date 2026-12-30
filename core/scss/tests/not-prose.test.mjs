// `.not-prose` keeps the `.prose` typography off a block and all that is inside
// it, as in Bootstrap 6. Every rule that styles an element inside `.prose` ends
// its subject with one suffix. Both parts of the suffix sit in `:where()`, so
// the specificity of a prose rule stays what it was.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SUFFIX = ':not(:where(.not-prose, .not-prose *))'
const RESET = ':where(.prose, .markdown) :where(.not-prose)'

const { css } = compileString(`@use 'tabler';`, { loadPaths: [scssDir, 'node_modules'] })
const root = postcss.parse(css)

/** The name of the top-level `@layer` a rule sits in. */
function layerOf(rule) {
  let layer
  for (let node = rule.parent; node.type !== 'root'; node = node.parent) {
    if (node.name === 'layer') layer = node.params
  }
  return layer
}

/** Every selector that styles an element inside `.prose` or `.markdown`, with its rule. */
function proseSelectors() {
  const found = []
  root.walkRules((rule) => {
    for (const selector of rule.selectors) {
      if (selector === RESET) continue
      // `.prose-bleed` and the wrapper itself only set custom properties and inherited values.
      if (/(\.prose|\.markdown)(?![\w-])\)?\s*[> ]/.test(selector)) found.push({ selector, rule })
    }
  })
  return found
}

describe('.not-prose', () => {
  const selectors = proseSelectors()

  it('finds the prose rules', () => {
    const list = selectors.map(({ selector }) => selector)
    expect(list.length).toBeGreaterThan(50)
    expect(list).toContain(`.prose > blockquote${SUFFIX}`)
    expect(list).toContain(`.markdown > blockquote${SUFFIX}`)
    expect(list).toContain(`.prose pre${SUFFIX}`)
    expect(list).toContain(`.prose > .h2${SUFFIX}`)
  })

  it('is skipped by every rule that styles an element inside .prose', () => {
    const open = selectors.map(({ selector }) => selector).filter((selector) => !selector.includes(SUFFIX))
    expect(open).toEqual([])
  })

  it('is skipped by the table look that .prose > table takes from .table', () => {
    const tables = selectors.map(({ selector }) => selector).filter((selector) => /> table/.test(selector))
    expect(tables).toContain(`:is(.prose, .markdown) > table${SUFFIX}`)
    expect(tables).toContain(`:is(.prose, .markdown) > table${SUFFIX} > :not(caption) > * > *`)
  })

  // The suffix is on the element the rule styles or on one of its ancestors
  // below `.prose`, so a wrapper anywhere between the two opts the element out.
  it('puts the suffix once, on the first element below .prose that the rule names', () => {
    for (const { selector } of selectors) expect(selector.split(SUFFIX)).toHaveLength(2)
    expect(selectors.map(({ selector }) => selector)).toContain(`.prose > :last-child .highlight${SUFFIX}`)
    expect(selectors.map(({ selector }) => selector)).toContain(`.prose > :is(figure, p, picture) :is(img, video)${SUFFIX}`)
  })

  // `:where()` always has a specificity of 0, and `:not()` takes the specificity
  // of its argument, so the suffix weighs nothing: `.prose > blockquote` stays (0, 1, 1).
  it('adds no specificity to a prose rule', () => {
    expect(SUFFIX).toMatch(/^:not\(:where\([^()]*\)\)$/)
    for (const { selector } of selectors) expect(selector.replace(SUFFIX, '')).not.toContain('not-prose')
  })

  // `.not-prose *` covers a nested `.prose` and its content too, so prose
  // styles do not start again inside `.not-prose`, as in Bootstrap 6.
  it('also covers a .prose nested in .not-prose', () => {
    expect(SUFFIX).toContain('.not-prose *')
    const nested = selectors.filter(({ selector }) => /\.not-prose[^)]*\.prose|\.not-prose \.markdown/.test(selector.replace(SUFFIX, '')))
    expect(nested).toEqual([])
  })

  it('puts the inherited font size and line height back in the reboot layer, with no specificity', () => {
    const resets = []
    root.walkRules((rule) => {
      if (rule.selector === RESET) resets.push(rule)
    })
    expect(resets).toHaveLength(1)
    expect(layerOf(resets[0])).toBe('reboot')
    expect(RESET.replace(/:where\([^()]*\)/g, '').trim()).toBe('')
    expect(resets[0].nodes.map((node) => `${node.prop}: ${node.value}`)).toEqual(['font-size: var(--body-font-size)', 'line-height: var(--body-line-height)'])
  })

  it('leaves .prose-bleed and the wrapper rule alone', () => {
    const plain = []
    root.walkRules((rule) => {
      if (rule.selectors.some((selector) => ['.prose', '.markdown', '.prose-bleed'].includes(selector))) plain.push(...rule.selectors)
    })
    expect(new Set(plain)).toEqual(new Set(['.prose', '.markdown', '.prose-bleed']))
  })
})
