import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createViteConfig } from '../../../.build/vite.config.helper.mts'
import getBanner from '../../../shared/banner/index.mjs'
import { bundles } from '../../../shared/lib/bundles.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const baseName = process.env.BASE_NAME || 'tabler'
const entryFile = baseName
// The library name and `extend` follow from the kind of the bundle in
// packages/core/bundles.json. They only matter for a non-ES format; the build is ESM only.
const { name: libraryName, extend } = bundles.jsGlobal(baseName)

const bannerText = getBanner()

const entryPath = path.resolve(__dirname, `../js/${entryFile}`)
const entry = `${entryPath}.ts`

export default createViteConfig({
  entry: entry,
  name: libraryName,
  // ESM only (Tabler 2.0, like Bootstrap v6): one artifact per entry, no `.esm` suffix.
  fileName: () => `${baseName}.js`,
  formats: ['es'],
  outDir: path.resolve(__dirname, '../dist/js'),
  banner: bannerText,
  minify: false,
  extend,
})
