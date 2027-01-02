import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'ui', '_tables.scss'), { loadPaths: ['node_modules'], style: 'expanded' })
const tables = css.replace(/\s+/g, ' ')
// A rule is the first in its file, follows another rule, or opens a `@layer` block.
const rule = (selector) => tables.match(new RegExp(`(?:^|[{}] )${selector.replace(/[.:]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? ''

describe('table-sort', () => {
  it('fills its header cell, padding included', () => {
    expect(rule('.table-sort')).toContain('width: calc(100% + 2 * var(--table-th-padding-x));')
  })

  it('scales its icon to the icon size', () => {
    expect(rule('.table-sort::after')).toContain('mask-size: 100% 100%;')
  })

  it('centres its icon on the label, whatever its size', () => {
    const after = rule('.table-sort::after')
    expect(after).toContain('display: inline-block;')
    expect(after).toContain('margin-block: calc(var(--table-sort-icon-size) / -2);')
    expect(after).toContain('vertical-align: 0.5cap;')
  })

  it('keeps its icon centred when the button is a flex container', () => {
    expect(rule('.table-sort::after')).toContain('align-self: center;')
  })
})
