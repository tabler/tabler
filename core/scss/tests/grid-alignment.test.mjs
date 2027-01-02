import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const rules = new Map()
// Keyed by each selector of a rule: a responsive rule carries the 2.0 name and
// its 1.x alias (`.sm\\:justify-self-start, .justify-self-sm-start`).
postcss.parse(css).walkRules((rule) => rule.selectors.forEach((selector) => rules.set(selector, rule)))

describe('justify-self utilities', () => {
  it.each([
    ['', null],
    ['sm', '(min-width: 576px)'],
    ['md', '(min-width: 768px)'],
    ['lg', '(min-width: 992px)'],
    ['xl', '(min-width: 1200px)'],
    ['xxl', '(min-width: 1400px)'],
  ])('generates grid alignment rules for the "%s" breakpoint', (breakpoint, media) => {
    for (const value of ['start', 'end', 'center']) {
      const rule = rules.get(breakpoint ? `.${breakpoint}\\:justify-self-${value}` : `.justify-self-${value}`)
      expect(rule).toBeDefined()
      // The 1.x name is an alias on the same rule
      if (breakpoint) expect(rules.get(`.justify-self-${breakpoint}-${value}`)).toBe(rule)
      const declaration = rule.nodes.find((node) => node.type === 'decl' && node.prop === 'justify-self')
      expect(declaration?.value).toBe(value)
      // The `utilities` cascade layer wins by order, so there is no `!important`
      expect(declaration?.important).toBeFalsy()
      const parentMedia = rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null
      expect(parentMedia).toBe(media)
    }
  })
})
