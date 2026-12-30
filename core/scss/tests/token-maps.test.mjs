// End-to-end check that a token map set with `@use 'tabler' with (…)` reaches
// the compiled component rule. `_tokens.test.scss` covers `defaults()` and
// `tokens()` on their own.
import { beforeAll, describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'
import postcss from 'postcss'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// map → the selector its tokens are written on
const maps = {
  'accordion': '.accordion',
  'alert': '.alert',
  'alert-dialog': '.alert-dialog',
  'avatar': '.avatar',
  'badge': '.badge',
  'banner': '.banner',
  'bento': '.bento',
  'breadcrumb': '.breadcrumb',
  'btn': '.btn',
  'btn-close': '.btn-close',
  'btn-group': '.btn-group',
  'calendar': '.calendar',
  'callout': '.callout',
  'card': '.card',
  'carousel': '.carousel',
  'carousel-indicators': '.carousel-indicators',
  'chat': '.chat',
  'check': '.check',
  'code-block': '.code-block',
  'colorpicker': '.colorpicker',
  'colorpicker-panel': '.colorpicker-panel',
  'control': '.form-control',
  'datagrid': '.datagrid',
  'dialog': '.dialog',
  'dropzone': '.dropzone',
  'empty': '.empty',
  'file-icon': '.file-icon',
  'form-adorn': '.form-adorn',
  'form-check': '.form-check',
  'form-field': '.form-field',
  'form-floating': '.form-floating',
  'form-imagecheck': '.form-imagecheck',
  'form-select': '.form-select',
  'form-switch': '.form-switch',
  'hover-gallery': '.hover-gallery',
  'image-diff': '.image-diff',
  'img-label': '.img-label',
  'input-group': '.input-group',
  'input-icon': '.input-icon',
  'kbd': '.kbd',
  'legend': '.legend',
  'list-group': '.list-group',
  'list-icon': '.list-icon',
  'list-marker': '.list-marker',
  'markdown': '.markdown',
  'masonry': '.masonry',
  'menu': '.menu',
  'mockup-browser': '.mockup-browser',
  'nav': '.nav',
  'nav-segmented': '.nav-segmented',
  'navbar': '.navbar',
  'navbar-nav': '.navbar-nav',
  'number-input': '.number-input',
  'offcanvas': '.offcanvas',
  'otp': '.otp',
  'pagination': '.pagination',
  'placeholder': '.placeholder',
  'popover': '.popover',
  'pricing': '.pricing-card',
  'progress': '.progress',
  'progress-header': '.progress-header',
  'radio': '.radio',
  'range': '.form-range',
  'range-slider': '.range-slider',
  'rail': '.rail',
  'rating': '.rating',
  'ribbon': '.ribbon',
  'shape': '.shape',
  'sidebar': '.sidebar',
  'signal': '.signal',
  'signature': '.signature',
  'sparkline': '.sparkline',
  'spinner-border': '.spinner-border',
  'spinner-grow': '.spinner-grow',
  'stars': '.stars',
  'status': '.status',
  'stepper': '.stepper',
  'steps': '.steps',
  'strength': '.strength',
  'switch': '.switch',
  'switch-icon': '.switch-icon',
  'table': '.table',
  'tag': '.tag',
  'text-shimmer': '.text-shimmer',
  'timeline': '.timeline',
  'toast': '.toast',
  'tooltip': '.tooltip',
  'tracking': '.tracking',
  'trending': '.trending',
  'vector-map': '.vector-map',
}

// custom properties of every rule for exactly this selector
function tokensOf(root, selector) {
  const tokens = {}
  root.walkRules((rule) => {
    if (!rule.selectors.includes(selector)) return
    rule.each((node) => {
      if (node.type === 'decl' && node.prop.startsWith('--')) tokens[node.prop] = node.value
    })
  })
  return tokens
}

// maps of the components that ship in a stylesheet of their own: [name, selector, entry]
const bundleMaps = [
  ['flag', '.flag', 'tabler-flags'],
  ['map-marker', '.map-marker', 'tabler-vendors'],
  ['payment', '.payment', 'tabler-payments'],
]

describe('token maps of the components', () => {
  let root

  beforeAll(() => {
    const probes = Object.keys(maps)
      .filter((name) => name !== 'card')
      .map((name) => `$${name}-tokens: (--probe-${name}: 1)`)
    const config = [...probes, '$card-tokens: (--card-bg: red, --card-box-shadow: null, --probe-card: 1)'].join(', ')
    const { css } = compileString(`@use 'tabler' with (${config});`, { loadPaths: [scssDir, 'node_modules'] })
    root = postcss.parse(css)
  })

  it.each(Object.entries(maps))('$%s-tokens is written on %s', (name, selector) => {
    expect(tokensOf(root, selector)).toHaveProperty(`--probe-${name}`, '1')
  })

  it('replaces a value, removes a token set to null and keeps the other defaults', () => {
    const tokens = tokensOf(root, '.card')
    expect(tokens['--card-bg']).toBe('red')
    expect(tokens).not.toHaveProperty('--card-box-shadow')
    expect(tokens['--card-spacer-y']).toBe('1.25rem')
  })

  it('keeps the size and variant classes of a button stronger than the map', () => {
    const { css } = compileString("@use 'tabler' with ($btn-tokens: (--btn-padding-x: 9rem, --btn-color: red));", { loadPaths: [scssDir, 'node_modules'] })
    const result = postcss.parse(css)
    const order = []
    result.walkDecls(/^--btn-(padding-x|color)$/, (decl) => {
      for (const selector of decl.parent.selectors) order.push(`${selector} ${decl.prop}`)
    })
    expect(tokensOf(result, '.btn')).toMatchObject({ '--btn-padding-x': '9rem', '--btn-color': 'red' })
    for (const [modifier, prop] of [
      ['.btn-sm', '--btn-padding-x'],
      ['.btn-link', '--btn-color'],
    ]) {
      expect(order).toContain(`${modifier} ${prop}`)
      expect(order.lastIndexOf(`.btn ${prop}`)).toBeLessThan(order.indexOf(`${modifier} ${prop}`))
    }
  })

  it.each(bundleMaps)('$%s-tokens is written on %s in %s.css', (name, selector, entry) => {
    const { css } = compileString(`@use '${entry}' with ($${name}-tokens: (--probe: 1));`, { loadPaths: [scssDir, 'node_modules'] })
    expect(tokensOf(postcss.parse(css), selector)).toHaveProperty('--probe', '1')
  })

  it('leaves `--progress-bar-color` out unless the Sass variable is set', () => {
    expect(tokensOf(root, '.progress')).not.toHaveProperty('--progress-bar-color')
    const { css } = compileString("@use 'tabler' with ($progress-bar-color: red, $progress-tokens: (--progress-bg: null));", { loadPaths: [scssDir, 'node_modules'] })
    const tokens = tokensOf(postcss.parse(css), '.progress')
    expect(tokens['--progress-bar-color']).toBe('red')
    expect(tokens).not.toHaveProperty('--progress-bg')
  })
})
