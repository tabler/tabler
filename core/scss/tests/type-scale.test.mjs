// Guards the type scale. `.text-*` has the sizes of Bootstrap 6, while `.label-*`
// and `.heading-*` are Tabler's own scales and must not follow it. A `.lh-*`
// utility has to come after `.text-*` to win on the same element.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const flat = css.replace(/\s+/g, ' ')

describe('type scale', () => {
  it('gives .text-* the sizes of Bootstrap 6', () => {
    const sizes = {
      'xs': ['0.75rem', '1.25'],
      'sm': ['0.875rem', '1.5'],
      'md': ['1rem', '1.5'],
      'lg': ['clamp(1.125rem, 1rem + 0.625vw, 1.25rem)', '1.5'],
      'xl': ['clamp(1.5rem, 1.1rem + 0.75vw, 1.75rem)', '1.4285714286'],
      '2xl': ['clamp(1.75rem, 1.3rem + 1vw, 2rem)', '1.3333333333'],
      '6xl': ['clamp(3.75rem, 2.5rem + 6.25vw, 5rem)', '1'],
    }
    for (const [name, [size, lineHeight]] of Object.entries(sizes)) {
      expect(flat).toContain(`--tblr-font-size-${name}: ${size};`)
      expect(flat).toContain(`--tblr-line-height-${name}: ${lineHeight};`)
      expect(flat).toContain(`.text-${name} { font-size: var(--tblr-font-size-${name}); line-height: var(--tblr-line-height-${name}); }`)
    }
  })

  it('keeps the labels and headings on their own scales', () => {
    expect(flat).toContain('--tblr-font-size-label-md: 0.875rem;')
    expect(flat).toContain('--tblr-font-size-heading-md: 1rem;')
    expect(flat).toContain('--tblr-font-size-h3: var(--tblr-font-size-heading-md);')
  })

  it('puts the line height utilities after the text sizes', () => {
    expect(flat.indexOf('.text-6xl {')).toBeGreaterThan(0)
    expect(flat.indexOf('.lh-1 {')).toBeGreaterThan(flat.indexOf('.text-6xl {'))
  })
})
