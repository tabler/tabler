// The dialog: the Bootstrap 6 class names with the look of Tabler.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function compileWith(config = '') {
  const { css } = compileString(`@use 'tabler'${config};`, { loadPaths: [scssDir, 'node_modules'] })
  return postcss.parse(css)
}

const parentOf = (node, name) => {
  for (let parent = node.parent; parent.type !== 'root'; parent = parent.parent) {
    if (parent.name === name) return parent
  }
  return null
}

/** The rules whose selector list holds `selector`, in source order, without the ones in `@starting-style`. */
function rulesFor(root, selector) {
  const found = []
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector) && !parentOf(rule, 'starting-style')) found.push(rule)
  })
  return found
}

const declarations = (rule) => Object.fromEntries(rule.nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value]))
const position = (rule) => rule.source.start.offset

const root = compileWith()

const selectors = new Set()
root.walkRules((rule) => rule.selectors.forEach((selector) => selectors.add(selector)))

describe('dialog', () => {
  it('leaves no class of the Bootstrap 5 modal', () => {
    expect([...selectors].filter((selector) => /\.(?:[\w-]+\\:)?modal(?![\w])/.test(selector))).toEqual([])
    expect(root.toString()).not.toContain('--modal-')
  })

  it('is shown by the open attribute alone', () => {
    const [dialog] = rulesFor(root, '.dialog')
    const [open] = rulesFor(root, '.dialog[open]')

    expect(declarations(dialog).display).toBe('none')
    expect(declarations(open).display).toBe('flex')
    expect(parentOf(dialog, 'layer').params).toBe('components')
  })

  it('takes its sizes from $dialog-sizes', () => {
    const custom = compileWith(' with ($dialog-sizes: (sm: 300px))')
    const width = (tree, size) => declarations(rulesFor(tree, `.dialog-${size}`)[0])['--dialog-width']

    expect(['sm', 'lg', 'xl', '2xl'].map((size) => width(root, size))).toEqual(['380px', '720px', '1140px', '1440px'])
    expect(width(custom, 'sm')).toBe('300px')
    expect(width(custom, 'lg')).toBe('720px')
  })

  it('has a fullscreen class for every breakpoint, below its width', () => {
    for (const name of ['sm', 'md', 'lg', 'xl', 'xxl']) {
      const [rule] = rulesFor(root, `.${name}-down\\:dialog-fullscreen`)
      expect(parentOf(rule, 'media').params, name).toMatch(/max-width|width </)
    }
    expect(rulesFor(root, '.xs-down\\:dialog-fullscreen')).toEqual([])
  })
})

describe('dialog transitions', () => {
  it('starts and ends at the same place', () => {
    const [hiding] = rulesFor(root, '.dialog.hiding')
    const starting = []
    root.walkRules('.dialog[open]', (rule) => {
      if (parentOf(rule, 'starting-style')) starting.push(rule)
    })

    expect(starting).toHaveLength(1)
    expect(declarations(starting[0])).toEqual(declarations(hiding))
  })

  it('sets the direction on .dialog-slide-down and .dialog-slide-up', () => {
    const custom = compileWith(' with ($dialog-slide-up-transform: translate(0, 100vh))')

    expect(declarations(rulesFor(root, '.dialog-slide-down')[0])).toEqual({ '--dialog-fade-transform': 'translate(0, -3rem)' })
    expect(declarations(rulesFor(root, '.dialog-slide-up')[0])).toEqual({ '--dialog-fade-transform': 'translate(0, 3rem)' })
    expect(declarations(rulesFor(custom, '.dialog-slide-up')[0])['--dialog-fade-transform']).toBe('translate(0, 100vh)')
  })

  it('turns every transition off on .dialog-instant', () => {
    for (const selector of ['.dialog.dialog-instant', '.dialog.dialog-instant::backdrop']) {
      expect(declarations(rulesFor(root, selector)[0]).transition, selector).toBe('none')
    }
  })
})

describe('dialog variants', () => {
  it('come after .dialog, so they win over its defaults', () => {
    const [dialog] = rulesFor(root, '.dialog')

    for (const selector of ['.dialog-slide-down', '.dialog-nonmodal', '.dialog-sm', '.dialog-fullscreen', '.dialog-overflowing', '.dialog-top', '.dialog-full-width', '.dialog-blur', '.dialog-stacked']) {
      expect(position(rulesFor(root, selector)[0]), selector).toBeGreaterThan(position(dialog))
    }
  })

  it('places a dialog opened with show() and gives it a border', () => {
    expect(declarations(rulesFor(root, '.dialog-nonmodal')[0])).toMatchObject({ '--dialog-border-color': 'var(--border-color-translucent)', 'position': 'fixed', 'inset': '0' })
  })

  it('leaves .dialog out of the rule for a plain <dialog>', () => {
    expect([...selectors].some((selector) => selector.startsWith('dialog:where(:not(.dialog, .sidebar, [class*='))).toBe(true)
  })
})

describe('alert dialog', () => {
  it('sets the variables of the dialog, after .dialog', () => {
    const [alertDialog] = rulesFor(root, '.alert-dialog')

    expect(position(alertDialog)).toBeGreaterThan(position(rulesFor(root, '.dialog')[0]))
    expect(declarations(alertDialog)).toMatchObject({
      '--dialog-width': '320px',
      '--dialog-border-radius': 'var(--border-radius-xl)',
      '--dialog-fade-transform': 'scale(0.95)',
      '--dialog-transition-duration': 'var(--alert-dialog-transition-duration)',
      '--dialog-transition-timing': 'var(--alert-dialog-transition-timing)',
    })
  })

  it('closes faster than it opens', () => {
    expect(declarations(rulesFor(root, '.alert-dialog.hiding')[0])).toEqual({ '--dialog-transition-duration': 'calc(var(--alert-dialog-transition-duration) * 0.7)' })
  })
})
