import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import getBanner from '../../shared/banner/index.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const componentsDir = path.resolve(__dirname, '../js/components')

const entries = Object.fromEntries(
  readdirSync(componentsDir)
    .filter((file) => file.endsWith('.ts'))
    .map((file) => [path.basename(file, '.ts'), path.join(componentsDir, file)]),
)

const typeShims = (): Plugin => ({
  name: 'tabler-esm-type-shims',
  generateBundle() {
    for (const [name, file] of Object.entries(entries)) {
      const source = readFileSync(file, 'utf8')
      const target = `../../types/components/${name}`
      const lines: string[] = []

      if (/^export \*|^export \{(?! default)/m.test(source)) {
        lines.push(`export * from '${target}'`)
      }

      if (/^export default|^export \{ default/m.test(source)) {
        lines.push(`export { default } from '${target}'`)
      }

      this.emitFile({
        type: 'asset',
        fileName: `${name}.d.ts`,
        source: `${lines.length > 0 ? lines.join('\n') : 'export {}'}\n`,
      })
    }
  },
})

export default defineConfig({
  publicDir: false,
  plugins: [typeShims()],
  build: {
    lib: {
      entry: entries,
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    outDir: path.resolve(__dirname, '../dist/js/esm'),
    emptyOutDir: true,
    sourcemap: true,
    target: 'es2022',
    minify: false,
    rollupOptions: {
      external: ['@popperjs/core'],
      output: {
        banner: getBanner(),
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
    },
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
})
