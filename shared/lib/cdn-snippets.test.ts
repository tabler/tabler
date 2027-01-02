import { describe, expect, it } from 'vitest'
import type { JsBundleKind } from './bundles'
import { createCdnSnippets } from './cdn-snippets'

const cdnUrl = 'https://cdn.example/npm/@tabler/core@1.2.3'
const files = ['dist/css/tabler.min.css', 'dist/css/tabler-flags.min.css', 'dist/css/tabler-payments.min.css', 'dist/js/tabler.min.js', 'dist/js/tabler-theme.min.js', 'dist/js/tabler-map.min.js', 'dist/js/maps/world.min.js']
const sri = { version: '1.2.3', files: { 'dist/css/tabler.min.css': 'sha384-css', 'dist/js/tabler.min.js': 'sha384-js', 'dist/js/tabler-map.min.js': 'sha384-map', 'dist/js/maps/world.min.js': 'sha384-world' } }
const kinds: Record<string, JsBundleKind> = { 'tabler': 'main', 'tabler-theme': 'standalone', 'tabler-map': 'addon', 'tabler-vector-map': 'addon', 'maps/world': 'map' }
const kindOf = (name: string): JsBundleKind => kinds[name] ?? 'main'
const snippets = createCdnSnippets({ cdnUrl, version: '1.2.3', sri, files, kindOf })

describe('tags', () => {
  it('carry the hash of the file and `crossorigin`', () => {
    expect(snippets.cdnCssTag()).toBe(`<link rel="stylesheet" href="${cdnUrl}/dist/css/tabler.min.css" integrity="sha384-css" crossorigin="anonymous" />`)
    expect(snippets.cdnJsTag()).toBe(`<script type="module" src="${cdnUrl}/dist/js/tabler.min.js" integrity="sha384-js" crossorigin="anonymous"></script>`)
  })

  it('go out without `integrity` when the file has no hash yet', () => {
    expect(snippets.cdnThemeJsTag()).toBe(`<script src="${cdnUrl}/dist/js/tabler-theme.min.js"></script>`)
  })

  // A hash of another version would make the browser block the file.
  it('go out without `integrity` when the hashes are for another version', () => {
    const stale = createCdnSnippets({ cdnUrl, version: '1.2.4', sri, files, kindOf })
    expect(stale.cdnJsTag()).toBe(`<script type="module" src="${cdnUrl}/dist/js/tabler.min.js"></script>`)
  })

  it('load the main bundle and add-ons as modules, without `defer`', () => {
    expect(snippets.cdnMapJsTag()).toBe(`<script type="module" src="${cdnUrl}/dist/js/tabler-map.min.js" integrity="sha384-map" crossorigin="anonymous"></script>`)
  })

  // The color mode script has to run before the first paint; a module is always deferred.
  it('keep the standalone theme script classic', () => {
    expect(snippets.cdnThemeJsTag()).not.toContain('type="module"')
  })

  const mapUrl = `${cdnUrl}/dist/js/maps/world.min.js`
  const mapImport = `<script type="module">import * as maps from '${mapUrl}'; Object.assign((window.tablerVectorMaps ??= {}), maps);</script>`

  // An `import` cannot carry `integrity`; the preload of the same url does, and the import gets that module.
  it('register a map in `tablerVectorMaps` from an inline module, verified by a `modulepreload` link', () => {
    expect(snippets.cdnScriptTag('maps/world')).toBe(`<link rel="modulepreload" href="${mapUrl}" integrity="sha384-world" crossorigin="anonymous" />\n${mapImport}`)
  })

  it('leave the `modulepreload` link out when the map has no hash for this version', () => {
    const stale = createCdnSnippets({ cdnUrl, version: '1.2.4', sri, files, kindOf })
    expect(stale.cdnScriptTag('maps/world')).toBe(mapImport)
  })
})

describe('snippets', () => {
  it('pair the core stylesheet with the core bundle', () => {
    expect(snippets.cdnPackageSnippet()).toBe(`${snippets.cdnCssTag()}\n${snippets.cdnJsTag()}`)
  })

  it('give one <link> per plugin sheet, in the order asked', () => {
    expect(snippets.cdnPluginSnippet(['payments', 'flags'])).toBe(`<link rel="stylesheet" href="${cdnUrl}/dist/css/tabler-payments.min.css" />\n<link rel="stylesheet" href="${cdnUrl}/dist/css/tabler-flags.min.css" />`)
  })
})

describe('a file that is not a CDN file', () => {
  it('gets no tag', () => {
    expect(() => snippets.cdnScriptTag('tabler-vector-map')).toThrow('dist/js/tabler-vector-map.min.js is not a CDN file of @tabler/core 1.2.3')
    expect(() => snippets.cdnPluginSnippet(['props'])).toThrow('dist/css/tabler-props.min.css is not a CDN file')
  })
})
