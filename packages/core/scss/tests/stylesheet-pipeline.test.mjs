// Guards the stylesheet pipeline (.build/stylesheet-pipeline.ts) on short
// fixtures: each test is a break that once shipped because the stages were only
// run together by the build, where nothing asserted on their output.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildStylesheet } from '../../../../.build/stylesheet-pipeline.ts'

const flat = (css) => css.replace(/\s+/g, ' ')

describe('rtl variant', () => {
  it('flips a physical property', async () => {
    const { ltr, rtl } = await buildStylesheet({ source: '.a { margin-left: 1px; }' }, { rtl: true })
    expect(flat(ltr.css)).toContain('.a { margin-left: 1px; }')
    expect(flat(rtl.css)).toContain('.a { margin-right: 1px; }')
  })

  // The prefix pass used to drop a comment that trails a value, and with it
  // the marker rtlcss reads.
  it("leaves a declaration marked `/*rtl:ignore*/` alone, also when it reads a custom property", async () => {
    const source = ".a { text-align: left #{'/*rtl:ignore*/'}; margin-left: var(--gap) #{'/*rtl:ignore*/'}; }"
    const { rtl } = await buildStylesheet({ source }, { rtl: true })
    expect(flat(rtl.css)).toContain('text-align: left')
    expect(flat(rtl.css)).toContain('margin-left: var(--tblr-gap)')
  })

  it('adds no vendor prefixes on top of the ones the ltr variant has (#3292)', async () => {
    const { ltr, rtl } = await buildStylesheet({ source: '.a { user-select: none; backdrop-filter: blur(1px); }' }, { rtl: true })
    const declarations = (css) => css.split('\n').filter((line) => line.includes(':')).length
    expect(declarations(rtl.css)).toBe(declarations(ltr.css))
  })

  it('is absent unless asked for', async () => {
    const { rtl, min, rtlMin } = await buildStylesheet({ source: '.a { margin-left: 1px; }' })
    expect([rtl, min, rtlMin]).toEqual([undefined, undefined, undefined])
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

  it('does not rewrite, merge or reorder values, only their whitespace (#2793)', async () => {
    const source = '.a { width: 33.33333333%; background: linear-gradient(to right, #ff0000 0%, transparent 100%); margin: 0px; } .b { width: 33.33333333%; }'
    const { min } = await buildStylesheet({ source }, { minify: true })
    expect(min.css).toContain('.a{width:33.33333333%;background:linear-gradient(to right,#ff0000 0%,transparent 100%);margin:0px}')
    expect(min.css).toContain('.b{width:33.33333333%}')
  })

  it('is built for the rtl variant too', async () => {
    const { rtlMin } = await buildStylesheet({ source: '.a { margin-left: 1px; }' }, { rtl: true, minify: true })
    expect(rtlMin.css).toContain('.a{margin-right:1px}')
  })
})

describe('banner', () => {
  it('is the first thing in every variant', async () => {
    const { ltr, rtl, min, rtlMin } = await buildStylesheet({ source: '.a { margin-left: 1px; }' }, { rtl: true, minify: true, banner: true })
    for (const { css } of [ltr, rtl, min, rtlMin]) expect(css.startsWith('/*!\n * Tabler v')).toBe(true)
  })

  it('is absent unless asked for', async () => {
    const { ltr } = await buildStylesheet({ source: '.a { margin-left: 1px; }' })
    expect(ltr.css.startsWith('.a {')).toBe(true)
  })
})

describe('custom property prefix', () => {
  it('is added to declarations and var() references, but not to vendor names', async () => {
    const { ltr } = await buildStylesheet({ source: '.a { --gap: 1px; --bs-gutter-x: var(--gap); }' })
    expect(flat(ltr.css)).toContain('.a { --tblr-gap: 1px; --bs-gutter-x: var(--tblr-gap); }')
  })

  it('is left out with `prefix: false`', async () => {
    const { ltr } = await buildStylesheet({ source: '.a { --gap: 1px; margin: var(--gap); }' }, { prefix: false })
    expect(flat(ltr.css)).toContain('.a { --gap: 1px; margin: var(--gap); }')
  })
})

describe('source maps', () => {
  // Every map describes the unminified ltr css, so the css named in `sources`
  // has to be the text in `sourcesContent`, banner lines included (#2766, #2776).
  it('point every variant at the ltr css, named after the entry', async () => {
    const stylesheet = await buildStylesheet({ source: '.a { margin-left: 1px; }', name: 'fixture' }, { outDir: 'out', rtl: true, minify: true, banner: true })
    const { ltr, rtl, min, rtlMin } = stylesheet
    expect([ltr, rtl, min, rtlMin].map(({ file }) => file)).toEqual(['out/fixture.css', 'out/fixture.rtl.css', 'out/fixture.min.css', 'out/fixture.rtl.min.css'])

    for (const { file, css, map } of [ltr, rtl, min, rtlMin]) {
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
    const { ltr } = await build()
    const files = [...ltr.css.matchAll(/url\(["']?\.\.\/fonts\/([^"')]+)/g)].map(([, file]) => file)
    expect(files).toHaveLength(8)
    for (const file of files) expect(existsSync(new URL(`../../fonts/${file}`, import.meta.url)), file).toBe(true)
  })

  it('puts the fonts first in the font variables', async () => {
    const { ltr } = await build()
    expect(ltr.css).toMatch(/--tblr-font-sans-serif: 'Inter Variable', system-ui/)
    expect(ltr.css).toMatch(/--tblr-font-monospace: 'JetBrains Mono Variable', ui-monospace/)
  })
})

describe('tabler.scss', () => {
  // A bundler resolves a url() in Sass from a folder we cannot know, so one
  // file reference here fails the build of every project that compiles Tabler.
  it('references no files', async () => {
    const { ltr } = await buildStylesheet(new URL('../tabler.scss', import.meta.url).pathname)
    expect(ltr.css.match(/url\((?!["']?(?:data:|#))[^)]*\)/g)).toBeNull()
  })
})
