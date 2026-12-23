import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createViteConfig } from '../../.build/vite.config.helper.mts'
import getBanner from '../../shared/banner/index.mjs'
import { bundles, sharedJsModule } from '../../shared/lib/bundles.ts'
import { neededPlugins } from './needed-plugins.mts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const baseName = process.env.BASE_NAME || 'tabler'
const entryOf = (name: string): string => path.resolve(__dirname, `../js/${name}.ts`)
const outDir = path.resolve(__dirname, '../dist/js')
const banner = getBanner()

// Two kinds of run, picked by BASE_NAME (see build-js.ts):
// - the name of the shared file: the ES module builds of the core bundle and
//   every plugin bundle in one run, so the modules they have in common land
//   in that one file and each bundle imports it;
// - the name of a bundle: that bundle alone. A bundle of the run above only
//   gets its UMD build here.
const shared = bundles.jsShared().map((bundle) => bundle.name)
const coreBundle = bundles.js.find((bundle) => bundle.kind === 'core')?.name
const jsDir = path.resolve(__dirname, '../js')

const config =
  baseName === sharedJsModule
    ? createViteConfig({
        entry: Object.fromEntries(shared.map((name) => [name, entryOf(name)])),
        fileName: (_format, entryName) => `${entryName}.esm.js`,
        sharedFileName: `${sharedJsModule}.esm.js`,
        formats: ['es'],
        outDir,
        banner,
        minify: false,
        plugins: [neededPlugins(jsDir, bundles.jsShared(), 'es')],
      })
    : createViteConfig({
        entry: entryOf(baseName),
        // What global the UMD build gets, and whether it adds to one that exists
        // (an add-on or a plugin extends `tabler`, a map file `tablerVectorMaps`),
        // follows from the kind of the bundle in core/bundles.json.
        name: bundles.jsGlobal(baseName).name,
        fileName: (format) => `${baseName}${format === 'es' ? '.esm' : ''}.js`,
        formats: shared.includes(baseName) ? ['umd'] : ['es', 'umd'],
        outDir,
        banner,
        minify: false,
        extend: bundles.jsGlobal(baseName).extend,
        plugins: [neededPlugins(jsDir, [bundles.jsBundle(baseName)], 'umd', bundles.jsBundle(baseName).kind === 'plugin' ? coreBundle : undefined)],
      })

export default config
