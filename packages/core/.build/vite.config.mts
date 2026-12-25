import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createViteConfig } from '../../../.build/vite.config.helper.mts'
import getBanner from '../../../shared/banner/index.mjs'
import { bundles } from '../../../shared/lib/bundles.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const baseName = process.env.BASE_NAME || 'tabler'
const entryFile = baseName
// What global the UMD build gets, and whether it adds to one that exists
// (an add-on extends `tabler`, a map file `tablerVectorMaps`), follows from the
// kind of the bundle in packages/core/bundles.json.
const { name: libraryName, extend } = bundles.jsGlobal(baseName)

const bannerText = getBanner()

const entryPath = path.resolve(__dirname, `../js/${entryFile}`)
const entry = `${entryPath}.ts`

export default createViteConfig({
  entry: entry,
  name: libraryName,
  fileName: (format) => {
    const esmSuffix = format === 'es' ? '.esm' : ''
    return `${baseName}${esmSuffix}.js`
  },
  formats: ['es', 'umd'],
  outDir: path.resolve(__dirname, '../dist/js'),
  banner: bannerText,
  minify: false,
  extend,
})
