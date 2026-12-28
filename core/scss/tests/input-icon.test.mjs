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
    expect(css).toContain(`background-position: calc(50% + var(--dir) * (50% - ${end})) center !important;`)
    expect(css).toContain(`background-position: calc(50% + var(--dir) * (50% - ${end})) var(--form-feedback-icon-inset) !important;`)
  })
})

describe('select with a trailing icon', () => {
  const css = compile('ui/forms/_form-icon.scss')
  const select = '.input-icon > .form-select:has(~ .input-icon-addon)'

  it('moves the arrow before the addon and reserves the room of both', () => {
    expect(css).toContain(`${select} { --control-select-bg-position: right var(--input-icon-padding-end) center; --control-select-indicator-padding: calc(var(--input-icon-padding-end) + 16px + var(--control-padding-x)); padding-inline-end: var(--control-select-indicator-padding); }`)
  })

  it('moves the arrow to the other side in RTL', () => {
    expect(css).toContain(`:where([dir=rtl]) ${select} { --control-select-bg-position: left var(--input-icon-padding-end) center; }`)
  })

  it('reserves the room of a leading icon in a combobox only when there is one', () => {
    expect(css).toContain('.input-icon .form-control:not(:first-child), .input-icon .form-select:not(:first-child, .combobox-toggle), .input-icon .input-icon-addon ~ .combobox-toggle { padding-inline-start: var(--input-icon-padding-start); }')
  })
})
