// The state of a drawer is the `open` attribute, so the stylesheet shows a panel
// opened by the browser (`command="show-modal"`) the same way as one the plugin opened.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = compileString(`@use 'tabler';`, { loadPaths: [scssDir, 'node_modules'] })
const root = postcss.parse(css)

/** Declarations of the rules with exactly this selector, in or out of `@starting-style`. */
function declarations(selector, starting = false) {
  const found = {}
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    const inStarting = rule.parent.type === 'atrule' && rule.parent.name === 'starting-style'
    if (inStarting !== starting) return
    rule.each((node) => {
      if (node.type === 'decl') found[node.prop] = node.value
    })
  })
  return found
}

const PLACEMENTS = ['start', 'end', 'top', 'bottom', 'fullscreen']

describe('drawer', () => {
  it('leaves none of the v5 names in the CSS', () => {
    expect(css).not.toMatch(/offcanvas/i)
  })

  it('does not wait for a class from the script to show an open panel', () => {
    const waiting = []
    root.walkRules((rule) => {
      if (/\.(drawer|sidebar)[^\s,]*\.show(ing)?\b/.test(rule.selector)) waiting.push(rule.selector)
    })
    expect(waiting).toEqual([])
    expect(declarations('.drawer').transform).toBeUndefined()
  })

  it('slides from and to the place of the closed panel', () => {
    for (const name of PLACEMENTS) {
      expect(declarations(`.drawer.drawer-${name}`)['--drawer-closed-transform'], name).toContain('var(--drawer-inset)')
    }
    expect(declarations('.drawer.hiding').transform).toBe('var(--drawer-closed-transform)')
    expect(declarations('.drawer[open]', true).transform).toBe('var(--drawer-closed-transform)')
  })

  it('fades the backdrop with starting values that win over the shown ones', () => {
    // The same selector as the shown state: a longer one there would cancel the fade
    expect(declarations('.drawer::backdrop')['background-color']).toContain('var(--drawer-backdrop-bg)')
    expect(declarations('.drawer::backdrop', true)['background-color']).toBe('transparent')
    expect(declarations('.drawer.hiding::backdrop')['background-color']).toBe('transparent')
    expect(declarations('.drawer.drawer-no-backdrop::backdrop')['background-color']).toBe('transparent')
  })

  it('turns the transitions off with .drawer-instant', () => {
    expect(declarations('.drawer-instant').transition).toBe('none')
    expect(declarations('.drawer-instant::backdrop').transition).toBe('none')
  })
})
