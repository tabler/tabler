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
  'avatar': '.avatar',
  'badge': '.badge',
  'breadcrumb': '.breadcrumb',
  'btn': '.btn',
  'btn-close': '.btn-close',
  'calendar': '.calendar',
  'callout': '.callout',
  'card': '.card',
  'chat': '.chat',
  'datagrid': '.datagrid',
  'dropdown': '.dropdown-menu',
  'empty': '.empty',
  'markdown': '.markdown',
  'nav': '.nav',
  'nav-segmented': '.nav-segmented',
  'pagination': '.pagination',
  'ribbon': '.ribbon',
  'signature': '.signature',
  'status': '.status',
  'steps': '.steps',
  'tag': '.tag',
  'tracking': '.tracking',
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
})
