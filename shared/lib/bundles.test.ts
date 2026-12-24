import { describe, expect, it } from 'vitest'
import { bundles, readBundles, type BundleManifest } from './bundles'

const manifest: BundleManifest = {
  js: [
    { name: 'tabler', kind: 'main', cdn: true },
    { name: 'tabler-core', kind: 'core', cdn: true },
    { name: 'tabler-datepicker', kind: 'plugin', cdn: true },
    { name: 'tabler-theme', kind: 'standalone', cdn: true },
    { name: 'tabler-map', kind: 'addon', cdn: true, addedIn: '1.7.0' },
    { name: 'maps/world', kind: 'map', cdn: false },
  ],
  css: [
    { name: 'tabler', cdn: true },
    { name: 'tabler-flags', plugin: true, cdn: true, addedIn: '1.10.0' },
    { name: 'tabler-props', cdn: false },
  ],
}
const read = readBundles(manifest)

describe('jsGlobal', () => {
  it('names the global of a main or standalone bundle after the file', () => {
    expect(read.jsGlobal('tabler')).toEqual({ name: 'tabler', extend: false })
    expect(read.jsGlobal('tabler-theme')).toEqual({ name: 'tabler-theme', extend: false })
  })

  it('makes an add-on extend the `tabler` global', () => {
    expect(read.jsGlobal('tabler-map')).toEqual({ name: 'tabler', extend: true })
  })

  it('makes the core bundle create the `tabler` global and a plugin extend it', () => {
    expect(read.jsGlobal('tabler-core')).toEqual({ name: 'tabler', extend: false })
    expect(read.jsGlobal('tabler-datepicker')).toEqual({ name: 'tabler', extend: true })
  })

  it('makes a map file extend the `tablerVectorMaps` global', () => {
    expect(read.jsGlobal('maps/world')).toEqual({ name: 'tablerVectorMaps', extend: true })
  })

  it('throws on a bundle the manifest does not have, and lists the ones it has', () => {
    expect(() => read.jsGlobal('tabler-chart')).toThrow('"tabler-chart" is not a bundle in core/bundles.json (tabler, tabler-core, tabler-datepicker, tabler-theme, tabler-map, maps/world)')
  })
})

describe('jsShared', () => {
  it('lists the core bundle and the plugin bundles', () => {
    expect(read.jsShared().map((bundle) => bundle.name)).toEqual(['tabler-core', 'tabler-datepicker'])
  })
})

describe('cssPlugins', () => {
  it('lists the plugin sheets by the name a page asks for, in manifest order', () => {
    expect(read.cssPlugins()).toEqual(['flags'])
  })
})

describe('distFiles', () => {
  it('lists four variants per stylesheet and per bundle, and the shared file of the ES module builds', () => {
    const files = read.distFiles()
    expect(files).toHaveLength((3 + 6) * 4 + 2)
    expect(files).toEqual(expect.arrayContaining(['dist/js/tabler-base.esm.js', 'dist/js/tabler-base.esm.min.js']))
    expect(files).toEqual(expect.arrayContaining(['dist/css/tabler-props.css', 'dist/css/tabler-props.min.css', 'dist/css/tabler-props.rtl.css', 'dist/css/tabler-props.rtl.min.css']))
    expect(files).toEqual(expect.arrayContaining(['dist/js/maps/world.js', 'dist/js/maps/world.min.js', 'dist/js/maps/world.esm.js', 'dist/js/maps/world.esm.min.js']))
  })

  it('lists no shared file when no bundle shares one', () => {
    const files = readBundles({ js: manifest.js.filter((bundle) => bundle.kind !== 'core' && bundle.kind !== 'plugin'), css: [] }).distFiles()
    expect(files).toHaveLength(4 * 4)
    expect(files.some((file) => file.includes('tabler-base'))).toBe(false)
  })
})

describe('cdnFiles', () => {
  it('lists the minified file of every cdn bundle, both directions for a stylesheet', () => {
    expect(read.cdnFiles('2.0.0')).toEqual([
      'dist/css/tabler.min.css',
      'dist/css/tabler.rtl.min.css',
      'dist/css/tabler-flags.min.css',
      'dist/css/tabler-flags.rtl.min.css',
      'dist/js/tabler.min.js',
      'dist/js/tabler-core.min.js',
      'dist/js/tabler-datepicker.min.js',
      'dist/js/tabler-theme.min.js',
      'dist/js/tabler-map.min.js',
    ])
  })

  it('leaves out a bundle a later release added', () => {
    expect(read.cdnFiles('1.6.9')).toEqual(['dist/css/tabler.min.css', 'dist/css/tabler.rtl.min.css', 'dist/js/tabler.min.js', 'dist/js/tabler-core.min.js', 'dist/js/tabler-datepicker.min.js', 'dist/js/tabler-theme.min.js'])
  })

  it('compares versions by number, not by text', () => {
    expect(read.cdnFiles('1.9.0')).not.toContain('dist/css/tabler-flags.min.css')
    expect(read.cdnFiles('1.10.0')).toContain('dist/css/tabler-flags.min.css')
    expect(read.cdnFiles('1.7.0')).toContain('dist/js/tabler-map.min.js')
  })
})

describe('core/bundles.json', () => {
  it('has unique names', () => {
    for (const names of [bundles.js.map((bundle) => bundle.name), bundles.css.map((sheet) => sheet.name)]) expect(new Set(names).size).toBe(names.length)
  })

  it('has exactly one main bundle, and one main stylesheet with its two halves', () => {
    expect(bundles.js.filter((bundle) => bundle.kind === 'main').map((bundle) => bundle.name)).toEqual(['tabler'])
    expect(bundles.css.filter((sheet) => !sheet.plugin && sheet.cdn).map((sheet) => sheet.name)).toEqual(['tabler', 'tabler-core', 'tabler-plugins'])
  })

  it('has exactly one core bundle, named tabler-core, and names every plugin bundle tabler-<plugin>', () => {
    expect(bundles.js.filter((bundle) => bundle.kind === 'core').map((bundle) => bundle.name)).toEqual(['tabler-core'])
    for (const bundle of bundles.js.filter((entry) => entry.kind === 'plugin')) expect(bundle.name).toMatch(/^tabler-[a-z-]+$/)
  })

  it('keeps every map file under maps/, where the vector map looks for it', () => {
    for (const bundle of bundles.js) expect(bundle.name.startsWith('maps/')).toBe(bundle.kind === 'map')
  })
})
