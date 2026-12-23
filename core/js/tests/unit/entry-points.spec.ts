// `tabler.js` is the core bundle plus every plugin bundle. A page may move
// from it to `tabler-core.js` and the plugin files it needs, so each of those
// entries has to export the same objects under the same names.
import { describe, it, expect } from 'vitest'
import manifest from '../../../bundles.json'
import * as tabler from '../../tabler'
import * as core from '../../tabler-core'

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
