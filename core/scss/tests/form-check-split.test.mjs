// The check, the radio and the switch are three components with the class names
// of Bootstrap 6 (`.check`, `.radio`, `.switch`). The 1.x names
// (`.form-check-input`, `.form-switch`) reach the same rules.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const root = postcss.parse(css)

const selectorsOf = (rule) => rule.selectors.map((selector) => selector.replace(/\s+/g, ' ').replace(/"/g, "'"))

/** Every rule whose selector list has exactly this selector, as `{ rule, media }`. */
function rulesFor(selector) {
  const found = []
  root.walkRules((rule) => {
    if (selectorsOf(rule).includes(selector)) {
      found.push({ rule, media: rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null })
    }
  })
  return found
}

/** The declarations of the rules for this selector outside of media queries. */
function declarationsOf(selector) {
  const declarations = {}
  for (const { rule, media } of rulesFor(selector)) {
    if (media) continue
    rule.each((node) => {
      if (node.type === 'decl') declarations[node.prop] = node.value
    })
  }
  return declarations
}

const legacy = {
  check: '.form-check-input:where(:not([type=radio], .form-switch *))',
  radio: '.form-check-input:where([type=radio]:not(.form-switch *))',
  switch: '.form-switch .form-check-input',
}

describe.each([
  ['check', '.check'],
  ['radio', '.radio'],
  ['switch', '.switch'],
])('.%s', (name, selector) => {
  it('shares one rule with its 1.x name', () => {
    const shared = rulesFor(selector).filter(({ rule }) => selectorsOf(rule).includes(legacy[name]))
    expect(shared.length).toBeGreaterThan(0)
    expect(shared[0].rule.nodes.some((node) => node.prop === `--tblr-${name}-bg`)).toBe(true)
  })

  it('has its own tokens', () => {
    const tokens = Object.keys(declarationsOf(selector)).filter((prop) => prop.startsWith('--'))
    expect(tokens.length).toBeGreaterThan(5)
    expect(tokens.every((prop) => prop.startsWith(`--tblr-${name}-`))).toBe(true)
  })

  it.each(['sm', 'lg'])('has a -%s size that also sizes the label after it', (size) => {
    expect(Object.keys(declarationsOf(`${selector}-${size}`)).some((prop) => prop.startsWith(`--tblr-${name}-`))).toBe(true)
    expect(declarationsOf(`${selector}-${size} + label`)).toHaveProperty('font-size')
  })

  it('shows the checked state with system colors in forced colors mode', () => {
    const forced = []
    root.walkAtRules('media', (atRule) => {
      if (!atRule.params.includes('forced-colors')) return
      atRule.walkRules((rule) => {
        if (rule.selector.includes(selector) && rule.selector.includes(':checked')) forced.push(rule.toString())
      })
    })
    expect(forced.join('\n')).toContain('Highlight')
    expect(forced.join('\n')).toContain('HighlightText')
  })
})

describe('1.x custom properties', () => {
  it.each([
    ['.check', '--tblr-check-size', '--tblr-form-check-input-width'],
    ['.check', '--tblr-check-bg', '--tblr-form-check-bg'],
    ['.check', '--tblr-check-icon-checked', '--tblr-form-check-icon'],
    ['.check', '--tblr-check-checked-bg', '--tblr-form-check-checked-bg'],
    ['.radio', '--tblr-radio-size', '--tblr-form-check-input-width'],
    ['.radio', '--tblr-radio-checked-bg', '--tblr-form-check-checked-bg'],
    ['.switch', '--tblr-switch-width', '--tblr-form-switch-width'],
    ['.switch', '--tblr-switch-height', '--tblr-form-switch-height'],
    ['.switch', '--tblr-switch-bg', '--tblr-form-switch-bg'],
    ['.switch', '--tblr-switch-indicator-bg', '--tblr-form-switch-color'],
  ])('%s reads %s from %s first', (selector, token, old) => {
    expect(declarationsOf(selector)[token]).toMatch(new RegExp(`^var\\(${old}, .+\\)$`))
  })

  it('still reads the 1.x border token of a check and a radio', () => {
    expect(declarationsOf('.check').border).toMatch(/^var\(--tblr-form-check-border, /)
    expect(declarationsOf('.radio').border).toMatch(/^var\(--tblr-form-check-border, /)
  })

  it('keeps the tokens of the 1.x wrappers', () => {
    expect(declarationsOf('.form-check')).toHaveProperty('--tblr-form-check-padding-start')
    expect(declarationsOf('.form-switch')).toHaveProperty('--tblr-form-switch-width')
    expect(declarationsOf('.form-switch')).toHaveProperty('--tblr-form-switch-padding-start')
  })
})

describe('the mark', () => {
  it('draws the check and the dash as a mask, with no image in a background', () => {
    expect(declarationsOf('.check::before')['mask-image']).toBe('var(--tblr-check-icon-checked)')
    expect(css).toMatch(/\.check:indeterminate::before[^{]*\{[^}]*mask-image: var\(--tblr-check-icon-indeterminate\)/)
    // the dash has its own color token, so an override of the check mark color does not have to cover it
    expect(css).toMatch(/\.check:indeterminate[^{]*\{[^}]*--tblr-check-icon-color: var\(--tblr-check-indeterminate-icon-color\)/)
  })

  it('draws the dot of a radio as a shape', () => {
    const dot = declarationsOf('.radio::before')
    expect(dot).not.toHaveProperty('mask-image')
    expect(dot['border-radius']).toBe('50%')
    expect(dot['background-color']).toBe('var(--tblr-radio-icon-color)')
  })

  it('moves the knob of a switch with --tblr-dir, so it follows the direction', () => {
    expect(css).toMatch(/\.switch:where\(:has\(input:checked\)\)::before[^{]*\{[^}]*translate: calc\(var\(--tblr-dir\) \*/)
  })
})

describe('states', () => {
  it.each(['.check', '.radio'])('%s draws the focus ring on :focus-visible', (selector) => {
    expect(declarationsOf(`${selector}:focus-visible`).outline).toContain('--tblr-focus-ring')
  })

  it('draws the focus ring of a switch on the wrapper, from the input inside', () => {
    expect(declarationsOf('.switch:where(:has(input:focus-visible))').outline).toContain('--tblr-focus-ring')
    expect(declarationsOf('.form-switch .form-check-input:where(:focus-visible)').outline).toContain('--tblr-focus-ring')
  })

  it.each(['valid', 'invalid'])('styles the three names in the %s state', (state) => {
    const flat = css.replace(/\s+/g, ' ')
    expect(flat).toContain(`:is(.form-check-input, .check, .radio).is-${state}`)
    expect(flat).toContain(`.was-validated :is(.form-check-input, .check, .radio):${state}`)
    expect(flat).toContain(`.switch:has(> input.is-${state})`)
    expect(flat).toContain(`.was-validated .switch:has(> input:${state})`)
    expect(flat).toContain(`.switch:has(> input:is(:user-${state}))`)
  })
})

describe('1.x layout classes', () => {
  it.each(['.form-check', '.form-check-label', '.form-check-inline', '.form-check-reverse', '.form-switch', '.btn-check:where(input)', '.form-check-sm', '.form-check-single', '.form-switch-lg'])('%s is still there', (selector) => {
    expect(rulesFor(selector).length).toBeGreaterThan(0)
  })
})
