// End-to-end check of the documented way to customise Tabler:
// `@use 'tabler' with ($variable: value)`. Each case compiles the whole
// stylesheet with one variable changed and looks for the change in the css, so
// a flag that stops being read, or a variable that loses `!default`, fails here.
// The token maps have their own suite in token-maps.test.mjs.
import { beforeAll, describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function compileWith(config) {
  const source = config ? `@use 'tabler' with (${config});` : `@use 'tabler';`
  // Silenced: a custom palette can make `color-contrast()` warn, which is not
  // what these tests are about.
  const { css } = compileString(source, { loadPaths: [scssDir, 'node_modules'], logger: { warn: () => {}, debug: () => {} } })
  return postcss.parse(css)
}

function selectorsOf(root) {
  const selectors = new Set()
  root.walkRules((rule) => rule.selectors.forEach((selector) => selectors.add(selector)))
  return selectors
}

// every value a property gets in a rule for exactly this selector
function valuesOf(root, selector, prop) {
  const values = []
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    rule.each((node) => {
      if (node.type === 'decl' && node.prop === prop) values.push(node.value)
    })
  })
  return values
}

function countDecls(root, pattern) {
  let count = 0
  root.walkDecls((decl) => {
    if (pattern.test(`${decl.prop}: ${decl.value}`)) count++
  })
  return count
}

function mediaQueries(root) {
  const queries = new Set()
  root.walkAtRules('media', (atRule) => queries.add(atRule.params))
  return queries
}

let base

beforeAll(() => {
  base = compileWith('')
})

// [config, selectors that go away, selectors next to them that have to stay]
const flags = [
  ['$enable-dark-mode: false', ['[data-bs-theme=dark]', '[data-theme=dark]'], [':root']],
  ['$enable-deprecated: false', ['.form-hint'], ['.form-text']],
  ['$enable-negative-margins: false', ['.m-n1'], ['.m-1']],
  ['$enable-grid-classes: false', ['.row', '.col'], ['.container']],
  ['$enable-container-classes: false', ['.container', '.container-fluid'], ['.row']],
  ['$enable-cssgrid: false', ['.grid'], ['.row']],
  ['$enable-extra-colors: false', ['.ribbon.bg-azure'], ['.ribbon.bg-primary']],
  ['$enable-validation-icons: false', ['.form-select.is-valid:not([multiple]):not([size])'], ['.form-select.is-valid']],
  ['$enable-transitions: false', ['.fade'], ['.collapse:not(.show)']],
  ['$enable-button-pointers: false', ['button:not(:disabled)'], ['.btn']],
  ['$enable-shadows: false', ['.btn-group.show .menu-toggle'], ['.btn-group']],
  ['$enable-rounded: false', ['.input-group:not(.has-validation) > .menu-toggle:nth-last-child(n+3)'], ['.input-group']],
]

describe('feature flags', () => {
  it.each(flags)('%s drops its rules and nothing next to them', (config, gone, kept) => {
    const baseSelectors = selectorsOf(base)
    const selectors = selectorsOf(compileWith(config))

    // A selector missing from the default build would make the case pass for
    // the wrong reason.
    for (const selector of [...gone, ...kept]) expect(baseSelectors, `default build: ${selector}`).toContain(selector)
    for (const selector of gone) expect(selectors, selector).not.toContain(selector)
    for (const selector of kept) expect(selectors, selector).toContain(selector)
  })

  it('$enable-sidebar: false drops the sidebar rules and keeps the navbar', () => {
    const sidebar = (root) => [...selectorsOf(root)].filter((selector) => selector.includes('.sidebar')).length
    const root = compileWith('$enable-sidebar: false')

    expect(sidebar(root)).toBeLessThan(sidebar(base))
    expect(selectorsOf(root)).toContain('.navbar')
  })

  it('$enable-reduced-motion: false writes fewer reduced-motion queries', () => {
    const reduced = (root) => {
      let count = 0
      root.walkAtRules('media', (atRule) => {
        if (atRule.params.includes('prefers-reduced-motion')) count++
      })
      return count
    }

    expect(reduced(compileWith('$enable-reduced-motion: false'))).toBeLessThan(reduced(base))
  })

  it('$enable-smooth-scroll: false takes smooth scrolling off the root', () => {
    expect(valuesOf(base, ':root', 'scroll-behavior')).toEqual(['smooth'])
    expect(valuesOf(compileWith('$enable-smooth-scroll: false'), ':root', 'scroll-behavior')).toEqual([])
  })

  it('$enable-gradients: true adds the gradient backgrounds', () => {
    const gradients = /^background-image: var\(--gradient\)$/

    expect(countDecls(base, gradients)).toBe(0)
    expect(countDecls(compileWith('$enable-gradients: true'), gradients)).toBeGreaterThan(0)
  })
})

describe('variables', () => {
  it.each(['tabler', 'tabler-props', 'tabler-themes'])('%s writes no rgb triplets', (entry) => {
    const { css } = compileString(`@use '${entry}';`, { loadPaths: [scssDir, 'node_modules'] })

    expect(countDecls(postcss.parse(css), /-rgb\b/)).toBe(0)
  })

  it('$primary reaches the root color', () => {
    const root = compileWith('$primary: #ff0000')

    expect(valuesOf(root, ':root', '--primary')).toContain('#ff0000')
  })

  it('$body-bg reaches the root', () => {
    expect(valuesOf(compileWith('$body-bg: #010203'), ':root', '--body-bg').join()).toContain('#010203')
  })

  it('$font-family-sans-serif reaches the root', () => {
    expect(valuesOf(compileWith(`$font-family-sans-serif: 'Probe Sans'`), ':root', '--font-sans-serif')).toContain('"Probe Sans"')
  })

  it('$font-size-base reaches the body font size', () => {
    expect(valuesOf(compileWith('$font-size-base: 1rem'), ':root', '--body-font-size')).toEqual(['1rem'])
  })

  it('$grid-breakpoints moves every media query', () => {
    const queries = mediaQueries(compileWith('$grid-breakpoints: (xs: 0, md: 800px)'))

    expect(queries).toContain('(min-width: 800px)')
    expect(queries).toContain('(max-width: 799.98px)')
    // none of the default widths is written anywhere as a literal
    for (const width of ['576px', '768px', '992px', '1200px', '1400px']) {
      expect([...queries].filter((query) => query.includes(width))).toEqual([])
    }
  })

  it('a color added to $theme-colors gets its tokens and classes', () => {
    const root = compileWith(`$theme-colors: ('primary': #066fd1, 'brand': #123456)`)
    const selectors = selectorsOf(root)

    expect(valuesOf(root, ':root', '--brand')).toContain('#123456')
    for (const selector of ['.btn-brand', '.btn-outline-brand', '.bg-brand', '.fg-brand', '.border-brand']) {
      expect(selectors, selector).toContain(selector)
    }
  })
})
