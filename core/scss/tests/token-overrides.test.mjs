// A project that sets a token has to see it in the page. Each case here worked
// in 1.8 and stopped in the 1.9 prereleases: the utility wrote the shadow out,
// the token was not in the file, or the value made a `calc()` or a list invalid.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as sass from 'sass'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const build = async (entry) => (await buildStylesheet(path.join(scssDir, entry))).ltr.css
const flat = (css) => css.replace(/\s+/g, ' ')

const declarations = (css, selector, prop) => {
  const values = []
  postcss.parse(css).walkDecls(prop, (decl) => {
    if (decl.parent.selectors?.includes(selector)) values.push(flat(decl.value))
  })
  return values
}

const tabler = await build('tabler.scss')
const props = await build('tabler-props.scss')
const custom = sass.compileString("@use 'tabler' with ($box-shadow-lg: none, $box-shadow-xl: none, $box-shadow-ring-dark: none, $caret-border-width: var(--border-width), $caret-vertical-align: middle);", { loadPaths: [scssDir], logger: sass.Logger.silent }).css

describe('shadow tokens', () => {
  it.each(['', '-xs', '-sm', '-md', '-lg', '-xl', '-2xl'])('.shadow%s reads its token', (size) => {
    const [value] = declarations(tabler, `.shadow${size}`, 'box-shadow')
    expect(value.startsWith(`var(--tblr-box-shadow${size})`)).toBe(true)
  })

  it('writes the layers out for a tinted element, where --sc and --so are known', () => {
    const tinted = flat(tabler).match(/\.shadow-lg:is\([^{]*\{[^}]*\}/)[0]
    expect(tinted).toContain('.shadow-primary')
    expect(tinted).toContain('shadow-opacity-')
    expect(tinted).toContain('var(--tblr-sc, var(--tblr-shadow-color))')
  })

  it('declares every --box-shadow-* that tabler-props.css reads', () => {
    const read = new Set(props.match(/var\(--tblr-box-shadow[\w-]*/g).map((name) => name.slice(4)))
    for (const name of read) expect(props).toContain(`${name}:`)
  })

  it('keeps `none` out of shadow lists', () => {
    expect(custom).toContain('--box-shadow-lg: 0 0 0 0 transparent;')
    for (const selector of ['.shadow-lg', '.modal-content']) {
      expect(declarations(custom, selector, /^(box-shadow|--modal-box-shadow)$/).join()).not.toContain('none')
    }
  })
})

describe('dropdown padding', () => {
  it('is registered as a length, so 0 stays valid inside calc()', () => {
    const rule = flat(tabler).match(/@property --tblr-dropdown-padding-x ?\{[^}]*\}/)[0]
    expect(rule).toContain('<length-percentage>')
  })
})

// The conversions themselves are in `_caret.test.scss`; this checks that they
// reach the stylesheet.
describe('caret variables', () => {
  it('puts a plain number in the icon for a custom property', () => {
    expect(custom).toMatch(/stroke-width='3' d='M6 9l6 6l6 -6'/)
  })

  it('passes a keyword of $caret-vertical-align on', () => {
    expect(declarations(custom, '.dropdown-toggle:after', 'vertical-align')).toContain('middle')
  })
})
