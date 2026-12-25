import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile as compileSass } from 'sass'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileSass(path.join(scssDir, 'tabler.scss'), { loadPaths: ['node_modules'], style: 'expanded', quietDeps: true, logger: { warn() {}, debug() {} } })
const flat = css.replace(/\s+/g, ' ')

const scope = { valid: "form:is([data-bs-validate='valid'], [data-tblr-validate='valid'])", invalid: 'form:is([data-bs-validate], [data-tblr-validate])' }

describe('form[data-bs-validate]', () => {
  it.each(['valid', 'invalid'])('styles .form-control with :user-%s', (state) => {
    const selector = `${scope[state].replace(/'/g, '')} .form-control:is(:user-${state})`
    expect(flat.replace(/"/g, '')).toContain(selector)
  })

  it.each(['valid', 'invalid'])('shows .%s-feedback after :user-%s', (state) => {
    expect(flat.replace(/["']/g, '')).toMatch(new RegExp(`:is\\(:user-${state}\\) ~ \\.${state}-feedback`))
  })

  it('does not use :user-valid for the plain data-bs-validate mode', () => {
    expect(flat).not.toMatch(/form:is\(\[data-bs-validate\], \[data-tblr-validate\]\)[^{,]*:user-valid/)
  })

  it.each(['valid', 'invalid'])('gives the :user-%s icon the same size as .is-%s', (state) => {
    expect(flat.replace(/["']/g, '')).toMatch(new RegExp(`:is\\(:user-${state}\\)[^{]*\\{[^}]*--form-feedback-icon-size`))
  })

  it.each(['valid', 'invalid'])('keeps .was-validated and .is-%s selectors', (state) => {
    expect(flat).toContain(`.was-validated .form-control:${state}`)
    expect(flat).toContain(`.form-control.is-${state}`)
  })

  it('wraps the pseudo-class in :is() so older browsers drop only that rule', () => {
    expect(flat).not.toMatch(/form:is\(\[data-bs-validate[^{]*[^(]:user-(valid|invalid)/)
  })

  const plain = flat.replace(/["']/g, '')

  describe.each(['valid', 'invalid'])('composite fields in the %s state', (state) => {
    const user = scope[state].replace(/'/g, '')

    it.each([
      ['.phone-input', '> .phone-input-group > .form-control'],
      ['.otp', '> input'],
    ])('shows the feedback after %s', (box, field) => {
      expect(plain).toContain(`.was-validated ${box}:has(${field}:${state}) ~ .${state}-feedback`)
      expect(plain).toContain(`${user} ${box}:has(${field}:is(:user-${state})) ~ .${state}-feedback`)
    })

    it('colors the slots of .otp', () => {
      expect(plain).toContain(`.was-validated .otp:has(> input:${state}) .otp-slot`)
      expect(plain).toContain(`${user} .otp:has(> input:is(:user-${state})) .otp-slot`)
    })

    it('colors the toggle of a combobox', () => {
      expect(plain).toMatch(new RegExp(`\\.combobox-native:is\\(:user-${state}\\) \\+ \\.combobox-toggle \\{ border-color`))
    })
  })
})
