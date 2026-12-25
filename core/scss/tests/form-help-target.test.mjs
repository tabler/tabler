import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'ui', '_forms.scss'), { loadPaths: ['node_modules'], style: 'expanded' })
const forms = css.replace(/\s+/g, ' ')
const formHelp = forms.match(/(?:^|\} )\.form-help \{([^}]*)\}/)?.[1] ?? ''
const hitArea = forms.match(/(?:^|\} )\.form-help::before \{([^}]*)\}/)?.[1] ?? ''

describe('form-help pointer target', () => {
  it('defaults both dimensions to 1.5rem and keeps the size configurable', () => {
    expect(formHelp).toContain('--form-help-size: 1.5rem;')
    expect(formHelp).toContain('width: var(--form-help-size);')
    expect(formHelp).toContain('height: var(--form-help-size);')
  })

  it('keeps the inline layout height independent of the hit-area size', () => {
    expect(formHelp).toContain('margin-block: calc((1.125rem - var(--form-help-size)) / 2);')
  })

  it('does not shrink in tight flex layouts', () => {
    expect(formHelp).toContain('flex-shrink: 0;')
  })

  it('covers the rounded corners without extending past the control', () => {
    expect(formHelp).toContain('position: relative;')
    expect(hitArea).toContain('position: absolute;')
    expect(hitArea).toContain('inset: 0;')
    expect(hitArea).toMatch(/content: ['"]{2};/)
  })
})
