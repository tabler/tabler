import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'tabler.scss'), { loadPaths: ['node_modules'] })

const printRules = []
postcss.parse(css).walkAtRules('media', (atRule) => {
  if (atRule.params === 'print') {
    atRule.walkRules((rule) => printRules.push(rule))
  }
})

const printValues = (selector, prop) =>
  printRules
    .filter((rule) => rule.selectors.includes(selector))
    .flatMap((rule) => rule.nodes.filter((node) => node.type === 'decl' && node.prop === prop).map((node) => node.value))

describe('card print styles', () => {
  // A card taller than a page cannot avoid a break: browsers move it to the
  // next page first and leave the page before it empty (#3842).
  it('lets a .card break across pages', () => {
    expect(printValues('.card', 'border')).toContain('none')
    expect(printValues('.card', 'break-inside')).not.toContain('avoid')
  })

  it('keeps the .card-header with the start of the card content', () => {
    expect(printValues('.card-header', 'break-after')).toContain('avoid')
  })

  it('keeps a .card-print-keep card on one page', () => {
    expect(printValues('.card.card-print-keep', 'break-inside')).toContain('avoid')
  })
})
