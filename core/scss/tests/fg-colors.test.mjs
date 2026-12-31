// Guards the text color classes. They took the Bootstrap 6 names in 2.0, so a
// `.text-*` class must not set a color again, and `.fg-opacity-*` has to come
// after the color classes to win on the same element.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const flat = css.replace(/\s+/g, ' ')

describe('text colors', () => {
  it('keep the color in --tblr-fg', () => {
    expect(flat).toContain('.fg-red { --tblr-fg: var(--tblr-red-text); color: var(--tblr-fg); }')
    expect(flat).toContain('.fg-gray-500 { --tblr-fg: var(--tblr-gray-500); color: var(--tblr-fg); }')
    expect(flat).toContain('.fg-emphasis-primary { --tblr-fg: var(--tblr-primary-text-emphasis); color: var(--tblr-fg); }')
  })

  it('color the headings inside a contrast class', () => {
    expect(flat).toContain('.fg-contrast-red { --tblr-fg: var(--tblr-red-fg); --tblr-heading-color: var(--tblr-fg); color: var(--tblr-fg); }')
  })

  it('put the opacity classes last', () => {
    const last = Math.max(...['.fg-red {', '.fg-white {', '.fg-emphasis-dark {', '.fg-contrast-gray-950 {', '.bg-red-lt {'].map((rule) => flat.indexOf(rule)))
    expect(last).toBeGreaterThan(0)
    expect(flat.indexOf('.fg-opacity-10 {')).toBeGreaterThan(last)
  })

  it('leave no .text-* class that sets a color', () => {
    const colored = [...flat.matchAll(/(\.text-[a-z0-9-]+) \{([^}]*)\}/g)].filter(([, , body]) => /(^|[ ;])color:/.test(body)).map(([, name]) => name)
    expect(colored.filter((name) => !name.startsWith('.text-shimmer'))).toEqual([])
  })
})
