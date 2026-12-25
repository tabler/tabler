import { describe, expect, it } from 'vitest'
import { bundles, readBundles, type BundleManifest } from './bundles'

const manifest: BundleManifest = {
  js: [
    { name: 'tabler', kind: 'main', cdn: true },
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

  it('makes a map file extend the `tablerVectorMaps` global', () => {
    expect(read.jsGlobal('maps/world')).toEqual({ name: 'tablerVectorMaps', extend: true })
  })

  it('throws on a bundle the manifest does not have, and lists the ones it has', () => {
    expect(() => read.jsGlobal('tabler-chart')).toThrow('"tabler-chart" is not a bundle in packages/core/bundles.json (tabler, tabler-theme, tabler-map, maps/world)')
  })
})

describe('cssPlugins', () => {
  it('lists the plugin sheets by the name a page asks for, in manifest order', () => {
    expect(read.cssPlugins()).toEqual(['flags'])
  })
})

describe('distFiles', () => {
  it('lists four variants per stylesheet and per bundle', () => {
    const files = read.distFiles()
    expect(files).toHaveLength((3 + 4) * 4)
    expect(files).toEqual(expect.arrayContaining(['dist/css/tabler-props.css', 'dist/css/tabler-props.min.css', 'dist/css/tabler-props.rtl.css', 'dist/css/tabler-props.rtl.min.css']))
    expect(files).toEqual(expect.arrayContaining(['dist/js/maps/world.js', 'dist/js/maps/world.min.js', 'dist/js/maps/world.esm.js', 'dist/js/maps/world.esm.min.js']))
  })
})

describe('cdnFiles', () => {
  it('lists the minified file of every cdn bundle, both directions for a stylesheet', () => {
    expect(read.cdnFiles('2.0.0')).toEqual(['dist/css/tabler.min.css', 'dist/css/tabler.rtl.min.css', 'dist/css/tabler-flags.min.css', 'dist/css/tabler-flags.rtl.min.css', 'dist/js/tabler.min.js', 'dist/js/tabler-theme.min.js', 'dist/js/tabler-map.min.js'])
  })

  it('leaves out a bundle a later release added', () => {
    expect(read.cdnFiles('1.6.9')).toEqual(['dist/css/tabler.min.css', 'dist/css/tabler.rtl.min.css', 'dist/js/tabler.min.js', 'dist/js/tabler-theme.min.js'])
  })

  it('compares versions by number, not by text', () => {
    expect(read.cdnFiles('1.9.0')).not.toContain('dist/css/tabler-flags.min.css')
    expect(read.cdnFiles('1.10.0')).toContain('dist/css/tabler-flags.min.css')
    expect(read.cdnFiles('1.7.0')).toContain('dist/js/tabler-map.min.js')
  })
})

describe('packages/core/bundles.json', () => {
  it('has unique names', () => {
    for (const names of [bundles.js.map((bundle) => bundle.name), bundles.css.map((sheet) => sheet.name)]) expect(new Set(names).size).toBe(names.length)
  })

  it('has exactly one main bundle and one main stylesheet, both named tabler', () => {
    expect(bundles.js.filter((bundle) => bundle.kind === 'main').map((bundle) => bundle.name)).toEqual(['tabler'])
    expect(bundles.css.filter((sheet) => !sheet.plugin && sheet.cdn).map((sheet) => sheet.name)).toEqual(['tabler'])
  })

  it('keeps every map file under maps/, where the vector map looks for it', () => {
    for (const bundle of bundles.js) expect(bundle.name.startsWith('maps/')).toBe(bundle.kind === 'map')
  })
})
