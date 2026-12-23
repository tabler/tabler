// `tabler.js` is the core bundle plus every plugin bundle. A page may move
// from it to `tabler-core.js` and the plugin files it needs, so each of those
// entries has to export the same objects under the same names.
import { describe, it, expect } from 'vitest'
import manifest from '../../../bundles.json'
import * as tabler from '../../tabler'
import * as core from '../../tabler-core'
import { getRegistry } from '../../src/bootstrap/util/component-functions'

const entries = import.meta.glob<Record<string, unknown>>('../../tabler-*.ts')
const entryOf = (name: string): Promise<Record<string, unknown>> => entries[`../../${name}.ts`]()
const all = tabler as Record<string, unknown>

describe('entry points', () => {
  it('exports from tabler-core.ts only what tabler.ts exports', () => {
    for (const [name, value] of Object.entries(core)) {
      expect(all[name], name).toBe(value)
    }
  })

  it('keeps every Bootstrap component and the page helpers in tabler-core.ts', () => {
    expect(Object.keys(core)).toEqual(expect.arrayContaining([...Object.keys(tabler.bootstrap), 'bootstrap', 'init', 'dispose', 'getTheme', 'setTheme']))
  })

  it('gives every plugin of tabler.ts its own NAME, so none is taken for a copy of another', () => {
    const classes = new Map<string, Set<unknown>>()
    for (const { Plugin } of getRegistry()) {
      classes.set(Plugin.NAME, (classes.get(Plugin.NAME) ?? new Set()).add(Plugin))
    }

    expect(classes.size).toBeGreaterThan(30)
    for (const [name, copies] of classes) {
      expect(copies.size, name).toBe(1)
    }
  })

  it('exports from a plugin entry only what tabler.ts exports, and nothing tabler-core.ts has', async () => {
    const plugins = manifest.js.filter((bundle) => bundle.kind === 'plugin')
    expect(plugins.length).toBeGreaterThan(0)

    for (const { name } of plugins) {
      const exported = Object.entries(await entryOf(name))
      expect(exported.length, name).toBeGreaterThan(0)

      for (const [key, value] of exported) {
        expect(all[key], `${name}: ${key}`).toBe(value)
        expect(key in core, `${name}: ${key} is in tabler-core.ts too`).toBe(false)
      }
    }
  })
})
