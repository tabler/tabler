// Guards the cascade layers. The order is declared once, at the top of every
// bundle that emits layered rules, and survives the minifier and the RTL pass.
// A partial without its `@layer` block still compiles, only unlayered, and its
// rules then beat every utility, so the unlayered rules are listed here.
import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { buildStylesheet } from '../../../.build/stylesheet-pipeline.ts'

const scssDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const order = '@layer colors, config, root, reboot, layout, content, forms, components, custom, helpers, utilities;'
const build = (name, options) => buildStylesheet(path.join(scssDir, `${name}.scss`), options)

// The first statement of a stylesheet, after `@charset` and the comments.
const firstStatement = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@charset\s+"[^"]*";/, '')
    .trimStart()

const tabler = await build('tabler', { rtl: true, minify: true })
const root = postcss.parse(tabler.ltr.css)

describe('cascade layer order', () => {
  it.each(['tabler', 'tabler-flags', 'tabler-payments', 'tabler-socials', 'tabler-marketing', 'tabler-vendors'])('%s declares the order before any rule', async (name) => {
    const { css } = name === 'tabler' ? tabler.ltr : (await build(name)).ltr
    expect(firstStatement(css).startsWith(order)).toBe(true)
  })

  it('survives the minifier and the RTL pass', () => {
    const compact = order.replace(/,\s+/g, ',')
    for (const css of [tabler.rtl.css, tabler.min.css, tabler.rtlMin.css]) {
      expect(firstStatement(css).replace(/,\s+/g, ',').startsWith(compact)).toBe(true)
    }
    expect(tabler.min.css).toContain('@layer utilities{')
  })

  // A named layer inside another one is a sub-layer (`components.helpers`),
  // not the top-level layer of that name, and it loses to the rest of its parent.
  it('never nests one layer in another', () => {
    const nested = []
    root.walkAtRules('layer', (layer) => {
      for (let node = layer.parent; node; node = node.parent) {
        if (node.type === 'atrule' && node.name === 'layer') nested.push(`${layer.params} in ${node.params}`)
      }
    })
    expect(nested).toEqual([])
  })

  it('uses only the declared layers', () => {
    const declared = order.slice('@layer '.length, -1).split(', ')
    const used = new Set()
    root.walkAtRules('layer', (rule) => {
      if (rule.nodes) used.add(rule.params)
    })
    for (const name of used) expect(declared).toContain(name)
  })
})

describe('unlayered rules', () => {
  // Tokens (the folded sidebar switches one on <html>), the dark mode switches
  // of `layout/_dark.scss` and the old name of a
  // token. Everything else belongs in a layer.
  const allowed = [/^:root/, /^:host/, /^\[dir=/, /^\.theme-dark/, /^\[data-bs-theme/, /^\[data-theme/, /^body\[data-/, /^html\[data-bs-navbar-theme/, /^html\[data-bs-sidebar/, /^\.form-select$/]

  it('are only tokens and color mode switches', () => {
    const unlayered = []
    for (const node of root.nodes) {
      if (node.type !== 'rule') continue
      for (const selector of node.selectors) {
        if (!allowed.some((pattern) => pattern.test(selector.trim()))) unlayered.push(selector.trim())
      }
    }
    expect(unlayered).toEqual([])
  })
})

describe('utilities', () => {
  it('sit in the utilities layer and carry no !important', () => {
    const found = {}
    root.walkRules((rule) => {
      for (const selector of ['.d-none', '.mt-3', '.text-primary', '.bg-primary-lt', '.shadow-sm', '.w-100', '.divide-y > :not(template) ~ :not(template)']) {
        if (rule.selector !== selector) continue
        let parent = rule.parent
        while (parent.type !== 'root' && !(parent.type === 'atrule' && parent.name === 'layer')) parent = parent.parent
        found[selector] = { layer: parent.params, important: rule.some((node) => node.type === 'decl' && node.important) }
      }
    })
    for (const selector of ['.d-none', '.mt-3', '.text-primary', '.bg-primary-lt', '.shadow-sm', '.w-100']) {
      expect(found[selector], selector).toEqual({ layer: 'utilities', important: false })
    }
  })
})
