import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass, compileString } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const compile = (file) => compileSass(path.join(scssDir, file), { loadPaths: ['node_modules'], style: 'expanded' }).css.replace(/\s+/g, ' ')

describe('validated select feedback icon', () => {
  it.each(['bootstrap/forms/_validation.scss', 'ui/forms/_combobox.scss'])('reserves the room of the icon it draws (%s)', (file) => {
    const css = compile(file)
    expect(css).toContain('padding-inline-end: calc(var(--control-select-indicator-padding) + 1.25rem + var(--control-padding-x));')
    expect(css).not.toContain('--control-select-indicator-padding) + 1.8125rem')
  })

  // A custom size sets both the room and the icon drawn in it
  const compileWith = (file) =>
    compileString(`@use 'config' with ($form-select-feedback-icon-size: 2rem 2rem);\n@use '${file}';`, {
      loadPaths: [scssDir, 'node_modules'],
      style: 'expanded',
    }).css.replace(/\s+/g, ' ')

  it('draws a custom icon size on the validated select', () => {
    expect(compileWith('ui/forms/validation')).toMatch(/\.form-select\.is-valid[^{]*\{ --form-feedback-icon-size: 2rem;/)
  })

  it('draws a custom icon size in the room the validated combobox reserves', () => {
    const toggle = compileWith('ui/forms/combobox').match(/\.combobox-native:valid \+ \.combobox-toggle[^{]*\{([^}]*)\}/)?.[1] ?? ''
    expect(toggle).toContain('--form-feedback-icon-size: 2rem;')
    expect(toggle).toContain('padding-inline-end: calc(var(--control-select-indicator-padding) + 2rem + var(--control-padding-x));')
  })
})
