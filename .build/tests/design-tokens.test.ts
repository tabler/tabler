import { describe, expect, it } from 'vitest'
import { resolveProperty, roleDrift, rootProperties, splitArguments, splitFrontMatter } from '../design-tokens'

describe('rootProperties', () => {
  it('takes the last declaration on :root and drops the prefix', () => {
    const properties = rootProperties(':root { --tblr-a: 1px; --other: 2px } :root, :host { --tblr-a: 3px }')
    expect([...properties]).toEqual([['a', '3px']])
  })

  it('skips other selectors and at-rules', () => {
    const properties = rootProperties(':root { --tblr-a: 1px } .card { --tblr-a: 2px } @media print { :root { --tblr-a: 3px } }')
    expect(properties.get('a')).toBe('1px')
  })
})

describe('splitArguments', () => {
  it('ignores commas inside nested calls', () => {
    expect(splitArguments('color-mix(in oklab, red 4%, transparent), blue')).toEqual(['color-mix(in oklab, red 4%, transparent)', 'blue'])
  })
})

describe('resolveProperty', () => {
  const properties = new Map([
    ['white', '#fff'],
    ['gray', '#262626'],
    ['surface', 'light-dark(var(--tblr-white), var(--tblr-gray))'],
    ['tint', 'light-dark(color-mix(in oklab, var(--tblr-surface) 4%, transparent), var(--tblr-surface))'],
    ['radius', 'calc(8px * var(--tblr-scale, 1))'],
    ['loop', 'var(--tblr-loop)'],
    ['broken', 'var(--tblr-missing)'],
  ])

  it('follows references in the requested mode', () => {
    expect(resolveProperty(properties, 'surface', 'light')).toBe('#fff')
    expect(resolveProperty(properties, 'surface', 'dark')).toBe('#262626')
    expect(resolveProperty(properties, 'tint', 'light')).toBe('color-mix(in oklab, #fff 4%, transparent)')
    expect(resolveProperty(properties, 'tint', 'dark')).toBe('#262626')
  })

  it('uses the fallback of an undefined property', () => {
    expect(resolveProperty(properties, 'radius', 'light')).toBe('calc(8px * 1)')
  })

  it('throws on a loop and on an undefined property', () => {
    expect(() => resolveProperty(properties, 'loop', 'light')).toThrow('refers to itself')
    expect(() => resolveProperty(properties, 'broken', 'light')).toThrow('--tblr-missing is not defined')
  })
})

describe('splitFrontMatter', () => {
  it('separates the values from the prose', () => {
    expect(splitFrontMatter('---\na: 1\n---\n\n# Title\n')).toEqual({ frontMatter: 'a: 1\n', body: '\n# Title\n' })
    expect(splitFrontMatter('# Title\n')).toBeNull()
  })
})

describe('roleDrift', () => {
  it('reports roles without a bullet and bullets without a role', () => {
    const { undescribed, unknown } = roleDrift('- **body-bg**: Page background.\n- **made-up**: Nothing.\n')
    expect(undescribed).not.toContain('body-bg')
    expect(undescribed).toContain('border-radius-xs')
    expect(unknown).toEqual(['made-up'])
  })
})
