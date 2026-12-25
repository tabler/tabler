import { resolve } from 'node:path'
import type { AcceptedPlugin } from 'postcss'
import loadPostcssConfig from 'postcss-load-config'
import { searchForWorkspaceRoot, type UserConfig } from 'vite'

/**
 * Puts a PostCSS plugin in front of the ones of the project. Vite reads a PostCSS config file
 * only when the Vite config holds no plugins, so the file is loaded here, the way Vite does it.
 */
export async function addPostcssPlugin(config: UserConfig, plugin: AcceptedPlugin): Promise<void> {
  const inline = config.css?.postcss
  if (typeof inline === 'object') {
    config.css = { ...config.css, postcss: { ...inline, plugins: [plugin, ...(inline.plugins ?? [])] } }
    return
  }

  const root = resolve(config.root ?? process.cwd())
  try {
    const { options, plugins } = await loadPostcssConfig({}, inline ?? root, { stopDir: searchForWorkspaceRoot(root) })
    config.css = { ...config.css, postcss: { ...options, plugins: [plugin, ...plugins] } }
  } catch (error) {
    // a config that cannot be loaded is left to Vite, which reports it
    if (!String((error as Error).message).includes('No PostCSS Config found')) return
    config.css = { ...config.css, postcss: { plugins: [plugin] } }
  }
}
