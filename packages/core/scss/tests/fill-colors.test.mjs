// Guards the neutral fill tokens. They are tuned to match the design file, so
// a lost light-dark() pair or a changed amount shifts badges, avatars, code,
// progress tracks and the hover background without any other test noticing.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStylesheet } from '../../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).ltr

const flat = css.replace(/\s+/g, ' ')

describe('neutral fills', () => {
  it('declares the four levels and the --fill alias', () => {
    expect(flat).toContain('--tblr-fill-primary: color-mix(in oklab, var(--tblr-body-color) 16%, transparent);')
    expect(flat).toContain('--tblr-fill-secondary: color-mix(in oklab, var(--tblr-body-color) 8%, transparent);')
    expect(flat).toContain('--tblr-fill-tertiary: light-dark(color-mix(in oklab, var(--tblr-body-color) 4%, transparent), color-mix(in oklab, var(--tblr-body-color) 6%, transparent));')
    expect(flat).toContain('--tblr-fill-quaternary: color-mix(in oklab, var(--tblr-body-color) 2%, transparent);')
    expect(flat).toContain('--tblr-fill: var(--tblr-fill-primary);')
  })

  it('points the hover background at the tertiary fill', () => {
    expect(flat).toContain('--tblr-hover-bg: var(--tblr-fill-tertiary);')
  })

  it('ships .bg-fill as an alias of .bg-fill-primary', () => {
    expect(flat).toContain('.bg-fill { background-color: var(--tblr-fill) !important; }')
    expect(flat).toContain('.bg-fill-quaternary { background-color: var(--tblr-fill-quaternary) !important; }')
  })
})
