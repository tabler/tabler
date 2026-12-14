import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { compatBreaks } from '../compat-surface'

type Files = Record<string, string>

// The smallest package both sides need: the sass-type pass compiles scss/config.
const base: Files = {
  'scss/_config.scss': '$primary: #066fd1 !default;\n$font: "Inter" !default;\n',
  'dist/css/tabler.css': '.btn { color: var(--tblr-primary); }\n',
  'dist/js/tabler.esm.js': 'export { Modal, Tooltip as Tip };\n',
  'dist/js/tabler-theme.esm.js': 'export default function theme() {}\n',
}

let root: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'compat-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function pkg(name: string, files: Files): string {
  const dir = join(root, name)
  for (const [file, content] of Object.entries({ ...base, ...files })) {
    mkdirSync(dirname(join(dir, file)), { recursive: true })
    writeFileSync(join(dir, file), content)
  }
  return dir
}

const breaks = (released: Files, current: Files) => compatBreaks(pkg('released', released), pkg('current', current))

describe('compatBreaks', () => {
  it('finds nothing between two equal packages', () => {
    expect(breaks({}, {})).toEqual([])
  })

  it('finds nothing when the current package only adds', () => {
    expect(breaks({}, { 'dist/css/tabler.css': '.btn { color: var(--tblr-primary); } .new { --tblr-new: 1; }', 'dist/img/new.svg': '<svg/>' })).toEqual([])
  })

  describe('css', () => {
    it('reports a class and a custom property that are gone', () => {
      expect(breaks({ 'dist/css/tabler.css': '.btn, .btn-old { color: var(--tblr-primary); --tblr-old: 1; }' }, {})).toEqual(['css:tabler.css:.btn-old', 'css:tabler.css:--tblr-old'])
    })

    it('does not read a number, a file name in url() or a comment as a class', () => {
      expect(breaks({ 'dist/css/tabler.css': '.btn { color: var(--tblr-primary); margin: 1.5rem; background: url(a.svg); } /* .gone */' }, {})).toEqual([])
    })

    it('skips the minified and rtl sheets', () => {
      expect(breaks({ 'dist/css/tabler.min.css': '.only-min{}', 'dist/css/tabler.rtl.css': '.only-rtl{}' }, { 'dist/css/tabler.min.css': '', 'dist/css/tabler.rtl.css': '' })).toEqual([])
    })

    it('reports a missing sheet as a file, not as each of its classes', () => {
      expect(breaks({ 'dist/css/tabler-flags.css': '.flag {} .flag-xs {}' }, {})).toEqual(['file:dist/css/tabler-flags.css'])
    })
  })

  describe('sass', () => {
    it('reports a variable, a function and a mixin that are gone', () => {
      const released = { 'scss/_mixins.scss': '$gap: 1rem;\n@function double($n) {\n  @return $n * 2;\n}\n@mixin ring($color) {\n  outline: $color;\n}\n' }
      expect(breaks(released, { 'scss/_mixins.scss': '' })).toEqual(['sass:$gap', 'sass:@function double', 'sass:@mixin ring'])
    })

    it('reports a parameter that was renamed or moved, but not one added at the end', () => {
      const released = { 'scss/_mixins.scss': '@mixin ring($color, $width: 2px) {\n  outline: $width $color;\n}\n@mixin pad($size) {\n  padding: $size;\n}\n' }
      const current = { 'scss/_mixins.scss': '@mixin ring($width: 2px, $color: red) {\n  outline: $width $color;\n}\n@mixin pad($size, $side: all) {\n  padding: $size;\n}\n' }
      expect(breaks(released, current)).toEqual(['sass:@mixin ring($color)', 'sass:@mixin ring($width)'])
    })

    it('ignores a private callable and the tests directory', () => {
      const released = { 'scss/_mixins.scss': '@mixin _private() {\n  a: b;\n}\n', 'scss/tests/_x.scss': '$only-in-tests: 1;\n' }
      expect(breaks(released, { 'scss/_mixins.scss': '' })).toEqual([])
    })

    it('reports a colour variable that became a string', () => {
      expect(breaks({}, { 'scss/_config.scss': '$primary: var(--tblr-primary) !default;\n$font: "Inter" !default;\n' })).toEqual(['sass-type:$primary'])
    })
  })

  describe('js', () => {
    it('reports a named export that is gone, by the name it is exported under', () => {
      expect(breaks({}, { 'dist/js/tabler.esm.js': 'export { Modal };\n' })).toEqual(['js:tabler.esm.js:Tip'])
    })

    it('reports a default export that is gone', () => {
      expect(breaks({}, { 'dist/js/tabler-theme.esm.js': 'export const theme = 1;\n' })).toEqual(['js:tabler-theme.esm.js:default'])
    })
  })

  describe('file', () => {
    it('reports a file under dist/ and a partial under scss/ that are gone', () => {
      expect(breaks({ 'dist/img/flags/pl.svg': '<svg/>', 'scss/ui/_old.scss': '' }, {})).toEqual(['file:dist/img/flags/pl.svg', 'file:scss/ui/_old.scss'])
    })

    it('ignores source maps', () => {
      expect(breaks({ 'dist/css/tabler.css.map': '{}' }, {})).toEqual([])
    })
  })
})
