// Guards the theme classes in the compiled stylesheet. A component reads
// `--tblr-theme-*` with its own token as the fallback, so a class that misses a
// role, or a reset that misses one, shows up only as a wrong color on a page.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded

const roles = ['base', 'fg', 'fg-emphasis', 'bg', 'bg-subtle', 'bg-muted', 'border', 'focus-ring', 'contrast']
const modifiers = ['reset', 'contrast', 'muted']

// selector → Map(token → value), in source order, with the layer of each rule.
// Only the rules that set a theme token count: `.theme-dark` is the dark mode
// switch and sets other tokens.
const classes = new Map()
const layers = new Set()
postcss.parse(css).walkRules((rule) => {
  if (!rule.some((node) => node.type === 'decl' && node.prop.startsWith('--tblr-theme-'))) return
  for (const selector of rule.selectors) {
    if (!/^\.theme-[a-z-]+$/.test(selector)) continue
    const tokens = classes.get(selector) ?? new Map()
    rule.walkDecls((decl) => tokens.set(decl.prop, decl.value))
    classes.set(selector, tokens)
    layers.add(rule.parent.type === 'atrule' ? rule.parent.params : 'none')
  }
})

const colors = [...classes.keys()].map((selector) => selector.slice('.theme-'.length)).filter((name) => !modifiers.includes(name))

describe('theme classes', () => {
  it('exist for the colors Bootstrap 6 shares with Tabler and for the extra colors', () => {
    expect(colors).toEqual(expect.arrayContaining(['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'blue', 'cyan']))
  })

  it('keep .theme-dark for the dark mode', () => {
    expect(colors).not.toContain('dark')
  })

  it('sit in the helpers layer', () => {
    expect([...layers]).toEqual(['helpers'])
  })

  it('set all nine roles on every color', () => {
    for (const color of colors) {
      const tokens = [...classes.get(`.theme-${color}`).keys()].sort()
      expect(tokens, color).toEqual(roles.map((role) => `--tblr-theme-${role}`).sort())
    }
  })

  it('point a semantic color at its own tokens', () => {
    const primary = classes.get('.theme-primary')
    expect(primary.get('--tblr-theme-base')).toBe('var(--tblr-primary)')
    expect(primary.get('--tblr-theme-fg')).toBe('var(--tblr-primary-text)')
    expect(primary.get('--tblr-theme-fg-emphasis')).toBe('var(--tblr-primary-text-emphasis)')
    expect(primary.get('--tblr-theme-bg-subtle')).toBe('var(--tblr-primary-lt)')
    expect(primary.get('--tblr-theme-bg-muted')).toBe('var(--tblr-primary-200)')
    expect(primary.get('--tblr-theme-border')).toBe('var(--tblr-primary-border-subtle)')
    expect(primary.get('--tblr-theme-contrast')).toBe('var(--tblr-primary-fg)')
  })

  it('mix the missing roles of an extra color from --tblr-theme-base', () => {
    const lime = classes.get('.theme-lime')
    for (const role of ['fg-emphasis', 'border', 'focus-ring']) {
      expect(lime.get(`--tblr-theme-${role}`), role).toContain('var(--tblr-theme-base)')
    }
  })
})

describe('.theme-reset', () => {
  it('sets every role to initial', () => {
    const reset = Object.fromEntries(classes.get('.theme-reset'))
    expect(reset).toEqual(Object.fromEntries(roles.map((role) => [`--tblr-theme-${role}`, 'initial'])))
  })
})

describe('theme modifiers', () => {
  it('remap the text roles as in Bootstrap 6', () => {
    expect(Object.fromEntries(classes.get('.theme-contrast'))).toEqual({
      '--tblr-theme-fg': 'var(--tblr-theme-contrast)',
      '--tblr-theme-fg-emphasis': 'var(--tblr-theme-contrast)',
    })
    expect(Object.fromEntries(classes.get('.theme-muted'))).toEqual({
      '--tblr-theme-fg': 'var(--tblr-theme-fg-emphasis)',
    })
  })
})
