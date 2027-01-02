import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'ui', '_tables.scss'), { loadPaths: ['node_modules'], style: 'expanded' })
const tables = css.replace(/\s+/g, ' ')

describe('table-sticky', () => {
  it('sticks the header at a configurable offset, below dropdowns', () => {
    expect(tables).toContain('.table-sticky { --table-sticky-top: 0px; --table-sticky-zindex: 10;')
    expect(tables).toContain('.table-sticky > thead { position: sticky; top: var(--table-sticky-top); z-index: var(--table-sticky-zindex); }')
  })

  it('separates the borders, so the line under the header stays with it', () => {
    expect(tables).toMatch(/\.table-sticky, \.table-sticky-start \{ border-spacing: 0; border-collapse: separate; \}/)
  })

  it('puts an opaque surface under the translucent header tint', () => {
    expect(tables).toContain('.table-sticky > thead > * > th, .table-sticky > thead > * > td { background: linear-gradient(var(--table-th-bg), var(--table-th-bg)), var(--bg-surface);')
  })

  it('stops anchor-linked rows below the header and its offset', () => {
    expect(tables).toMatch(/\.table-sticky > tbody > tr,[^{]*\{ scroll-margin-top: calc\(var\(--table-sticky-top\) \+/)
  })

  it('lets the header flow with the rows in print', () => {
    expect(tables).toMatch(/@media print \{ \.table-sticky > thead \{ position: static; \} \}/)
  })
})

describe('table-sticky-start', () => {
  it('sticks the first column to the start edge, below a sticky header', () => {
    expect(tables).toContain('.table-sticky-start { --table-sticky-start-zindex: 8; }')
    expect(tables).toMatch(/\.table-sticky-start > \* > tr > :first-child \{ position: sticky; inset-inline-start: 0; z-index: var\(--table-sticky-start-zindex\);/)
  })

  it('puts an opaque surface under the row color and the header tint', () => {
    expect(tables).toMatch(/\.table-sticky-start > \* > tr > :first-child \{[^}]*background: linear-gradient\(var\(--table-bg\), var\(--table-bg\)\), var\(--bg-surface\); \}/)
    expect(tables).toContain('.table-sticky-start > thead > tr > :first-child { background: linear-gradient(var(--table-th-bg), var(--table-th-bg)), var(--bg-surface); }')
  })

  it('leaves the second column alone under a corner cell with a rowspan', () => {
    expect(tables).toContain('.table-sticky-start > thead > tr:has(> [rowspan]:first-child) ~ tr > th:first-child { position: static; }')
  })

  it('raises a cell with an open menu above the next rows', () => {
    expect(tables).toContain('th:first-child:has(.dropdown-menu.show) { z-index: calc(var(--table-sticky-start-zindex) + 1); }')
  })

  it('lets the column flow with the table in print', () => {
    expect(tables).toMatch(/@media print \{ \.table-sticky-start > \* > tr > :first-child \{ position: static; \} \}/)
  })
})
