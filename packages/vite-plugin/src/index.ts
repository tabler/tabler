import { realpathSync } from 'node:fs'
import type { Root } from 'postcss'
import { normalizePath, type Plugin, type ResolvedConfig } from 'vite'
import { DEFAULT_CONTENT, scanContent } from './content.js'
import { activeComponents, bundleName, findCore, type PurgeManifest } from './manifest.js'
import { addPostcssPlugin } from './postcss.js'
import { purgeCss, purgeRoot, type ClassMatcher, type PurgeCount } from './purge.js'

export interface TablerPluginOptions {
  /**
   * Globs of the files that hold class names, from the Vite root. Set it when templates live
   * outside `src/`, for example `['resources/views/**\/*.blade.php', 'src/**\/*.{js,vue}']`.
   */
  content?: string[]
  /**
   * Classes to keep although no source file holds them: a string for one class, a regular
   * expression for a family built at runtime (`/^btn-/` for `'btn-' + color`).
   */
  safelist?: (string | RegExp)[]
  /**
   * Components to treat as used when the scan cannot see them, by their name in
   * `@tabler/core/dist/purge-manifest.json` (`'modal'`, `'tooltip'`).
   */
  components?: string[]
}

interface State {
  /** Normalized path of `<core>/dist/css/`. */
  cssDir: string
  manifest: PurgeManifest
  has: ClassMatcher
}

/** A pattern with the `g` or `y` flag starts at `lastIndex`, which a match moves: test from the start. */
const matches = (pattern: RegExp, name: string): boolean => {
  pattern.lastIndex = 0
  return pattern.test(name)
}

const kB = (bytes: number): string => `${(bytes / 1024).toFixed(1)} kB`

/**
 * Removes the rules a project does not use from the stylesheets of @tabler/core, in
 * `vite build` only. The dev server serves the full CSS.
 */
export default function tabler(options: TablerPluginOptions = {}): Plugin {
  let config: ResolvedConfig
  let state: State | undefined

  /** The path inside `dist/css/` of a stylesheet to purge, or nothing for any other file. */
  const coreStylesheet = (file: string): string | undefined => {
    if (!state || !file.endsWith('.css')) return undefined
    let real: string
    try {
      // the path of a linked package (pnpm, a workspace) goes through the symlink
      real = normalizePath(realpathSync(file))
    } catch {
      return undefined
    }
    return real.startsWith(state.cssDir) && !state.manifest.skip.includes(bundleName(real)) ? real.slice(state.cssDir.length) : undefined
  }

  const summary = ({ kept, removed }: PurgeCount) => `${removed} of ${kept + removed} selectors removed`

  /**
   * Purges what a stylesheet of the project brings in with `@import`. Vite inlines those files
   * with PostCSS, so they never reach `transform`; each rule still knows the file it is from.
   */
  const purgeImports = (root: Root): void => {
    if (!state) return
    const own = root.source?.input.file
    const imported = new Map<string, string | undefined>()
    root.walk((node) => {
      const file = node.source?.input.file
      if (file && file !== own && !imported.has(file)) imported.set(file, coreStylesheet(file))
    })
    for (const [file, name] of imported) {
      if (!name) continue
      const count = purgeRoot(root, state.has, (node) => node.source?.input.file === file)
      config.logger.info(`[tabler] ${name}: ${summary(count)}`)
    }
  }

  return {
    name: 'tabler:purge',
    apply: 'build',
    // before Vite's own CSS plugin, which turns the stylesheet into a module
    enforce: 'pre',

    async config(userConfig) {
      // Lightning CSS bundles the imports itself and runs no PostCSS plugin
      if (userConfig.css?.transformer === 'lightningcss') return
      await addPostcssPlugin(userConfig, { postcssPlugin: 'tabler-purge', Once: purgeImports })
    },

    configResolved(resolved) {
      config = resolved
    },

    async buildStart() {
      state = undefined
      const warn = (message: string) => config.logger.warn(`[tabler] ${message}; the CSS is left as it is`)

      const core = findCore(config.root)
      if (typeof core === 'string') return warn(core)

      const { words, files } = await scanContent(config.root, options.content ?? DEFAULT_CONTENT, [`${normalizePath(config.build.outDir)}/**`])
      if (files.length === 0) return warn('no source file matches `content`')

      const { manifest } = core
      const active = activeComponents(manifest, words, options.components)
      const runtime = new Set(manifest.states)
      for (const name of active) for (const className of manifest.components[name].classes) runtime.add(className)

      const safeNames = new Set<string>()
      const safePatterns: RegExp[] = []
      for (const entry of options.safelist ?? []) {
        if (typeof entry === 'string') safeNames.add(entry)
        // a copy, so that the `lastIndex` of the pattern in the config is never moved
        else safePatterns.push(new RegExp(entry.source, entry.flags))
      }

      state = {
        cssDir: `${normalizePath(core.dir)}/dist/css/`,
        manifest,
        has: (name) => words.has(name) || runtime.has(name) || safeNames.has(name) || safePatterns.some((pattern) => matches(pattern, name)),
      }
      config.logger.info(`[tabler] ${files.length} source files scanned, components in use: ${active.join(', ') || 'none'}`)
    },

    transform(code, id) {
      if (!state) return null
      const [file, query = ''] = id.split('?', 2)
      // `?raw` and `?url` are JavaScript modules by now; the file behind `?url` comes on its own
      if (/(?:^|&)(?:raw|url)(?:[&=]|$)/.test(query)) return null
      const name = coreStylesheet(file)
      if (!name) return null

      const result = purgeCss(code, state.has)
      config.logger.info(`[tabler] ${name}: ${kB(code.length)} → ${kB(result.css.length)}, ${summary(result)}`)
      // No source map on purpose: Vite writes none for CSS in a build, and this plugin only runs there
      return { code: result.css, map: null }
    },
  }
}

export { tabler }
export { DEFAULT_CONTENT, extractWords } from './content.js'
export { purgeCss, type ClassMatcher, type PurgeResult } from './purge.js'
export type { PurgeComponent, PurgeManifest } from './manifest.js'
