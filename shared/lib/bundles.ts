// The bundle manifest (packages/core/bundles.json): which JavaScript bundles and
// stylesheets @tabler/core ships, read in one place. The build, the size
// budget, the SRI hashes and the CDN tags of the docs all ask here, so a new
// bundle is one line in the manifest.
import manifest from '@tabler/core/bundles.json'

/**
 * How a bundle meets the page:
 * - `main`: tabler.js, creates the `tabler` global
 * - `standalone`: runs on its own, with a global named after the file
 * - `addon`: loaded after tabler.js, adds its exports to the `tabler` global
 * - `map`: map data, adds its map to the `tablerVectorMaps` global
 */
export type JsBundleKind = 'main' | 'standalone' | 'addon' | 'map'

export interface JsBundle {
  /** Path under dist/js without the extension: `tabler-map`, `maps/world` */
  name: string
  kind: JsBundleKind
  /** The docs hand it out as a CDN tag, so it gets an SRI hash. */
  cdn: boolean
  /** The release that added it. An older version does not have the file on the CDN. */
  addedIn?: string
}

export interface StylesheetBundle {
  /** The scss entry without the extension: `tabler`, `tabler-flags` */
  name: string
  /** A page asks for it by name (`cssPlugins={['flags']}`). */
  plugin?: boolean
  cdn: boolean
  addedIn?: string
}

export interface BundleManifest {
  js: JsBundle[]
  css: StylesheetBundle[]
}

const isBefore = (version: string, other: string): boolean => version.localeCompare(other, undefined, { numeric: true }) < 0

const jsVariants = ['.js', '.min.js', '.esm.js', '.esm.min.js']
const cssVariants = ['.css', '.min.css', '.rtl.css', '.rtl.min.css']

export function readBundles(source: BundleManifest) {
  const find = (name: string): JsBundle => {
    const bundle = source.js.find((entry) => entry.name === name)
    if (!bundle) throw new Error(`"${name}" is not a bundle in packages/core/bundles.json (${source.js.map((entry) => entry.name).join(', ')})`)
    return bundle
  }

  return {
    js: source.js,
    css: source.css,

    /** The bundle of that name; throws on a name the manifest does not have. */
    jsBundle: find,

    /** The UMD global of a bundle, and whether it adds to that global instead of creating it. */
    jsGlobal(name: string): { name: string; extend: boolean } {
      const { kind } = find(name)
      if (kind === 'map') return { name: 'tablerVectorMaps', extend: true }
      if (kind === 'addon') return { name: 'tabler', extend: true }
      return { name, extend: false }
    },

    /** Plugin sheet names as pages write them: `flags` for tabler-flags.css. */
    cssPlugins: (): string[] => source.css.filter((sheet) => sheet.plugin).map((sheet) => sheet.name.replace(/^tabler-/, '')),

    /** Every file the bundles become, as a path inside the package. Source maps are not listed. */
    distFiles: (): string[] => [...source.css.flatMap((sheet) => cssVariants.map((variant) => `dist/css/${sheet.name}${variant}`)), ...source.js.flatMap((bundle) => jsVariants.map((variant) => `dist/js/${bundle.name}${variant}`))],

    /**
     * The files the docs hand out as CDN tags, for a version of the package: the
     * minified build of every `cdn` bundle, left to right and right to left for
     * a stylesheet. A bundle added after `version` is left out.
     */
    cdnFiles(version: string): string[] {
      const published = <T extends { cdn: boolean; addedIn?: string }>(entries: T[]): T[] => entries.filter((entry) => entry.cdn && !(entry.addedIn && isBefore(version, entry.addedIn)))
      return [...published(source.css).flatMap((sheet) => [`dist/css/${sheet.name}.min.css`, `dist/css/${sheet.name}.rtl.min.css`]), ...published(source.js).map((bundle) => `dist/js/${bundle.name}.min.js`)]
    },
  }
}

export const bundles = readBundles(manifest as BundleManifest)
