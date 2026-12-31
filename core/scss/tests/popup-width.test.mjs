import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

// A tooltip or a popover in an overlay is positioned inside it. With an automatic
// width it shrinks to the space left up to the edge of the overlay, which in a
// sidebar drawer is a column of one or two words. The width has to come from the text.

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileString(`@use 'tabler';`, { loadPaths: [scssDir, 'node_modules'] })
const root = postcss.parse(css)

function declarations(selector) {
  const found = {}
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    rule.each((node) => {
      if (node.type === 'decl') found[node.prop] = node.value
    })
  })
  return found
}

describe('popup width', () => {
  it('sizes a popover by its text, up to its maximum width', () => {
    expect(declarations('.popover')).toMatchObject({ 'width': 'max-content', 'max-width': 'var(--popover-max-width)' })
  })

  it('sizes a tooltip by its text, up to the maximum width of the inner element', () => {
    expect(declarations('.tooltip')).toMatchObject({ width: 'max-content' })
    expect(declarations('.tooltip-inner')).toMatchObject({ 'max-width': 'var(--tooltip-max-width)' })
  })
})
