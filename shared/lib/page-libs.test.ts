import { describe, expect, it } from 'vitest'
import { resolvePageLibs, type Lib } from './page-libs'

const url = (path: string) => `/${path}`
const base = { layout: 'TestLayout', minified: false, url }

const catalog: Record<string, Lib> = {
  charts: { npm: 'charts-pkg', js: ['dist/charts.min.js'] },
  select: { npm: 'select-pkg', js: ['dist/select.js'], css: ['dist/select.css'] },
  map: { npm: 'map-pkg', addon: 'tabler-map', css: ['dist/map.css'] },
  vector: { addon: 'tabler-vector-map', maps: ['world', 'europe'] },
  esm: { npm: 'esm-pkg', module: { file: 'dist/esm.mjs', global: 'EsmLib' } },
  cdn: { js: ['https://cdn.example.com/lib.js'], css: ['http://cdn.example.com/lib.css'] },
}

describe('resolvePageLibs', () => {
  it('loads nothing for a page that asks for nothing', () => {
    expect(resolvePageLibs(base, catalog)).toEqual({ pluginCss: [], libCss: [], libJs: [], libModules: [], addons: [], maps: [] })
  })

  it('serves library files from dist/libs/<npm>/ and keeps their own file names', () => {
    const result = resolvePageLibs({ ...base, minified: true, libs: ['select', 'charts'] }, catalog)
    expect(result.libJs).toEqual(['/dist/libs/charts-pkg/dist/charts.min.js', '/dist/libs/select-pkg/dist/select.js'])
    expect(result.libCss).toEqual(['/dist/libs/select-pkg/dist/select.css'])
  })

  it('orders libraries as the catalog does, not as the page lists them', () => {
    const forward = resolvePageLibs({ ...base, libs: ['charts', 'select'] }, catalog)
    const backward = resolvePageLibs({ ...base, libs: ['select', 'charts'] }, catalog)
    expect(backward).toEqual(forward)
  })

  it('uses an external url as it is', () => {
    const result = resolvePageLibs({ ...base, libs: ['cdn'], url: (path) => `../${path}?v=1` }, catalog)
    expect(result.libJs).toEqual(['https://cdn.example.com/lib.js'])
    expect(result.libCss).toEqual(['http://cdn.example.com/lib.css'])
  })

  it('builds every local url with the function of the layout', () => {
    const result = resolvePageLibs({ ...base, libs: ['select', 'map', 'vector', 'esm'], cssPlugins: ['flags'], url: (path) => `../${path}?v=1` }, catalog)
    expect(result).toEqual({
      pluginCss: ['../dist/css/tabler-flags.css?v=1', '../dist/css/tabler-vendors.css?v=1'],
      libCss: ['../dist/libs/select-pkg/dist/select.css?v=1', '../dist/libs/map-pkg/dist/map.css?v=1'],
      libJs: ['../dist/libs/select-pkg/dist/select.js?v=1'],
      libModules: [{ url: '../dist/libs/esm-pkg/dist/esm.mjs?v=1', global: 'EsmLib' }],
      addons: ['../dist/js/tabler-map.js?v=1', '../dist/js/tabler-vector-map.js?v=1'],
      maps: ['../dist/js/maps/world.js?v=1', '../dist/js/maps/europe.js?v=1'],
    })
  })

  it('loads the .min files of add-ons, maps and plugin sheets when minified', () => {
    const result = resolvePageLibs({ ...base, minified: true, libs: ['map', 'vector'], cssPlugins: ['flags'] }, catalog)
    expect(result.addons).toEqual(['/dist/js/tabler-map.min.js', '/dist/js/tabler-vector-map.min.js'])
    expect(result.maps).toEqual(['/dist/js/maps/world.min.js', '/dist/js/maps/europe.min.js'])
    expect(result.pluginCss).toEqual(['/dist/css/tabler-flags.min.css', '/dist/css/tabler-vendors.min.css'])
  })

  describe('plugin sheets', () => {
    it('adds vendors only when the page has a library', () => {
      expect(resolvePageLibs({ ...base, cssPlugins: ['flags'] }, catalog).pluginCss).toEqual(['/dist/css/tabler-flags.css'])
      expect(resolvePageLibs({ ...base, libs: ['charts'] }, catalog).pluginCss).toEqual(['/dist/css/tabler-vendors.css'])
    })

    it('follows the order of site.cssPlugins and loads each sheet once', () => {
      const result = resolvePageLibs({ ...base, libs: ['charts'], cssPlugins: ['themes', 'payments', 'flags'], alwaysCssPlugins: ['themes', 'vendors'] }, catalog)
      expect(result.pluginCss).toEqual(['/dist/css/tabler-flags.css', '/dist/css/tabler-payments.css', '/dist/css/tabler-vendors.css', '/dist/css/tabler-themes.css'])
    })

    it('loads the sheets of the layout on a page that asks for nothing', () => {
      expect(resolvePageLibs({ ...base, alwaysCssPlugins: ['themes'] }, catalog).pluginCss).toEqual(['/dist/css/tabler-themes.css'])
    })

    it('loads the .rtl variant when asked', () => {
      expect(resolvePageLibs({ ...base, minified: true, rtl: true, cssPlugins: ['flags'] }, catalog).pluginCss).toEqual(['/dist/css/tabler-flags.rtl.min.css'])
    })
  })

  describe('unknown names', () => {
    it('throws on an unknown page library, naming the layout', () => {
      expect(() => resolvePageLibs({ ...base, libs: ['charts', 'chartz', 'nope'] }, catalog)).toThrow('TestLayout: unknown page libraries "chartz", "nope" - use a key from packages/core/libs.json')
    })

    it('throws on an unknown css plugin, from the page or from the layout', () => {
      expect(() => resolvePageLibs({ ...base, cssPlugins: ['flag'] }, catalog)).toThrow('TestLayout: unknown css plugins "flag" - use a name from site.cssPlugins')
      expect(() => resolvePageLibs({ ...base, alwaysCssPlugins: ['theme'] }, catalog)).toThrow('unknown css plugins "theme"')
    })
  })

  describe('packages/core/libs.json', () => {
    it('resolves every library in it', () => {
      const result = resolvePageLibs({ ...base, libs: ['apexcharts', 'vector-map', 'maplibre-gl'] })
      expect(result.libJs).toEqual(['/dist/libs/apexcharts/dist/apexcharts.min.js'])
      expect(result.addons).toEqual(['/dist/js/tabler-vector-map.js', '/dist/js/tabler-map.js'])
      expect(result.maps).toEqual(['/dist/js/maps/world.js'])
    })
  })
})
