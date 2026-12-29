// The sheet variant of the offcanvas: `.offcanvas-sheet`, and `.drawer-sheet` as
// its Bootstrap 6 name. Both names share one rule.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SELECTOR = 'dialog:is(.offcanvas-sheet, .drawer-sheet)[open]'

function compileWith(config = '') {
  const { css } = compileString(`@use 'tabler'${config};`, { loadPaths: [scssDir, 'node_modules'] })
  return postcss.parse(css)
}

/** Declarations of every rule with the sheet selector, split by the media query around it. */
function sheetRules(root) {
  const found = { base: {}, media: {}, selectors: new Set(), layers: new Set() }
  root.walkRules((rule) => {
    if (!/-sheet/.test(rule.selector)) return
    found.selectors.add(rule.selector)
    let media = null
    for (let node = rule.parent; node.type !== 'root'; node = node.parent) {
      if (node.name === 'media') media = node.params
      if (node.name === 'layer') found.layers.add(node.params)
    }
    const target = media ? (found.media[media] ??= {}) : found.base
    rule.walkDecls((decl) => {
      target[decl.prop] = decl.value
    })
  })
  return found
}

const sheet = sheetRules(compileWith())

describe('.offcanvas-sheet', () => {
  it('has one selector for both names, in the components layer', () => {
    expect([...sheet.selectors]).toEqual([SELECTOR])
    expect([...sheet.layers]).toEqual(['components'])
  })

  it('stays on the bottom edge with rounded top corners only', () => {
    expect(sheet.base['border-radius']).toBe('var(--offcanvas-border-radius) var(--offcanvas-border-radius) 0 0')
    expect(sheet.base['border-bottom']).toBe('0')
    expect(sheet.base['margin']).toBe('0 auto')
    expect(sheet.base['--offcanvas-inset']).toBe('0px')
  })

  it('keeps its content above the home indicator', () => {
    expect(sheet.base['padding-bottom']).toBe('env(safe-area-inset-bottom)')
  })

  it('limits the width from the lg breakpoint only', () => {
    expect(sheet.base['max-width']).toBeUndefined()
    expect(sheet.media).toEqual({ '(min-width: 992px)': { 'max-width': 'var(--offcanvas-sheet-width, 760px)' } })
  })

  it('takes the default width from $offcanvas-sheet-width', () => {
    const custom = sheetRules(compileWith(' with ($offcanvas-sheet-width: 40rem)'))
    expect(custom.media['(min-width: 992px)']['max-width']).toBe('var(--offcanvas-sheet-width, 40rem)')
  })

  it('uses no physical side, so it needs no RTL rule', () => {
    const props = [...Object.keys(sheet.base), ...Object.keys(sheet.media['(min-width: 992px)'])]
    expect(props.filter((prop) => /left|right/.test(prop))).toEqual([])
  })
})
