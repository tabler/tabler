// `.form-field` lays a control out with its label, its help text and its
// feedback. It is opt-in: the 1.x form markup keeps its own margins.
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

describe('.form-field', () => {
  it('is a grid', () => {
    expect(declarationsOf('.form-field').display).toBe('grid')
  })

  it('puts a check, a radio or a switch in a column of its own', () => {
    const selector = '.form-field:has(> .check, > .radio, > .switch)'
    expect(declarationsOf(selector)['grid-template-columns']).toBe('auto minmax(0, 1fr)')
    expect(declarationsOf(selector)['column-gap']).toBe('var(--tblr-form-field-column-gap)')
  })

  it('spans a .form-label over both columns', () => {
    expect(declarationsOf('.form-field:has(> .check, > .radio, > .switch) > .form-label')['grid-column']).toBe('1/-1')
  })

  it.each(['.form-field-content', '.form-field-card', '.form-group'])('comes with %s', (selector) => {
    expect(rulesFor(selector).length).toBeGreaterThan(0)
  })

  it('does not change the margins of the label and the help text', () => {
    expect(declarationsOf('.form-field > .form-label')).not.toHaveProperty('margin-bottom')
    expect(rulesFor('.form-field > .form-text')).toEqual([])
  })
})
