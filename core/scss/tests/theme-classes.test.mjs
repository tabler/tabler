// Guards the theme classes in the compiled stylesheet. A component reads
// `--tblr-theme-*` with its own token as the fallback, so a class that misses a
// role, or a reset that misses one, shows up only as a wrong color on a page.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { compileString } from 'sass'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { css } = (await buildStylesheet(path.join(scssDir, 'tabler.scss'))).expanded

const roles = ['base', 'fg', 'fg-emphasis', 'bg', 'bg-subtle', 'bg-muted', 'border', 'focus-ring', 'contrast']
const modifiers = ['reset', 'contrast', 'muted']
const reserved = ['dark', 'muted']
// The roles by name: `--tblr-theme-boxed-*` are tokens of the boxed layout.
const themeToken = new RegExp(`^--tblr-theme-(${roles.join('|')})$`)
const themeClass = /^\.theme-[a-z0-9-]+$/

// What a stylesheet says about the theme tokens:
// - classes: selector → Map(token → value), merged in source order, so a later
//   rule wins as it does in the cascade (same layer, same specificity)
// - rules: every rule that sets a theme token, in source order
// - layers: the layers those rules sit in
// - rootTokens: the custom properties set on `:root`
// - registered: the custom properties registered with `@property`
// Only the rules that set a theme token count, so a rule of another feature
// whose selector has a `.theme-` class is not read as a theme class.
function readThemeTokens(source) {
  const classes = new Map()
  const rules = []
  const layers = new Set()
  const rootTokens = new Set()
  const registered = []
  const root = postcss.parse(source)

  root.walkAtRules('property', (atRule) => registered.push(atRule.params))
  root.walkRules((rule) => {
    if (rule.selectors.some((selector) => selector.includes(':root'))) {
      rule.walkDecls(/^--/, (decl) => rootTokens.add(decl.prop))
    }
    if (!rule.some((node) => node.type === 'decl' && themeToken.test(node.prop))) return
    rules.push(rule)
    for (const selector of rule.selectors) {
      if (!themeClass.test(selector)) continue
      const tokens = classes.get(selector) ?? new Map()
      rule.walkDecls((decl) => tokens.set(decl.prop, decl.value))
      classes.set(selector, tokens)
      layers.add(rule.parent.type === 'atrule' ? rule.parent.params : 'none')
    }
  })

  const colors = [...classes.keys()].map((selector) => selector.slice('.theme-'.length)).filter((name) => !modifiers.includes(name))
  return { classes, rules, layers, rootTokens, registered, colors }
}

// The keys of a map of `_config.scss`, read from Sass itself, so the test
// follows a color that is added to or removed from the map.
function sassMapKeys(name) {
  const result = compileString(`@use 'sass:map';\n@use 'theme' as *;\na { b: map.keys($${name}); }`, { loadPaths: [scssDir, 'node_modules'] })
  return result.css
    .match(/b: (.*);/)[1]
    .split(',')
    .map((key) => key.trim().replace(/"/g, ''))
}

// The `--tblr-*` tokens a value reads through `var()`.
const reads = (value) => [...value.matchAll(/var\((--tblr-[a-z0-9-]+)/g)].map((match) => match[1])

const { classes, rules, layers, rootTokens, registered, colors } = readThemeTokens(css)
const themeColors = sassMapKeys('theme-colors').filter((name) => !reserved.includes(name))

describe('theme classes', () => {
  it('exist for the colors Bootstrap 6 shares with Tabler and for the extra colors', () => {
    expect(colors).toEqual(expect.arrayContaining(['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'blue', 'cyan']))
  })

  it('exist for every color of $theme-colors and for nothing else', () => {
    expect(themeColors.length).toBeGreaterThan(0)
    expect(colors).toEqual(themeColors)
  })

  it('have no .theme-dark, the name of the 1.x dark mode switch', () => {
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

  it('point every color at its own tokens', () => {
    for (const color of colors) {
      const tokens = classes.get(`.theme-${color}`)
      expect(tokens.get('--tblr-theme-base'), color).toBe(`var(--tblr-${color})`)
      expect(tokens.get('--tblr-theme-fg'), color).toBe(`var(--tblr-${color}-text)`)
      expect(tokens.get('--tblr-theme-bg'), color).toBe(`var(--tblr-${color})`)
      expect(tokens.get('--tblr-theme-bg-subtle'), color).toBe(`var(--tblr-${color}-lt)`)
      expect(tokens.get('--tblr-theme-bg-muted'), color).toBe(`var(--tblr-${color}-200)`)
      expect(tokens.get('--tblr-theme-contrast'), color).toBe(`var(--tblr-${color}-fg)`)
    }
  })

  it('read only tokens that :root defines', () => {
    for (const color of colors) {
      for (const [role, value] of classes.get(`.theme-${color}`)) {
        const missing = reads(value).filter((token) => !themeToken.test(token) && !rootTokens.has(token))
        expect(missing, `${role} of .theme-${color}`).toEqual([])
      }
    }
  })

  it('mix the missing roles of an extra color from --tblr-theme-base', () => {
    const lime = classes.get('.theme-lime')
    for (const role of ['fg-emphasis', 'border', 'focus-ring']) {
      expect(lime.get(`--tblr-theme-${role}`), role).toContain('var(--tblr-theme-base)')
    }
  })
})

// Sass cannot run the cascade, so these check what the cascade needs: a theme
// on a container reaches the components in it because the tokens inherit, and
// a theme class inside another one wins because it sets every role again.
describe('theme inheritance', () => {
  it('sets the tokens only in rules of one theme class each', () => {
    // A token on `:root` or `*` would be a default, and a component could never
    // fall back to its own token: `var(--tblr-theme-bg, var(--tblr-alert-bg))`.
    // A compound or descendant selector would beat a plain class by specificity.
    expect(rules.length).toBeGreaterThan(0)
    for (const rule of rules) {
      for (const selector of rule.selectors) {
        expect(selector, rule.selector).toMatch(themeClass)
      }
    }
  })

  it('does not register the tokens with @property', () => {
    // `@property … { inherits: false }` would stop the tokens at the element.
    expect(registered.filter((name) => themeToken.test(name))).toEqual([])
  })

  it('takes nothing from an outer theme inside a color class', () => {
    // `--tblr-theme-base` reads the color token, and the mixed roles read only
    // `--tblr-theme-base`, which the same class sets. So `.theme-danger` inside
    // `.theme-primary` keeps no role of primary.
    for (const color of colors) {
      const tokens = classes.get(`.theme-${color}`)
      expect(reads(tokens.get('--tblr-theme-base')), color).toEqual([`--tblr-${color}`])
      for (const [role, value] of tokens) {
        const inherited = reads(value).filter((token) => themeToken.test(token) && token !== '--tblr-theme-base')
        expect(inherited, `${role} of .theme-${color}`).toEqual([])
      }
    }
  })

  it('writes the mixed roles before the color classes, so a color with its own token wins', () => {
    const shared = rules.findIndex((rule) => rule.selectors.length > 1)
    const firstColor = rules.findIndex((rule) => rule.selectors.length === 1 && colors.includes(rule.selector.slice('.theme-'.length)))
    expect(shared).toBe(0)
    expect(rules[shared].selectors).toEqual(colors.map((color) => `.theme-${color}`))
    expect(firstColor).toBeGreaterThan(shared)
  })

  it('writes the reset and the modifiers after the color classes, so they win on the same element', () => {
    const index = (name) => rules.findLastIndex((rule) => rule.selectors.includes(`.theme-${name}`))
    const lastColor = Math.max(...colors.map(index))
    for (const modifier of modifiers) {
      expect(index(modifier), modifier).toBeGreaterThan(lastColor)
    }
  })
})

describe('a color added with $theme-colors', () => {
  const entry = path.join(scssDir, 'tabler').replaceAll('\\', '/')
  const build = (config) => buildStylesheet({ source: `@use '${entry}' with ($theme-colors: (${config}));` }).then((result) => readThemeTokens(result.expanded.css))

  it('gets a theme class with all nine roles', async () => {
    const custom = await build("'primary': #066fd1, 'brand': #ff00aa")
    const brand = custom.classes.get('.theme-brand')

    expect(custom.colors).toContain('brand')
    expect([...brand.keys()].sort()).toEqual(roles.map((role) => `--tblr-theme-${role}`).sort())
    expect(brand.get('--tblr-theme-base')).toBe('var(--tblr-brand)')
    expect(brand.get('--tblr-theme-fg')).toBe('var(--tblr-brand-text)')
    expect(brand.get('--tblr-theme-bg-subtle')).toBe('var(--tblr-brand-lt)')
    expect(brand.get('--tblr-theme-bg-muted')).toBe('var(--tblr-brand-200)')
    expect(brand.get('--tblr-theme-contrast')).toBe('var(--tblr-brand-fg)')
    for (const role of ['fg-emphasis', 'border', 'focus-ring']) {
      expect(brand.get(`--tblr-theme-${role}`), role).toContain('var(--tblr-theme-base)')
    }
  })

  it('reads only tokens that :root defines', async () => {
    const custom = await build("'primary': #066fd1, 'brand': #ff00aa")
    const missing = [...custom.classes.get('.theme-brand').values()].flatMap(reads).filter((token) => !themeToken.test(token) && !custom.rootTokens.has(token))

    expect(missing).toEqual([])
  })

  it('drops the class of a color that is taken out of the map', async () => {
    const custom = await build("'primary': #066fd1")

    expect(custom.colors).not.toContain('success')
    expect(custom.classes.has('.theme-success')).toBe(false)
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

describe('.theme-subtle', () => {
  const root = postcss.parse(css)

  it('paints the soft tint of the theme with its text color', () => {
    const decls = {}
    root.walkRules('.theme-subtle', (rule) => rule.walkDecls((decl) => (decls[decl.prop] = decl.value)))
    expect(decls['--tblr-fg']).toContain('var(--tblr-theme-fg)')
    expect(decls).toMatchObject({ color: 'var(--tblr-fg)', 'background-color': 'var(--tblr-theme-bg-subtle)' })
  })

  it('sits in the helpers layer, so a color utility on the same element wins', () => {
    const layers = []
    root.walkRules('.theme-subtle', (rule) => layers.push(rule.parent.params))
    expect(layers).toEqual(['helpers'])
  })

  it('takes the place of the -lt classes, which are gone', () => {
    const selectors = []
    root.walkRules((rule) => selectors.push(...rule.selectors))
    expect(selectors.filter((selector) => /-lt\b/.test(selector))).toEqual([])
  })
})
