import { describe, expect, it } from 'vitest'
import { colorClass, themeClassColors, themeSubtle } from './theme-class'

describe('themeClassColors', () => {
  it('has every theme color except the two reserved names', () => {
    expect(themeClassColors).toContain('primary')
    expect(themeClassColors).toContain('cyan')
    expect(themeClassColors).not.toContain('dark')
    expect(themeClassColors).not.toContain('muted')
  })
})

describe('colorClass', () => {
  it('returns the theme class for a color that has one', () => {
    expect(colorClass('alert', 'success')).toBe('theme-success')
    expect(colorClass('stepper', 'green')).toBe('theme-green')
  })

  it('keeps the color class of the component for a reserved name', () => {
    expect(colorClass('banner', 'dark')).toBe('banner-dark')
    expect(colorClass('signal', 'muted')).toBe('signal-muted')
  })

  it('keeps the color class of the component for an unknown color', () => {
    expect(colorClass('shape', 'gray-500')).toBe('shape-gray-500')
  })

  it('returns nothing without a color', () => {
    expect(colorClass('alert', undefined)).toBeUndefined()
    expect(colorClass('alert', '')).toBeUndefined()
  })
})

describe('themeSubtle', () => {
  it('adds the soft tint to the theme class', () => {
    expect(themeSubtle('green')).toBe('theme-green theme-subtle')
  })

  it('falls back to secondary for a reserved name', () => {
    expect(themeSubtle('dark')).toBe('theme-secondary theme-subtle')
  })

  it('builds the tint of white from the utilities', () => {
    expect(themeSubtle('white')).toBe('bg-white bg-opacity-10 fg-white')
  })
})
