import { expect, it } from 'vitest'
import { themeColors as coreColors } from '../../../packages/astro/src/lib/tokens'
import { themeColors } from '../src'

it('has the colors of core', () => {
  expect(themeColors).toEqual(coreColors)
})
