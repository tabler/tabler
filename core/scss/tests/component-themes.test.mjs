// Guards the components that take their color from a theme class
// (`.alert.theme-success`). Each one reads a `--tblr-theme-*` token with its
// own default as the fallback, so a lost `var()` still compiles and the
// component only stops following the theme.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const root = postcss.parse(css)

// The first value of `prop` in a rule that lists exactly `selector`.
const valueOf = (selector, prop) => {
  let value
  root.walkRules((rule) => {
    if (value !== undefined || !rule.selectors.includes(selector)) return
    rule.each((node) => {
      if (value === undefined && node.type === 'decl' && node.prop === prop) value = node.value
    })
  })
  return value
}

describe('the accordion', () => {
  // The theme list is long, so the selector is matched by its start.
  const themed = (start, prop) => {
    let value
    root.walkRules((rule) => {
      if (!rule.selector.includes(`${start}:is(.theme-`)) return
      rule.walkDecls(prop, (decl) => {
        value = decl.value
      })
    })
    return value
  }

  it.each(['.accordion', '.accordion-item'])('%s takes the theme from a class on itself', (selector) => {
    expect(themed(selector, '--tblr-accordion-active-color')).toBe('var(--tblr-theme-fg)')
    expect(themed(selector, '--tblr-accordion-active-bg')).toBe('var(--tblr-theme-bg-subtle)')
    expect(themed(selector, '--tblr-accordion-active-border-color')).toBe('var(--tblr-theme-border)')
  })
})

describe('components that inherit the theme', () => {
  it.each([
    ['.alert', '--tblr-alert-variant-color', 'var(--tblr-theme-base, var(--tblr-body-color))'],
    ['.alert', '--tblr-alert-variant-text', 'var(--tblr-theme-fg, var(--tblr-alert-variant-color))'],
    ['.alert-important', '--tblr-alert-color', 'var(--tblr-alert-variant-fg, var(--tblr-theme-contrast, var(--tblr-bg-surface)))'],
    ['.banner', '--tblr-banner-variant-color', 'var(--tblr-theme-bg, var(--tblr-dark))'],
    ['.banner', '--tblr-banner-color', 'var(--tblr-theme-contrast, var(--tblr-dark-fg))'],
    ['.toast', 'color', 'var(--tblr-toast-color, var(--tblr-theme-fg))'],
    ['.progress-bar', 'background-color', 'var(--tblr-theme-bg, var(--tblr-progress-bar-bg))'],
    ['.ribbon', 'background', 'var(--tblr-theme-bg, var(--tblr-primary))'],
    ['.ribbon', 'color', 'var(--tblr-theme-contrast, var(--tblr-primary-fg))'],
    ['.stepper', '--tblr-stepper-active-bg', 'var(--tblr-theme-bg, var(--tblr-primary))'],
    ['.stepper', '--tblr-stepper-active-color', 'var(--tblr-theme-contrast, var(--tblr-primary-fg))'],
    ['.shape', 'background-color', 'var(--tblr-theme-bg-subtle, var(--tblr-primary-lt))'],
    ['.shape', 'color', 'var(--tblr-theme-fg, var(--tblr-primary-text))'],
    ['.card-gradient', '--tblr-card-gradient', 'var(--tblr-theme-base, var(--tblr-primary)), var(--tblr-theme-base, var(--tblr-primary))'],
  ])('%s reads the theme in %s', (selector, prop, value) => {
    expect(valueOf(selector, prop)).toBe(value)
  })

  it.each([
    ['.signal', '--tblr-signal-color'],
    ['.legend-dot', '--tblr-legend-color'],
    ['.legend', '--tblr-legend-color'],
    ['.list-marker', '--tblr-list-marker-color'],
    ['.bg-pattern-dots', '--tblr-pattern-color'],
  ])('%s falls back to its own color in %s', (selector, prop) => {
    expect(valueOf(selector, prop)).toMatch(/^var\(--tblr-theme-base, .+\)$/)
  })

  it('keeps the color class of a component above the theme', () => {
    const order = []
    root.walkRules((rule) => {
      if (rule.selectors.includes('.alert') && rule.some((node) => node.prop === '--tblr-alert-variant-color')) order.push('base')
      if (rule.selectors.includes('.alert-success') && rule.some((node) => node.prop === '--tblr-alert-variant-color')) order.push('color')
    })
    expect(order).toEqual(['base', 'color'])
  })
})

describe('list group items', () => {
  const themed = []
  root.walkRules((rule) => {
    if (rule.selectors.some((selector) => /^\.list-group-item:is\(\.theme-primary,/.test(selector))) themed.push(rule)
  })

  it('take a theme only from a class on the item', () => {
    expect(themed.length).toBe(2)
    expect(valueOf('.list-group-item', '--tblr-list-group-variant')).toBeUndefined()
  })

  it('read the theme into the variant tokens and share the rule of the color classes', () => {
    const props = Object.fromEntries(themed.flatMap((rule) => rule.nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value])))
    expect(props['--tblr-list-group-variant']).toBe('var(--tblr-theme-base)')
    expect(props['--tblr-list-group-variant-text']).toBe('var(--tblr-theme-fg)')
    expect(props['--tblr-list-group-variant-lt']).toBe('var(--tblr-theme-bg-subtle)')
    expect(props['--tblr-list-group-variant-fg']).toBe('var(--tblr-theme-contrast)')
    expect(props['--tblr-list-group-bg']).toBe('var(--tblr-list-group-variant-lt)')
    expect(themed.some((rule) => rule.selectors.includes('.list-group-item-primary'))).toBe(true)
  })

  // A token that only the color classes set leaves the themed item without that color.
  it('set the same variant tokens as the color classes', () => {
    const variantTokens = (rules) => [...new Set(rules.flatMap((rule) => rule.nodes.filter((node) => /^--tblr-list-group-variant/.test(node.prop ?? '')).map((node) => node.prop)))].sort()
    const colored = []
    root.walkRules('.list-group-item-primary', (rule) => colored.push(rule))
    expect(variantTokens(colored).length).toBeGreaterThan(0)
    expect(variantTokens(themed)).toEqual(variantTokens(colored))
  })
})

describe('tables', () => {
  const themed = []
  root.walkRules((rule) => {
    if (rule.selectors.some((selector) => /^\.table:is\(\.theme-primary,/.test(selector))) themed.push(rule)
  })

  it('take a theme only from a class on the table', () => {
    expect(themed.length).toBe(1)
  })

  it('tint the theme color like .table-{color}', () => {
    const props = Object.fromEntries(themed[0].nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value]))
    expect(props['--tblr-table-bg']).toBe(valueOf('.table-primary', '--tblr-table-bg').replace('var(--tblr-primary)', 'var(--tblr-theme-base)'))
    expect(props['--tblr-table-hover-bg']).toBe(valueOf('.table-primary', '--tblr-table-hover-bg').replace('var(--tblr-primary)', 'var(--tblr-theme-base)'))
    expect(props['border-color']).toBe('var(--tblr-table-border-color)')
  })
})

describe('.stepper-subtle', () => {
  it('takes the color of a theme class and of a stepper color class', () => {
    const declsOf = (selector) => {
      const decls = {}
      postcss.parse(css).walkRules(selector, (rule) => rule.walkDecls((decl) => (decls[decl.prop] = decl.value)))
      return decls
    }
    expect(declsOf('.stepper')['--tblr-stepper-variant-color']).toBe('var(--tblr-theme-base, var(--tblr-primary))')
    expect(declsOf('.stepper-green')['--tblr-stepper-variant-color']).toBe('var(--tblr-green)')
    expect(declsOf('.stepper-subtle')['--tblr-stepper-active-bg']).toContain('var(--tblr-stepper-variant-color) 10%')
  })
})
