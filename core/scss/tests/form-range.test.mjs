import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded
const root = postcss.parse(css)

/** Every value of `prop` in the rules that have `selector` in their list, optionally only inside an at-rule. */
function values(selector, prop, atRule = null) {
  const found = []
  root.walkRules((rule) => {
    const inside = rule.parent.type === 'atrule' && rule.parent.name !== 'layer' ? `${rule.parent.name} ${rule.parent.params}` : null
    if (rule.selectors.includes(selector) && inside === atRule) rule.walkDecls(prop, (decl) => void found.push(decl.value))
  })
  return found
}

const half = 'var(--tblr-range-thumb-width) / 2'
const travel = '(100% - var(--tblr-range-thumb-width))'

describe('.form-range', () => {
  it('declares the tokens on .form-range only, so the input of a wrapper inherits them', () => {
    expect(values('.form-range', '--tblr-range-fill-to')).toEqual(['0%'])
    expect(values('.form-range', '--tblr-range-tick-width')).toEqual(['1px'])
    expect(values('.form-range-input', '--tblr-range-track-height')).toEqual([])
    expect(values('.form-range-input', '--tblr-range-tick-width')).toEqual([])
  })

  it('styles .form-range-input like the input with .form-range', () => {
    for (const selector of ['', ':focus', '::-webkit-slider-thumb', '::-webkit-slider-runnable-track', '::-moz-range-thumb', '::-moz-range-track', ':disabled', ':disabled::-webkit-slider-thumb', ':disabled::-moz-range-thumb']) {
      const rules = []
      root.walkRules((rule) => {
        if (rule.selectors.includes(`.form-range${selector}`) && rule.nodes.some((node) => node.type === 'decl' && !node.prop.startsWith('--'))) rules.push(rule.selectors)
      })

      expect(rules.length, selector).toBeGreaterThan(0)
      for (const selectors of rules) {
        expect(selectors, selector).toContain(`.form-range-input${selector}`)
      }
    }
  })

  it('turns a .form-range that is not an input into the wrapper', () => {
    expect(values('.form-range:not(input)', 'position')).toEqual(['relative'])
    expect(values('.form-range:not(input)', 'height')).toEqual(['auto'])
    expect(values('.form-range', 'position')).toEqual([])
  })

  it('ends the fill under the centre of the thumb, and only when the plugin set the ratio', () => {
    // The fallback of -1 ends the fill before the start of the track: no fill without the plugin
    expect(values('.form-range-input', '--tblr-range-fill-to')).toEqual([`calc(${half} + var(--tblr-range-fill, -1) * ${travel})`])
  })

  it('mirrors the fill with the direction', () => {
    const tracks = values('.form-range-input::-webkit-slider-runnable-track', 'background-image').concat(values('.form-range-input::-moz-range-track', 'background-image'))

    expect(tracks.length).toBe(2)
    for (const track of tracks) {
      expect(track).toContain('linear-gradient(calc(var(--tblr-dir) * 90deg)')
    }
  })

  it('mutes the fill of a disabled input', () => {
    expect(values('.form-range-input:disabled', '--tblr-range-fill-bg')).toEqual(['var(--tblr-range-thumb-disabled-bg)'])
    expect(values('.form-range:disabled', '--tblr-range-fill-bg')).toEqual([])
  })

  it('puts the bubble over the centre of the thumb with logical properties', () => {
    expect(values('.form-range-bubble', 'position')).toEqual(['absolute'])
    expect(values('.form-range-bubble', 'inset-inline-start')).toEqual([`calc(${half} + var(--tblr-range-fill, 0) * ${travel})`])
    expect(values('.form-range-bubble', 'transform')).toEqual(['translateX(calc(var(--tblr-dir) * -50%))'])
    expect(values('.form-range-bubble', 'left')).toEqual([])
    expect(values('.form-range-bubble', 'pointer-events')).toEqual(['none'])
  })

  it('keeps room for the bubble from the attribute, before the plugin adds the element', () => {
    for (const selector of ['.form-range:has(> .form-range-bubble)', '.form-range:not(input)[data-bs-bubble]', '.form-range:not(input)[data-tblr-bubble]']) {
      expect(values(selector, 'margin-block-start').length, selector).toBe(1)
    }
  })

  it('insets the ticks by half a thumb and draws them from the tokens', () => {
    expect(values('.form-range-ticks', 'padding-inline')).toEqual([`calc(${half})`])
    expect(values('.form-range-tick', 'width')).toEqual(['0'])
    expect(values('.form-range-tick::before', 'width')).toEqual(['var(--tblr-range-tick-width)'])
    expect(values('.form-range-tick::before', 'height')).toEqual(['var(--tblr-range-tick-height)'])
    expect(values('.form-range-tick::before', 'background-color')).toEqual(['var(--tblr-range-tick-bg)'])
  })

  it('names system colors in forced-colors mode', () => {
    const forced = 'media (forced-colors: active)'

    expect(values('.form-range-input', '--tblr-range-fill-bg', forced)).toEqual(['Highlight'])
    expect(values('.form-range-input', '--tblr-range-thumb-bg', forced)).toEqual(['ButtonText'])
    expect(values('.form-range-input', '--tblr-range-track-bg', forced)).toEqual(['GrayText'])
    // The fill is a gradient, which forced colors remove unless the element opts out
    expect(values('.form-range-input', 'forced-color-adjust', forced)).toEqual(['none'])
    expect(values('.form-range', 'forced-color-adjust', forced)).toEqual([])
    expect(values('.form-range-tick::before', 'background-color', forced)).toEqual(['CanvasText'])
  })

  it('adds no transition, so there is nothing to switch off for reduced motion', () => {
    for (const selector of ['.form-range-bubble', '.form-range-ticks', '.form-range-tick', '.form-range-input']) {
      expect(values(selector, 'transition'), selector).toEqual([])
      expect(values(selector, 'animation'), selector).toEqual([])
    }
  })
})
