import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

// `.btn-check` has two forms. In 1.x the class is on a hidden input that is
// followed by a `.btn` label. In Bootstrap 6 it is on the `.btn` label, with
// the input inside. Both must keep their rules.
const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded

const rules = []
postcss.parse(css).walkRules((rule) => {
  const media = rule.parent?.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : ''
  for (const selector of rule.selectors) {
    rules.push({ selector: selector.replace(/\s+/g, ' '), media, declarations: rule.nodes.filter((node) => node.type === 'decl').map((decl) => decl.prop) })
  }
})

function declarationsOf(selector, media = '') {
  return rules.filter((rule) => rule.selector === selector && rule.media === media).flatMap((rule) => rule.declarations)
}

describe('.btn-check on the input (1.x)', () => {
  it('hides the input, and only an input', () => {
    expect(declarationsOf('.btn-check:where(input)')).toEqual(['position', 'clip', 'pointer-events'])
    expect(declarationsOf('.btn-check')).toEqual([])
  })

  it.each([
    ['.btn-check:checked + .btn', 'background-color'],
    ['.btn-check:focus-visible + .btn', 'outline'],
    ['.btn-check:where(input):disabled + .btn', 'opacity'],
    ['.btn-check:where(input) + .btn:hover', 'background-color'],
    ['.btn-check:where(input):not(:checked) + .btn:hover', 'background-color'],
    ['.btn-group > .btn-check:checked + .btn', 'z-index'],
    ['.btn-group > .btn-check:focus-visible + .btn', 'z-index'],
  ])('keeps %s', (selector, property) => {
    expect(declarationsOf(selector)).toContain(property)
  })
})

describe('.btn-check on the label (Bootstrap 6)', () => {
  it('hides the input inside the label', () => {
    expect(declarationsOf('.btn-check > input')).toEqual(['position', 'clip', 'pointer-events'])
  })

  it.each([
    ['.btn.btn-check:has(> input:checked)', 'background-color'],
    ['.btn.btn-check:has(> input:focus-visible)', 'outline'],
    ['.btn-check:has(> input:disabled)', 'opacity'],
    ['.btn-check:has(> input:disabled)', 'pointer-events'],
    ['.btn-loading.btn-check:has(> input:checked)', 'color'],
    ['.btn-group > .btn-check:has(> input:checked)', 'z-index'],
    ['.btn-group > .btn-check:has(> input:focus-visible)', 'z-index'],
    ['.btn-group-vertical > .btn-check:has(> input:checked)', 'z-index'],
    ['.btn-group > .btn.btn-check + .btn', 'margin-inline-start'],
    ['.btn-group > .btn.btn-check + .btn', 'border-start-start-radius'],
    ['.btn-group-vertical > .btn.btn-check + .btn', 'border-start-start-radius'],
  ])('has %s', (selector, property) => {
    expect(declarationsOf(selector)).toContain(property)
  })

  it('shares each state rule with the 1.x form', () => {
    const pairs = [
      ['.btn-check:checked + .btn', '.btn.btn-check:has(> input:checked)'],
      ['.btn-check:focus-visible + .btn', '.btn.btn-check:has(> input:focus-visible)'],
      ['.btn-check:where(input):disabled + .btn', '.btn-check:has(> input:disabled)'],
    ]

    for (const [old, current] of pairs) {
      expect(declarationsOf(current)).toEqual(expect.arrayContaining(declarationsOf(old)))
    }
  })

  it('marks a checked label when colors are forced', () => {
    expect(declarationsOf('.btn-check:has(> input:checked)', '(forced-colors: active)')).toEqual(['color', 'background-color', 'border-color'])
  })
})
