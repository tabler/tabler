// A plugin bundle with `needs` in core/bundles.json uses the plugin of another
// bundle: `tabler-phone-input` builds its country list with the `Combobox` of
// `tabler-combobox`. It must not carry a copy of that plugin. A page with both
// bundles would then have two `Combobox` classes that do not see each other's
// instances.
//
// The same goes for the Bootstrap components of the core bundle. `time-ago`
// shows its tooltip with `Tooltip`, and every plugin bundle is loaded after
// `tabler-core.js`, which has it.
//
// So the import of the needed plugin's module is replaced:
// - in a UMD build, by a lookup in the plugin registry, which every bundle on
//   the page shares. The needed bundle has to be loaded first;
// - in the ES module build, by an import of the needed bundle's own file.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import type { JsBundle } from '../../shared/lib/bundles.ts'

interface NeededPlugin {
  bundle: string
  /** The module that holds the plugin, and the entry file of its bundle. */
  module: string
  entry: string | null
  /** The name the bundle exports the plugin under, and the `NAME` it registers with. */
  exportName: string
  pluginName: string
}

const VIRTUAL = '\0tabler-needs:'

const read = (jsDir: string, bundle: string): NeededPlugin => {
  const entry = path.join(jsDir, `${bundle}.ts`)
  const exported = /export \{ default as (\w+) \} from '\.\/src\/([\w-]+)'/.exec(readFileSync(entry, 'utf8'))
  if (!exported) throw new Error(`${entry} does not export a plugin as \`export { default as Name } from './src/<module>'\``)

  const module = path.join(jsDir, 'src', `${exported[2]}.ts`)
  const name = /^const NAME = '([^']+)'/m.exec(readFileSync(module, 'utf8'))
  if (!name) throw new Error(`${module} has no \`const NAME = '...'\``)

  return { bundle, module, entry, exportName: exported[1], pluginName: name[1] }
}

/** The Bootstrap components `js/src/bootstrap.ts` puts in the core bundle. */
const coreComponents = (jsDir: string, core: string): NeededPlugin[] =>
  [...readFileSync(path.join(jsDir, 'src/bootstrap.ts'), 'utf8').matchAll(/^import (\w+) from '\.\/bootstrap\/([\w-]+)'/gm)].map(([, exportName, file]) => {
    const module = path.join(jsDir, 'src/bootstrap', `${file}.ts`)
    const name = /^const NAME = '([^']+)'/m.exec(readFileSync(module, 'utf8'))
    if (!name) throw new Error(`${module} has no \`const NAME = '...'\``)

    return { bundle: core, module, entry: null, exportName, pluginName: name[1] }
  })

/**
 * `bundles` are the bundles of the run. `format` is what the run writes: the
 * replacement differs, see above. `core` is the name of the core bundle when
 * its components are to be looked up too: in the UMD build of a plugin bundle.
 */
export const neededPlugins = (jsDir: string, bundles: JsBundle[], format: 'es' | 'umd', core?: string): Plugin => {
  const needed = [...bundles.flatMap((bundle) => bundle.needs ?? []).map((name) => read(jsDir, name)), ...(core ? coreComponents(jsDir, core) : [])]
  const byModule = new Map(needed.map((plugin) => [plugin.module, plugin]))

  return {
    name: 'tabler-needed-plugins',
    enforce: 'pre',

    async resolveId(source, importer, options) {
      if (source.startsWith(VIRTUAL)) return source
      if (!importer) return null
      // The import the ES module replacement below makes. It stays an import, as
      // written: the bundles land next to each other
      if (importer.startsWith(VIRTUAL)) return { id: source, external: 'absolute' }

      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      const plugin = resolved && byModule.get(resolved.id)
      // The bundle of the plugin itself keeps the real module
      return plugin && importer !== plugin.entry ? VIRTUAL + plugin.module : null
    },

    load(id) {
      if (!id.startsWith(VIRTUAL)) return null

      const { bundle, exportName, pluginName } = byModule.get(id.slice(VIRTUAL.length))!
      if (format === 'es') return `export { ${exportName} as default } from './${bundle}.esm.js'`

      return [`const found = (globalThis[Symbol.for('tabler.plugins')] ?? []).find((entry) => entry.Plugin.NAME === ${JSON.stringify(pluginName)})`, `if (!found) throw new Error('Tabler: load ${bundle}.js before the bundle that needs ${exportName}')`, 'export default found.Plugin'].join('\n')
    },
  }
}
