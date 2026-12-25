import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const compile = (file) => compileSass(path.join(scssDir, file), { loadPaths: ['node_modules'], style: 'expanded' }).css.replace(/\s+/g, ' ')

describe('validation icon in an input with a trailing icon', () => {
  it('moves the validation icon by the room of the trailing addon', () => {
    expect(compile('ui/forms/_form-icon.scss')).toContain('.input-icon > .form-control:has(~ .input-icon-addon) { --form-feedback-icon-end: var(--input-icon-padding-end); }')
  })

  it('reads the distance in the room and the position of the icon, with the padding as the fallback', () => {
    const css = compile('ui/forms/_validation.scss')
    const end = 'var(--form-feedback-icon-end, var(--form-feedback-icon-inset))'
    expect(css).toContain(`padding-inline-end: calc(var(--form-feedback-icon-size) + var(--form-feedback-icon-inset) + ${end}) !important;`)
    expect(css).toContain(`background-position: right ${end} center !important;`)
    expect(css).toContain(`background-position: top var(--form-feedback-icon-inset) right ${end} !important;`)
  })
})
