import { describe, expect, it } from 'vitest'
import { createCdnSnippets } from './cdn-snippets'

const cdnUrl = 'https://cdn.example/npm/@tabler/core@1.2.3'
const files = ['dist/css/tabler.min.css', 'dist/css/tabler-flags.min.css', 'dist/css/tabler-payments.min.css', 'dist/js/tabler.min.js', 'dist/js/tabler-theme.min.js', 'dist/js/tabler-map.min.js', 'dist/js/maps/world.min.js']
const sri = { version: '1.2.3', files: { 'dist/css/tabler.min.css': 'sha384-css', 'dist/js/tabler.min.js': 'sha384-js', 'dist/js/tabler-map.min.js': 'sha384-map' } }
const snippets = createCdnSnippets({ cdnUrl, version: '1.2.3', sri, files })

describe('tags', () => {
  it('carry the hash of the file and `crossorigin`', () => {
    expect(snippets.cdnCssTag()).toBe(`<link rel="stylesheet" href="${cdnUrl}/dist/css/tabler.min.css" integrity="sha384-css" crossorigin="anonymous" />`)
    expect(snippets.cdnJsTag()).toBe(`<script src="${cdnUrl}/dist/js/tabler.min.js" integrity="sha384-js" crossorigin="anonymous"></script>`)
  })

  it('go out without `integrity` when the file has no hash yet', () => {
    expect(snippets.cdnThemeJsTag()).toBe(`<script src="${cdnUrl}/dist/js/tabler-theme.min.js"></script>`)
  })

  // A hash of another version would make the browser block the file.
  it('go out without `integrity` when the hashes are for another version', () => {
    const stale = createCdnSnippets({ cdnUrl, version: '1.2.4', sri, files })
    expect(stale.cdnJsTag()).toBe(`<script src="${cdnUrl}/dist/js/tabler.min.js"></script>`)
  })

  it('put `defer` after the hash on the map add-on', () => {
    expect(snippets.cdnMapJsTag()).toBe(`<script src="${cdnUrl}/dist/js/tabler-map.min.js" integrity="sha384-map" crossorigin="anonymous" defer></script>`)
  })

  it('take a bundle in a subdirectory by its name', () => {
    expect(snippets.cdnScriptTag('maps/world')).toBe(`<script src="${cdnUrl}/dist/js/maps/world.min.js"></script>`)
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
