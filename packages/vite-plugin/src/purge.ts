import postcss, { type AtRule, type ChildNode, type Root } from 'postcss'
import selectorParser from 'postcss-selector-parser'

/** Says whether a class can be on the page. */
export type ClassMatcher = (name: string) => boolean

export interface PurgeCount {
  /** Selectors left in the stylesheet. */
  kept: number
  /** Selectors taken out. */
  removed: number
}

export interface PurgeResult extends PurgeCount {
  css: string
}

/** Says whether a node may be removed. */
export type NodeFilter = (node: ChildNode) => boolean

/**
 * A selector stays when every class of it can be on the page. Only the classes written directly
 * in the selector count: what sits inside `:not()`, `:is()`, `:where()` or `:has()` is not a
 * requirement we can decide safely, so those never remove a rule. Tags, ids, attributes and
 * pseudo-classes are left alone for the same reason.
 */
function selectorStays(selector: string, has: ClassMatcher): boolean {
  let stays = true
  let nested = false
  selectorParser((root) => {
    root.each((item) => {
      item.each((node) => {
        if (node.type === 'nesting') nested = true
        if (node.type === 'class' && !has(node.value)) stays = false
      })
    })
  }).processSync(selector)
  // `&` stands for a parent selector that is not in this string: such a rule is never removed
  return stays || nested
}

const insideKeyframes = (parent: unknown): boolean => (parent as AtRule | undefined)?.type === 'atrule' && /keyframes$/i.test((parent as AtRule).name)

/** Removes at-rules that a purge left without a single rule, from the inside out. */
function removeEmptyAtRules(root: Root, only: NodeFilter): void {
  let changed = true
  while (changed) {
    changed = false
    root.walkAtRules((atRule) => {
      // `@import` or `@layer a, b;` have no block at all: `nodes` is undefined, not empty
      if (atRule.nodes?.length === 0 && only(atRule)) {
        atRule.remove()
        changed = true
      }
    })
  }
}

/**
 * Removes the rules whose selectors cannot match, given the classes that can be on the page.
 * Custom properties, `@keyframes` and `@font-face` are never touched: they can be read from a
 * `style` attribute or a script, which no scan of class names reveals.
 */
export function purgeCss(css: string, has: ClassMatcher): PurgeResult {
  const root = postcss.parse(css)
  const count = purgeRoot(root, has)
  return { css: root.toString(), ...count }
}

/** `purgeCss` on a parsed stylesheet, in place. `only` limits it to some of the nodes. */
export function purgeRoot(root: Root, has: ClassMatcher, only: NodeFilter = () => true): PurgeCount {
  const decided = new Map<string, boolean>()
  let kept = 0
  let removed = 0

  root.walkRules((rule) => {
    if (insideKeyframes(rule.parent) || !only(rule)) return

    const selectors = rule.selectors.filter((selector) => {
      let stays = decided.get(selector)
      if (stays === undefined) {
        try {
          stays = selectorStays(selector, has)
        } catch {
          // a selector the parser cannot read is kept as it is
          stays = true
        }
        decided.set(selector, stays)
      }
      return stays
    })

    kept += selectors.length
    removed += rule.selectors.length - selectors.length
    if (selectors.length === 0) rule.remove()
    else if (selectors.length < rule.selectors.length) rule.selectors = selectors
  })

  removeEmptyAtRules(root, only)
  return { kept, removed }
}
