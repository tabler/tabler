// The modal variants taken from the Bootstrap 6 dialog, under the `.modal-*`
// names: the slide directions, the instant modal and the non-modal one.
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

/** The rules whose selector list holds `selector`, in source order. */
function rulesFor(root, selector) {
  const found = []
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) found.push(rule)
  })
  return found
}

function declarations(rule) {
  return Object.fromEntries(rule.nodes.filter((node) => node.type === 'decl').map((node) => [node.prop, node.value]))
}

function layerOf(rule) {
  for (let node = rule.parent; node.type !== 'root'; node = node.parent) {
    if (node.name === 'layer') return node.params
  }
  return null
}

const root = compileWith()
const position = (rule) => rule.source.start.offset

describe('modal slide variants', () => {
  it('reads the transform of a hidden modal from a custom property', () => {
    const [modal] = rulesFor(root, '.modal')
    expect(declarations(modal)['--modal-fade-transform']).toBe('translate(0, -1rem)')

    const [dialog] = rulesFor(root, '.modal.fade .modal-dialog')
    expect(declarations(dialog).transform).toBe('var(--modal-fade-transform)')
  })

  it('sets the direction on .modal-slide-down and .modal-slide-up', () => {
    const [down] = rulesFor(root, '.modal-slide-down')
    const [up] = rulesFor(root, '.modal-slide-up')

    expect(declarations(down)).toEqual({ '--modal-fade-transform': 'translate(0, -3rem)' })
    expect(declarations(up)).toEqual({ '--modal-fade-transform': 'translate(0, 3rem)' })
  })

  it('puts the variants after .modal, so they win over its default', () => {
    const [modal] = rulesFor(root, '.modal')

    for (const selector of ['.modal-slide-down', '.modal-slide-up', '.modal-nonmodal']) {
      const [rule] = rulesFor(root, selector)
      expect(position(rule), selector).toBeGreaterThan(position(modal))
      expect(layerOf(rule), selector).toBe('components')
    }
  })

  it('follows the Sass variables', () => {
    const custom = compileWith(' with ($modal-slide-up-transform: translate(0, 100vh), $modal-slide-down-transform: translate(0, -100vh))')

    expect(declarations(rulesFor(custom, '.modal-slide-up')[0])['--modal-fade-transform']).toBe('translate(0, 100vh)')
    expect(declarations(rulesFor(custom, '.modal-slide-down')[0])['--modal-fade-transform']).toBe('translate(0, -100vh)')
  })
})

describe('.modal-instant', () => {
  it('turns off the transition of the modal, its dialog and its backdrop', () => {
    for (const selector of ['.modal.modal-instant', '.modal.modal-instant .modal-dialog', '.modal.modal-instant::backdrop']) {
      const [rule] = rulesFor(root, selector)
      expect(rule, selector).toBeDefined()
      expect(declarations(rule).transition, selector).toBe('none')
    }
  })

  it('comes after the transitions it turns off', () => {
    const [instant] = rulesFor(root, '.modal.modal-instant')

    for (const selector of ['.modal.fade .modal-dialog', '.modal.fade::backdrop']) {
      expect(position(instant), selector).toBeGreaterThan(position(rulesFor(root, selector)[0]))
    }
  })
})

describe('.modal-nonmodal', () => {
  it('lets clicks outside the panel reach the page, and gives the panel a border', () => {
    const [rule] = rulesFor(root, '.modal-nonmodal')
    expect(declarations(rule)).toEqual({ '--modal-border-color': 'var(--border-color-translucent)', 'pointer-events': 'none' })

    const [content] = rulesFor(root, '.modal-content')
    expect(declarations(content)['pointer-events']).toBe('auto')
  })
})
