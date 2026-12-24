import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).ltr
const root = postcss.parse(css)

/** Every value of `prop` in the rules whose selector list has a selector that `match` accepts. */
function values(match, prop) {
  const found = []
  root.walkRules((rule) => {
    if (rule.selectors.some((selector) => match(selector.replace(/["']/g, '')))) rule.walkDecls(prop, (decl) => void found.push(decl.value))
  })
  return found
}

const scope = { valid: 'form:is([data-bs-validate=valid], [data-tblr-validate=valid])', invalid: 'form:is([data-bs-validate], [data-tblr-validate])' }

describe('.form-adorn', () => {
  it('comes after .form-control, so its display wins', () => {
    const order = []
    root.walkRules((rule) => {
      for (const name of ['.form-control', '.form-adorn']) {
        if (rule.selectors.includes(name)) rule.walkDecls('display', (decl) => void order.push(`${name} ${decl.value}`))
      }
    })
    expect(order).toEqual(['.form-control block', '.form-adorn flex'])
  })

  it.each(['valid', 'invalid'])('takes the %s state of the inner field', (state) => {
    const wrappers = [`.form-adorn:has(> .form-ghost.is-${state})`, `.was-validated .form-adorn:has(> .form-ghost:${state})`, `${scope[state]} .form-adorn:has(> .form-ghost:is(:user-${state}))`]

    for (const wrapper of wrappers) {
      expect(values((selector) => selector === wrapper, 'border-color')).toEqual([`var(--tblr-form-${state}-border-color)`])
      expect(values((selector) => selector === `${wrapper} ~ .${state}-feedback`, 'display')).toEqual(['block'])
    }
  })

  it.each(['valid', 'invalid'])('shows the %s icon in the inner field and not on the frame', (state) => {
    expect(values((selector) => selector === `.form-ghost.is-${state}`, 'background-image')).toEqual([`var(--tblr-form-feedback-icon-${state})`])
    expect(values((selector) => selector.startsWith('.form-adorn:has('), 'background-image')).toEqual([])
  })

  it('writes the lite state after the state, so its border wins', () => {
    const borders = values((selector) => selector.startsWith('.form-adorn:has(> .form-ghost.is-invalid'), 'border-color')
    expect(borders.at(-1)).toBe('var(--tblr-border-color)')
  })
})
