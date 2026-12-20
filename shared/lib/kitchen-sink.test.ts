import { describe, expect, it } from 'vitest'
import { grayUsage, sassTiming, sassValue, usedIcons } from './kitchen-sink'

const source = `$btn-transition-duration: 0.15s !default;
$btn-transition-timing: ease-in-out !default;
$carousel-duration: 0.6s !default;
$carousel-transition: transform $carousel-duration cubic-bezier(0.23, 1, 0.32, 1) !default;
$panel-fade: 320ms linear !default;
`

describe('sassValue', () => {
  it('replaces the variables inside a value', () => {
    expect(sassValue(source, 'carousel-transition')).toBe('transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)')
  })

  it('throws on an unknown variable', () => {
    expect(() => sassValue(source, 'missing')).toThrow('"$missing" not found')
  })
})

describe('sassTiming', () => {
  it('joins a duration and an easing kept in two variables', () => {
    expect(sassTiming(source, ['btn-transition-duration', 'btn-transition-timing'])).toEqual({ duration: 150, easing: 'ease-in-out' })
  })

  it('reads both from one transition', () => {
    expect(sassTiming(source, ['carousel-transition'])).toEqual({ duration: 600, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
    expect(sassTiming(source, ['panel-fade'])).toEqual({ duration: 320, easing: 'linear' })
  })

  it('throws when a part is missing', () => {
    expect(() => sassTiming(source, ['btn-transition-duration'])).toThrow('No duration and easing')
  })
})

describe('grayUsage', () => {
  it('does not count the definition of a step as a use', () => {
    const sources = ['$gray-50: #fff !default;\n$gray-500: #777 !default;\n--gray-50: #{$gray-50};', 'color: var(--gray-500);']
    expect(grayUsage(['50', '500'], sources)).toEqual([
      { step: '50', used: false },
      { step: '500', used: true },
    ])
  })
})

describe('usedIcons', () => {
  it('finds names in props and data and skips unknown ones', () => {
    const sources = ['<Icon name="star" />', '<Button icon="edit" iconEnd="star" />', "{ icon: 'truck' }", '<Empty icon="nope" />', '{ "icon": "bell" }']
    expect(usedIcons(sources, new Set(['star', 'edit', 'truck', 'bell']))).toEqual(['bell', 'edit', 'star', 'truck'])
  })
})
