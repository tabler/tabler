import { realpathSync } from 'node:fs'
import { normalizePath, type Plugin, type ResolvedConfig } from 'vite'
import { DEFAULT_CONTENT, scanContent } from './content.js'
import { activeComponents, bundleName, findCore, type PurgeManifest } from './manifest.js'
import { purgeCss, type ClassMatcher } from './purge.js'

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

  return {
    name: 'tabler:purge',
    apply: 'build',
    // before Vite's own CSS plugin, which turns the stylesheet into a module
    enforce: 'pre',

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
      const file = id.split('?', 1)[0]
      if (!file.endsWith('.css')) return null

      let real: string
      try {
        // the id of a linked package (pnpm, a workspace) is the path through the symlink
        real = normalizePath(realpathSync(file))
      } catch {
        return null
      }
      if (!real.startsWith(state.cssDir) || state.manifest.skip.includes(bundleName(real))) return null

      const result = purgeCss(code, state.has)
      config.logger.info(`[tabler] ${real.slice(state.cssDir.length)}: ${kB(code.length)} → ${kB(result.css.length)}, ${result.removed} of ${result.kept + result.removed} selectors removed`)
      // No source map on purpose: Vite writes none for CSS in a build, and this plugin only runs there
      return { code: result.css, map: null }
    },
  }
}

export { tabler }
export { DEFAULT_CONTENT, extractWords } from './content.js'
export { purgeCss, type ClassMatcher, type PurgeResult } from './purge.js'
export type { PurgeComponent, PurgeManifest } from './manifest.js'
