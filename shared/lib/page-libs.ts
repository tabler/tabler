// What a page loads on top of the Tabler core files: the files of its page
// libraries (third-party libraries from packages/core/libs.json, asked for by name) and
// the tabler-<plugin>.css sheets. Every layout renders its tags from this, so a
// new field in libs.json is handled in one place.
import libs from '@tabler/core/libs.json'
import { site } from './site'
import { isExternal } from './url'

export interface Lib {
  npm?: string
  js?: string[]
  css?: string[]
  module?: { file: string; global: string }
  addon?: string
  maps?: string[]
}

export interface PageLibsOptions {
  /** Layout name, for the error message of an unknown name. */
  layout: string
  /** Page libraries: keys of packages/core/libs.json. */
  libs?: string[] | undefined
  /** Plugin sheets the page asks for: names from site.cssPlugins. */
  cssPlugins?: string[] | undefined
  /** Plugin sheets the layout loads on every page. */
  alwaysCssPlugins?: string[] | undefined
  /** Load the .min files of the Tabler bundles. Library files keep their own names. */
  minified: boolean
  /** Load the .rtl variant of the plugin sheets. */
  rtl?: boolean | undefined
  /** Turns a path from the site root, such as "dist/js/tabler-map.js", into the url the site serves it at. */
  url: (path: string) => string
}

export interface PageLibs {
  /** Plugin sheets, in the order of site.cssPlugins. */
  pluginCss: string[]
  /** Library stylesheets. They go before the Tabler sheets, so the overrides in tabler-vendors.css win. */
  libCss: string[]
  /** Library scripts, classic. */
  libJs: string[]
  /** Libraries published as ES modules only: import the url and set it as window[global]. */
  libModules: { url: string; global: string }[]
  /** Tabler add-on bundles a library needs. They go after tabler.js. */
  addons: string[]
  /** Map data of the vector map. They go after the add-ons. */
  maps: string[]
}

function assertKnown(kind: string, names: string[], known: readonly string[], layout: string, source: string) {
  const unknown = names.filter((name) => !known.includes(name))
  if (unknown.length > 0) {
    throw new Error(`${layout}: unknown ${kind} ${unknown.map((name) => `"${name}"`).join(', ')} - use a ${source}`)
  }
}

// `catalog` is packages/core/libs.json; a test passes its own.
export function resolvePageLibs(options: PageLibsOptions, catalog: Record<string, Lib> = libs): PageLibs {
  const { layout, libs: names = [], cssPlugins = [], alwaysCssPlugins = [], minified, rtl = false, url } = options
  assertKnown('page libraries', names, Object.keys(catalog), layout, 'key from packages/core/libs.json')
  assertKnown('css plugins', [...cssPlugins, ...alwaysCssPlugins], site.cssPlugins, layout, 'name from site.cssPlugins')

  const min = minified ? '.min' : ''
  // In the order of libs.json, not of the page: a library that builds on
  // another one is listed after it there.
  const pageLibs = Object.entries(catalog)
    .filter(([name]) => names.includes(name))
    .map(([, lib]) => lib)
  // An external url is used as it is; a local file is served from dist/libs/<npm>/.
  const fileUrl = (lib: Lib, file: string) => (isExternal(file) ? file : url(`dist/libs/${lib.npm}/${file}`))
  // tabler-vendors.css carries the Tabler styling of the libraries, so a page
  // with any library needs it.
  const wanted = new Set([...alwaysCssPlugins, ...cssPlugins, ...(names.length > 0 ? ['vendors'] : [])])

  return {
    pluginCss: site.cssPlugins.filter((plugin) => wanted.has(plugin)).map((plugin) => url(`dist/css/tabler-${plugin}${rtl ? '.rtl' : ''}${min}.css`)),
    libCss: pageLibs.flatMap((lib) => (lib.css ?? []).map((file) => fileUrl(lib, file))),
    libJs: pageLibs.flatMap((lib) => (lib.js ?? []).map((file) => fileUrl(lib, file))),
    libModules: pageLibs.flatMap((lib) => (lib.module ? [{ url: fileUrl(lib, lib.module.file), global: lib.module.global }] : [])),
    addons: pageLibs.flatMap((lib) => (lib.addon ? [url(`dist/js/${lib.addon}${min}.js`)] : [])),
    maps: pageLibs.flatMap((lib) => (lib.maps ?? []).map((map) => url(`dist/js/maps/${map}${min}.js`))),
  }
}
