import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const root = postcss.parse(css)

/** Declarations of `selector`, merged in source order, inside `media` or outside any media query. */
function style(selector, media = null) {
  const result = {}
  root.walkRules((rule) => {
    const parent = rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null
    if (parent === media && rule.selectors.includes(selector)) rule.walkDecls((decl) => void (result[decl.prop] = decl.value))
  })
  return result
}

// A share of the row minus its share of the gaps: `(100% + gutter) * share - gutter`
const width = (percentage, gaps, gutter = 'var(--tblr-gutter-x)') => `calc(${percentage} - ${gutter} * ${gaps})`
const offset = 'calc(25% + var(--tblr-gutter-x) * 0.25)'

describe('the grid on native gap', () => {
  it('spaces the columns with gap, without negative margins or column padding', () => {
    const row = style('.row')
    expect(row.gap).toBe('var(--tblr-gutter-y) var(--tblr-gutter-x)')
    expect(Object.keys(row).filter((prop) => prop.startsWith('margin'))).toEqual([])
    expect(Object.keys(style('.row > *')).filter((prop) => /^(padding|margin)/.test(prop))).toEqual([])
  })

  it('subtracts the gaps from a column in a row', () => {
    expect(style(':where(.row) > .col-6').width).toBe(width('50%', 0.5))
    expect(style(':where(.row) > .col-4').width).toBe(width('33.33333333%', 0.6666666667))
    expect(style('.row-cols-4 > *').width).toBe(width('25%', 0.75, 'var(--tblr-gutter-x, 0px)'))
  })

  it('keeps the plain percentage of a column outside a row', () => {
    expect(style('.col-6').width).toBe('50%')
    expect(style('.col-12').width).toBe('100%')
    expect(style('.offset-3')['margin-inline-start']).toBe('25%')
  })

  it('offsets a column by the columns and gaps it skips', () => {
    expect(style(':where(.row) > .offset-3')['margin-inline-start']).toBe(offset)
  })

  it('applies the row widths at a breakpoint, also under the 1.x names', () => {
    const md = '(min-width: 768px)'
    for (const name of ['.md\\:col-6', '.col-md-6']) expect(style(`:where(.row) > ${name}`, md).width).toBe(width('50%', 0.5))
    for (const name of ['.md\\:offset-3', '.offset-md-3']) expect(style(`:where(.row) > ${name}`, md)['margin-inline-start']).toBe(offset)
    expect(style('.md\\:offset-0', md)['margin-inline-start']).toBe('0')
  })

  it('sets the gutters with g-*, also at a breakpoint', () => {
    expect(style('.g-3')).toEqual({ '--tblr-gutter-x': '1rem', '--tblr-gutter-y': '1rem' })
    expect(style('.gx-2')).toEqual({ '--tblr-gutter-x': '0.5rem' })
    expect(style('.md\\:gy-4', '(min-width: 768px)')).toEqual({ '--tblr-gutter-y': '1.5rem' })
  })

  it('keeps the unit of a zero gutter, because calc() needs a length', () => {
    expect(style('.g-0')['--tblr-gutter-x']).toBe('0px')
    expect(style('.gx-0')['--tblr-gutter-x']).toBe('0px')
    expect(style('.md\\:g-0', '(min-width: 768px)')['--tblr-gutter-x']).toBe('0px')
    expect(style('.row-0')['--tblr-grid-row-gutter']).toBe('0px')
  })

  it('resets the gutters on every row, so a nested row does not take the ones of its parent', () => {
    const row = style('.row')
    expect(row['--tblr-gutter-x']).toBe('var(--tblr-page-padding)')
    expect(row['--tblr-gutter-y']).toBe('0')
  })
})
