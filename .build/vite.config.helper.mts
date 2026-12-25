import path from 'node:path'
import { defineConfig, type PluginOption, type UserConfig } from 'vite'

interface CreateViteConfigOptions {
  /** One entry file, or several by output name: an ES module build then moves the modules they share into one file */
  entry: string | Record<string, string>
  name?: string
  fileName: string | ((format: string, entryName: string) => string)
  formats: ('es' | 'umd' | 'iife' | 'cjs')[]
  outDir: string
  banner?: string
  minify?: boolean | 'esbuild'
  /** UMD only: add the exports to an existing global of the same name instead of replacing it */
  extend?: boolean
  /** Several entries only: the name of the file that holds the modules they share */
  sharedFileName?: string
  plugins?: PluginOption[]
}

/**
 * Creates a Vite configuration for building libraries
 */
export function createViteConfig({ entry, name, fileName, formats, outDir, banner, minify = false, extend = false, sharedFileName, plugins = [] }: CreateViteConfigOptions): UserConfig {
  // Vite 8 (Rolldown) always emits const bindings and no longer accepts the
  // Rollup-only generatedCode.constBindings option
  const rollupOutput: { banner?: string; extend?: boolean; chunkFileNames?: string; advancedChunks?: { groups: { name: string; minShareCount: number }[] } } = {}

  if (banner) {
    rollupOutput.banner = banner
  }

  if (extend) {
    rollupOutput.extend = true
  }

  if (sharedFileName) {
    // One group for every module two entries use, so the entries share exactly
    // one file, with a name that does not change between builds.
    rollupOutput.chunkFileNames = '[name].js'
    rollupOutput.advancedChunks = { groups: [{ name: sharedFileName.replace(/\.js$/, ''), minShareCount: 2 }] }
  }

  const config: UserConfig = {
    // Library builds: never copy <root>/public into outDir (see copy-assets.ts).
    publicDir: false,
    plugins,
    build: {
      lib: {
        entry: typeof entry === 'string' ? path.resolve(entry) : entry,
        name: name,
        fileName: typeof fileName === 'function' ? fileName : () => fileName,
        formats: formats,
      },
      outDir: path.resolve(outDir),
      emptyOutDir: false,
      sourcemap: true,
      rollupOptions: {
        output: rollupOutput,
      },
      target: 'es2022',
      minify: minify,
    },
    define: {
      'process.env.NODE_ENV': '"production"',
    },
  }

  return defineConfig(config)
}
