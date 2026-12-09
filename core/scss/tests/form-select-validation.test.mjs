import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const compile = (file) =>
  compileSass(path.join(scssDir, file), { loadPaths: ['node_modules'], style: 'expanded' }).css.replace(/\s+/g, ' ')

describe('validated select feedback icon', () => {
  it.each(['bootstrap/forms/_validation.scss', 'ui/forms/_combobox.scss'])('reserves the room of the icon it draws (%s)', (file) => {
    const css = compile(file)
    expect(css).toContain('padding-inline-end: calc(var(--control-select-indicator-padding) + 1.25rem + var(--control-padding-x));')
    expect(css).not.toContain('--control-select-indicator-padding) + 1.8125rem')
  })
})
