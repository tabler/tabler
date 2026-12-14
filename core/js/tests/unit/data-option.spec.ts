import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { dataOption } from '../../src/data-option'

describe('dataOption', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
  })

  const button = (attributes: string): HTMLElement => {
    fixtureEl.innerHTML = `<button ${attributes}></button>`
    return fixtureEl.querySelector('button')!
  }

  it('should read the option from its own data attribute first', () => {
    expect(dataOption(button('data-bs-placement="top" data-bs-config=\'{"placement":"left"}\''), 'placement')).toBe('top')
  })

  it('should fall back to data-bs-config', () => {
    expect(dataOption(button('data-bs-config=\'{"placement":"left","delay":500}\''), 'placement')).toBe('left')
    expect(dataOption(button('data-bs-config=\'{"delay":500}\''), 'delay')).toBe(500)
  })

  it('should return undefined when the option is not set', () => {
    expect(dataOption(button(''), 'placement')).toBeUndefined()
    expect(dataOption(button('data-bs-config="broken"'), 'placement')).toBeUndefined()
  })
})
