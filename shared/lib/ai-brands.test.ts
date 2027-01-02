import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import models from '../data/ai-models.json'
import { aiBrand, aiBrands, aiLogo } from './ai-brands'

describe('aiBrands', () => {
  it('lists every logo file once', () => {
    const files = readdirSync(new URL('../static/ai-brands', import.meta.url)).filter((file) => file.endsWith('.svg'))
    expect(aiBrands.map((brand) => `${brand.slug}.svg`).sort()).toEqual(files.sort())
  })

  it('has the brand of every demo model', () => {
    for (const model of models) expect(aiBrand(model.brand).slug).toBe(model.brand)
  })

  it('throws on an unknown brand', () => {
    expect(() => aiBrand('nope')).toThrow('Unknown AI brand "nope"')
  })
})

describe('aiLogo', () => {
  it('inlines a single-color logo so it follows the text color', () => {
    const logo = aiLogo('openai', 'icon icon-md')
    expect(logo).toMatch(/^<svg aria-hidden="true" focusable="false" class="icon icon-md" /)
    expect(logo).toContain('currentColor')
  })

  it('links a logo that has its own colors', () => {
    expect(aiLogo('deepseek')).toBe('<img src="./static/ai-brands/deepseek.svg" class="icon" alt="">')
  })
})
