// Guards the opacity steps of the color, link and underline utilities. They are
// the steps of Bootstrap 6 with 25 and 75 of Tabler, and they have to work on
// their own and next to the color classes of Tabler, which read a custom property.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const flat = css.replace(/\s+/g, ' ')
const steps = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100]

describe('opacity steps', () => {
  it.each(['bg-opacity', 'border-opacity', 'shadow-opacity', 'fg-opacity', 'link', 'underline-opacity'])('.%s-* has every step', (name) => {
    for (const step of steps) expect(flat).toContain(`.${name}-${step} {`)
  })

  it('keep the 1.x strength of a shadow, where 50 is the default', () => {
    expect(flat).toContain('.shadow-opacity-25 { --tblr-so: 0.5; }')
    expect(flat).toContain('.shadow-opacity-50 { --tblr-so: 1; }')
    expect(flat).toContain('.shadow-opacity-100 { --tblr-so: 2; }')
  })
})

describe('links', () => {
  it('set the color, and the opacity that .link-{color} reads', () => {
    const rule = '{ --tblr-link-opacity: 0.2; color: color-mix(in oklab, var(--tblr-link-color) calc(var(--tblr-link-opacity) * 100%), transparent); }'
    expect(flat).toContain(`.link-20 ${rule}`)
    expect(flat).toContain(`.hover\\:link-20:hover ${rule}`)
  })

  it('come before .link-{color}, so the color class keeps its color', () => {
    expect(flat.indexOf('.link-100 {')).toBeLessThan(flat.indexOf('.link-primary {'))
  })
})

describe('underlines', () => {
  it('keep the color in --tblr-underline-color', () => {
    expect(flat).toContain('.underline-primary { --tblr-link-underline-opacity: 1; --tblr-underline-color: var(--tblr-primary); text-decoration-color: color-mix(in oklab, var(--tblr-underline-color) calc(var(--tblr-link-underline-opacity) * 100%), transparent); }')
  })

  it('do not pass the color on to the elements inside', () => {
    expect(flat).toMatch(/@property --tblr-underline-color \{ syntax: ['"]\*['"]; inherits: false; \}/)
  })

  it('fade the underline color, or the text color without one', () => {
    const rule = '{ --tblr-link-underline-opacity: 0.2; text-decoration-color: color-mix(in oklab, var(--tblr-underline-color, currentColor) calc(var(--tblr-link-underline-opacity) * 100%), transparent); }'
    expect(flat).toContain(`.underline-opacity-20 ${rule}`)
    expect(flat).toContain(`.hover\\:underline-opacity-20:hover ${rule}`)
    expect(flat.indexOf('.underline-opacity-10 {')).toBeGreaterThan(flat.indexOf('.underline-primary {'))
  })

  it('have a hover variant of the thickness', () => {
    expect(flat).toContain('.hover\\:underline-thickness-3:hover { text-decoration-thickness: 3px; }')
  })

  it('read the offset of a link from --tblr-link-underline-offset', () => {
    expect(flat).toContain('--tblr-link-underline-offset: auto;')
    expect(flat).toContain('text-underline-offset: var(--tblr-link-underline-offset);')
  })
})
