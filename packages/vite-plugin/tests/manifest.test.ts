import { describe, expect, it } from 'vitest'
import { activeComponents, bundleName, type PurgeManifest } from '../src/manifest.js'

const manifest: PurgeManifest = {
  version: 1,
  states: ['show'],
  skip: [],
  components: {
    'modal': { triggers: ['modal'], classes: ['modal-backdrop'] },
    'number-input': { triggers: ['number-input', 'numberinput'], classes: ['btn'] },
    'tooltip': { triggers: ['tooltip'], classes: ['tooltip-inner'] },
  },
}

describe('activeComponents', () => {
  it('turns a component on by its trigger word', () => {
    expect(activeComponents(manifest, new Set(['data-bs-toggle', 'modal']))).toEqual(['modal'])
  })

  it('compares without case, for an import of the class', () => {
    expect(activeComponents(manifest, new Set(['NumberInput', 'Tooltip']))).toEqual(['number-input', 'tooltip'])
  })

  it('adds the components that are forced on', () => {
    expect(activeComponents(manifest, new Set(), ['tooltip'])).toEqual(['tooltip'])
  })
})

describe('bundleName', () => {
  it('strips the variant suffixes', () => {
    expect(bundleName('/x/dist/css/tabler.rtl.min.css')).toBe('tabler')
    expect(bundleName('/x/dist/css/tabler-vendors.min.css')).toBe('tabler-vendors')
    expect(bundleName('/x/dist/css/tabler-flags.css')).toBe('tabler-flags')
  })
})
