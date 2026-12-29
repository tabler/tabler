// Guards the stylesheet pipeline (.build/stylesheet-pipeline.ts) on short
// fixtures: each test is a break that once shipped because the stages were only
// run together by the build, where nothing asserted on their output.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildStylesheet } from '../../../../.build/stylesheet-pipeline.ts'

const flat = (css) => css.replace(/\s+/g, ' ')

describe('value comments', () => {
  // The prefix pass used to drop a comment that trails a value.
  it('keeps a comment that trails a value, also when the value reads a custom property', async () => {
    const source = ".a { margin-left: var(--gap) #{'/*keep*/'}; }"
    const { expanded } = await buildStylesheet({ source })
    expect(flat(expanded.css)).toContain('margin-left: var(--tblr-gap) /*keep*/')
  })
})

describe('minified variant', () => {
  it('keeps `@starting-style` and `@scope` (#3626)', async () => {
    const source = '.a { opacity: 1; @starting-style { opacity: 0; } } @scope (.card) to (.card-body) { img { border: 0; } }'
    const { min, warnings } = await buildStylesheet({ source }, { minify: true })
    expect(min.css).toContain('@starting-style{')
    expect(min.css).toContain('opacity:0')
    expect(min.css).toContain('@scope (.card) to (.card-body){img{border:0}}')
    expect(warnings).toEqual([])
  })

  it('is absent unless asked for', async () => {
    const { min } = await buildStylesheet({ source: '.a { margin-left: 1px; }' })
    expect(min).toBeUndefined()
  })

  it('does not rewrite, merge or reorder values, only their whitespace (#2793)', async () => {
    const source = '.a { width: 33.33333333%; background: linear-gradient(to right, #ff0000 0%, transparent 100%); margin: 0px; } .b { width: 33.33333333%; }'
    const { min } = await buildStylesheet({ source }, { minify: true })
    expect(min.css).toContain('.a{width:33.33333333%;background:linear-gradient(to right,#ff0000 0%,transparent 100%);margin:0px}')
    expect(min.css).toContain('.b{width:33.33333333%}')
  })
})

describe('banner', () => {
  it('is the first thing in every variant', async () => {
    const { expanded, min } = await buildStylesheet({ source: '.a { margin-left: 1px; }' }, { minify: true, banner: true })
    for (const { css } of [expanded, min]) expect(css.startsWith('/*!\n * Tabler v')).toBe(true)
  })

  it('is absent unless asked for', async () => {
    const { expanded } = await buildStylesheet({ source: '.a { margin-left: 1px; }' })
    expect(expanded.css.startsWith('.a {')).toBe(true)
  })
})

describe('custom property prefix', () => {
  it('is added to declarations and var() references, but not to vendor names', async () => {
    const { expanded } = await buildStylesheet({ source: '.a { --gap: 1px; --bs-gutter-x: var(--gap); }' })
    expect(flat(expanded.css)).toContain('.a { --tblr-gap: 1px; --bs-gutter-x: var(--tblr-gap); }')
  })

  it('is left out with `prefix: false`', async () => {
    const { expanded } = await buildStylesheet({ source: '.a { --gap: 1px; margin: var(--gap); }' }, { prefix: false })
    expect(flat(expanded.css)).toContain('.a { --gap: 1px; margin: var(--gap); }')
  })
})

describe('source maps', () => {
  // Every map describes the unminified css, so the css named in `sources`
  // has to be the text in `sourcesContent`, banner lines included (#2766, #2776).
  it('point every variant at the unminified css, named after the entry', async () => {
    const stylesheet = await buildStylesheet({ source: '.a { margin-left: 1px; }', name: 'fixture' }, { outDir: 'out', minify: true, banner: true })
    const { expanded, min } = stylesheet
    expect([expanded, min].map(({ file }) => file)).toEqual(['out/fixture.css', 'out/fixture.min.css'])

    for (const { file, css, map } of [expanded, min]) {
      const name = file.replace('out/', '')
      const parsed = JSON.parse(map)
      expect(parsed.file).toBe(name)
      expect(parsed.sources).toEqual(['fixture.css'])
      expect(parsed.sourcesContent[0]).toContain('/*!\n * Tabler v')
      expect(parsed.sourcesContent[0]).toContain('margin-left: 1px')
      expect(css.trimEnd().endsWith(`/*# sourceMappingURL=${name}.map */`)).toBe(true)
    }
  })
})

describe('tabler-fonts.scss', () => {
  const build = () => buildStylesheet(new URL('../tabler-fonts.scss', import.meta.url).pathname)

  // The font files are in dist/fonts, next to dist/css.
  it('points every @font-face at a file in packages/core/fonts', async () => {
    const { expanded } = await build()
    const files = [...expanded.css.matchAll(/url\(["']?\.\.\/fonts\/([^"')]+)/g)].map(([, file]) => file)
    expect(files).toHaveLength(8)
    for (const file of files) expect(existsSync(new URL(`../../fonts/${file}`, import.meta.url)), file).toBe(true)
  })

  it('puts the fonts first in the font variables', async () => {
    const { expanded } = await build()
    expect(expanded.css).toMatch(/--tblr-font-sans-serif: 'Inter Variable', system-ui/)
    expect(expanded.css).toMatch(/--tblr-font-monospace: 'JetBrains Mono Variable', ui-monospace/)
  })
})

describe('tabler.scss', () => {
  // A bundler resolves a url() in Sass from a folder we cannot know, so one
  // file reference here fails the build of every project that compiles Tabler.
  it('references no files', async () => {
    const { expanded } = await buildStylesheet(new URL('../tabler.scss', import.meta.url).pathname)
    expect(expanded.css.match(/url\((?!["']?(?:data:|#))[^)]*\)/g)).toBeNull()
  })
})
