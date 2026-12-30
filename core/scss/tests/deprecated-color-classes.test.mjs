// The color classes of a component that a theme class replaces, such as
// `.alert-success`, are deprecated. They stay in the default build and go away
// with `$enable-deprecated: false`, except for the colors that have no theme
// class (`dark`, `muted`), which a component can get in no other way.
import { beforeAll, describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function selectorsWith(config) {
  const source = config ? `@use 'tabler' with (${config});` : `@use 'tabler';`
  const { css } = compileString(source, { loadPaths: [scssDir, 'node_modules'], logger: { warn: () => {}, debug: () => {} } })
  const selectors = new Set()
  postcss.parse(css).walkRules((rule) => rule.selectors.forEach((selector) => selectors.add(selector)))
  return selectors
}

const families = ['alert', 'banner', 'legend', 'signal', 'list-group-item']

let withDeprecated
let withoutDeprecated

beforeAll(() => {
  withDeprecated = selectorsWith('')
  withoutDeprecated = selectorsWith('$enable-deprecated: false')
})

describe('deprecated color classes', () => {
  it.each(families)('.%s-{color} is in the default build', (family) => {
    expect(withDeprecated.has(`.${family}-success`)).toBe(true)
    expect(withDeprecated.has(`.${family}-azure`)).toBe(true)
    expect(withDeprecated.has(`.${family}-dark`)).toBe(true)
  })

  it.each(families)('.%s-{color} goes away with $enable-deprecated: false', (family) => {
    expect(withoutDeprecated.has(`.${family}-success`)).toBe(false)
    expect(withoutDeprecated.has(`.${family}-azure`)).toBe(false)
  })

  it.each(families)('.%s-dark stays, because dark has no theme class', (family) => {
    expect(withoutDeprecated.has(`.${family}-dark`)).toBe(true)
  })

  it('keeps the theme classes and the components without the deprecated classes', () => {
    expect(withoutDeprecated.has('.theme-success')).toBe(true)
    expect(withoutDeprecated.has('.alert')).toBe(true)
    expect([...withoutDeprecated].some((selector) => selector.startsWith('.list-group-item:is(.theme-primary,'))).toBe(true)
  })

  it('leaves the color classes a theme does not replace', () => {
    expect(withoutDeprecated.has('.stepper-green-lt')).toBe(true)
    expect(withoutDeprecated.has('.list-marker-red')).toBe(true)
    expect(withoutDeprecated.has('.table-success')).toBe(true)
  })
})
