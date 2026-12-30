// Guards the button variants that take their color from a theme class
// (`.btn-solid.theme-success`). They share the rules of the color classes, so
// a variant that drops out of a selector list still compiles and only loses
// its look.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded

const rules = []
postcss.parse(css).walkRules((rule) => {
  if (rule.selector.includes('.btn-')) rules.push(rule)
})

// The declarations of every rule that lists `selector`, later rules winning.
const tokensOf = (selector) => {
  const tokens = {}
  for (const rule of rules) {
    if (!rule.selectors.includes(selector)) continue
    rule.each((node) => {
      if (node.type === 'decl') tokens[node.prop] = node.value
    })
  }
  return tokens
}
const indexOfRule = (selector, prop) => rules.findIndex((rule) => rule.selectors.includes(selector) && rule.some((node) => node.prop === prop))

describe('button theme variants', () => {
  it.each(['.btn-solid', '.btn-outline', '.btn-subtle', '.btn-text'])('%s reads the theme into the variant tokens', (selector) => {
    const tokens = tokensOf(selector)
    expect(tokens['--tblr-btn-variant']).toBe('var(--tblr-theme-bg, var(--tblr-primary))')
    expect(tokens['--tblr-btn-variant-fg']).toBe('var(--tblr-theme-contrast, var(--tblr-primary-fg))')
    expect(tokens['--tblr-btn-variant-text']).toBe('var(--tblr-theme-fg, var(--tblr-primary-text))')
    expect(tokens['--tblr-btn-variant-darken']).toContain('var(--tblr-btn-variant)')
  })

  it('lets a color class win over the theme', () => {
    expect(indexOfRule('.btn-outline', '--tblr-btn-variant')).toBeLessThan(indexOfRule('.btn-primary', '--tblr-btn-variant'))
  })

  it('gives .btn-solid the rule of the solid color classes', () => {
    const solid = rules.find((rule) => rule.selectors.includes('.btn-solid') && rule.selectors.includes('.btn-primary'))
    expect(solid).toBeDefined()
    expect(tokensOf('.btn-solid')['--tblr-btn-bg']).toBe('var(--tblr-btn-variant)')
  })

  it('gives .btn-outline the rule of the outline color classes', () => {
    const outline = rules.find((rule) => rule.selectors.includes('.btn-outline') && rule.selectors.includes('.btn-outline-primary'))
    expect(outline).toBeDefined()
    expect(tokensOf('.btn-outline')['--tblr-btn-bg']).toBe('transparent')
  })

  it('tints .btn-subtle and .btn-text from the theme', () => {
    expect(tokensOf('.btn-subtle')['--tblr-btn-bg']).toBe('var(--tblr-theme-bg-subtle, var(--tblr-primary-lt))')
    expect(tokensOf('.btn-text')['--tblr-btn-bg']).toBe('transparent')
    expect(tokensOf('.btn-text')['--tblr-btn-hover-bg']).toBe('var(--tblr-theme-bg-subtle, var(--tblr-primary-lt))')
  })

  it('colors .btn-ghost only with a theme class on the button itself', () => {
    expect(tokensOf('.btn-ghost')['--tblr-btn-variant']).toBeUndefined()
    const themed = rules.filter((rule) => rule.selectors.some((selector) => /^\.btn-ghost:is\(\.theme-primary,/.test(selector)))
    const props = themed.flatMap((rule) => rule.nodes.filter((node) => node.type === 'decl').map((node) => node.prop))
    expect(props).toContain('--tblr-btn-variant')
    expect(props).toContain('--tblr-btn-hover-bg')
  })

  it('uses the focus ring of the theme', () => {
    const focus = rules.find((rule) => rule.selectors.includes('.btn-solid:focus-visible'))
    expect(focus.nodes.map((node) => `${node.prop}: ${node.value}`)).toEqual(['outline-color: var(--tblr-theme-focus-ring, var(--tblr-focus-ring-color))'])
  })
})
